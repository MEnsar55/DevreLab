// Masaüstü sürümü: derlenmiş arayüzü WebView2 penceresinde açar. Kendiliğinden açılan sunucu ya da port yoktur.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod ag;
mod kart;
mod web;
mod yz;

use serde::Serialize;
use std::{fs, path::{Component, Path, PathBuf}, sync::Mutex};
use tauri::{async_runtime::spawn_blocking, ipc::{InvokeBody, Request, Response}, webview::{NewWindowResponse, PageLoadEvent}, AppHandle, Emitter, Manager, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_window_state::StateFlags;

/// Arayüz dili: pencerelerin başlıkları ve telefona gösterilen iletiler için
static EN: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
pub(crate) fn dilde(tr: &'static str, en: &'static str) -> &'static str { if EN.load(std::sync::atomic::Ordering::Relaxed) { en } else { tr } }
#[tauri::command]
fn dil(en: bool) { EN.store(en, std::sync::atomic::Ordering::Relaxed); }

const UZANTI: [&str; 3] = ["md", "devre", "txt"];

/// Arayüz dosya yolu görmez, yalnızca kullanıcının seçtiği dosyanın numarasını bilir.
#[derive(Default)]
struct Dosyalar { yollar: Mutex<Vec<PathBuf>>, acilis: Mutex<Acilis> }
#[derive(Default)]
struct Acilis { hazir: bool, bekleyen: Option<PathBuf> }
impl Dosyalar {
    fn no(&self, y: &Path) -> usize { let mut v = self.yollar.lock().unwrap(); v.iter().position(|p| p == y).unwrap_or_else(|| { v.push(y.into()); v.len() - 1 }) }
    fn oku(&self, y: &Path) -> Result<Acilan, String> {
        if fs::metadata(y).map_err(hata)?.len() > 20_000_000 { return Err("Dosya çok büyük".into()); }
        Ok(Acilan { metin: String::from_utf8_lossy(&fs::read(y).map_err(hata)?).into_owned(), ad: ad(y), no: self.no(y) })
    }
}
#[derive(Serialize, Clone)]
struct Acilan { metin: String, ad: String, no: usize }
#[derive(Serialize)]
struct Kaydedilen { ad: String, no: usize }

fn hata(e: std::io::Error) -> String { e.to_string() }
fn ad(y: &Path) -> String { y.file_name().unwrap_or_default().to_string_lossy().into_owned() }
/// Önce yanına yazar, sonra yerine koyar: yarım kalan yazma eski dosyayı bozmaz.
fn yaz(y: &Path, b: &[u8]) -> Result<(), String> {
    let mut g = y.as_os_str().to_owned(); g.push(format!(".{}.tmp", std::process::id()));
    fs::write(&g, b).and_then(|_| fs::rename(&g, y)).map_err(|e| { let _ = fs::remove_file(&g); hata(e) })
}
/// Kaydet penceresi. Ad yalnızca öneridir, klasör içeremez.
async fn yer_sor(w: WebviewWindow, baslik: &'static str, oneri: String, suzgec: Vec<(String, Vec<String>)>) -> Result<Option<PathBuf>, String> {
    spawn_blocking(move || {
        let mut d = w.dialog().file().set_parent(&w).set_title(baslik).set_file_name(ad(Path::new(&oneri)));
        for (a, u) in &suzgec { d = d.add_filter(a, &u.iter().map(String::as_str).collect::<Vec<_>>()); }
        d.blocking_save_file().map(|f| f.into_path().map_err(|e| e.to_string())).transpose()
    }).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn ac(w: WebviewWindow, d: State<'_, Dosyalar>) -> Result<Option<Acilan>, String> {
    let y = spawn_blocking(move || w.dialog().file().set_parent(&w).set_title(dilde("Proje aç", "Open project")).add_filter(dilde("Devre projesi", "Circuit project"), &UZANTI).blocking_pick_file()).await.map_err(|e| e.to_string())?;
    y.map(|f| d.oku(&f.into_path().map_err(|e| e.to_string())?)).transpose()
}
#[tauri::command]
async fn kaydet(w: WebviewWindow, d: State<'_, Dosyalar>, metin: String, no: Option<usize>, oneri: String) -> Result<Option<Kaydedilen>, String> {
    let eski = no.and_then(|n| d.yollar.lock().unwrap().get(n).cloned());
    let y = match eski {
        Some(y) => y,
        None => match yer_sor(w, dilde("Projeyi kaydet", "Save project"), oneri, vec![(dilde("Markdown projesi", "Markdown project").into(), vec!["md".into()]), (dilde("DevreLab projesi (çift tıklayınca açılır)", "DevreLab project (opens with a double-click)").into(), vec!["devre".into()])]).await? { Some(y) => y, None => return Ok(None) },
    };
    yaz(&y, metin.as_bytes())?;
    Ok(Some(Kaydedilen { ad: ad(&y), no: d.no(&y) }))
}
/// 3B gövde dosyasının projeye göre yolu. Aynı sürücüdeyse göreli, değilse tam yol; ayraç her zaman "/"
fn goreli(kok: Option<&Path>, y: &Path) -> String {
    let duz = |p: PathBuf| p.to_string_lossy().replace('\\', "/");
    let Some(k) = kok else { return duz(y.into()) };
    let (a, b): (Vec<_>, Vec<_>) = (k.components().collect(), y.components().collect());
    let n = a.iter().zip(&b).take_while(|(p, q)| p == q).count();
    if n < 2 { return duz(y.into()); }
    duz(std::iter::repeat_n(Component::ParentDir, a.len() - n).chain(b[n..].iter().copied()).collect())
}
/// Projede yazan gövde yolu. Yalnız STEP/STL/GLB okunur; ağ yolları (\\\\sunucu) açılmaz, çünkü Windows oraya oturum bilgisi gönderir.
fn govde_yolu(kok: Option<&Path>, s: &str) -> Result<PathBuf, String> {
    let y = Path::new(s);
    if s.starts_with("//") || s.starts_with("\\\\") || s.starts_with("/\\") || s.starts_with("\\/") { return Err(dilde("Ağ yolundaki gövde açılmaz; dosyayı projenin yanına koy.", "Bodies on a network path are not opened; put the file next to the project.").into()); }
    if !matches!(y.extension().and_then(|u| u.to_str()).map(str::to_lowercase).as_deref(), Some("stl" | "glb" | "step" | "stp")) { return Err(dilde("Yalnız STEP, STL ve GLB açılır.", "Only STEP, STL and GLB files can be opened.").into()); }
    if y.is_absolute() { return Ok(y.into()); }
    if y.has_root() || matches!(y.components().next(), Some(Component::Prefix(_))) { return Err(dilde("Gövde yolu geçersiz.", "Invalid body path.").into()); }
    kok.map(|k| k.join(y)).ok_or_else(|| dilde("Önce projeyi kaydet; gövde dosyası projenin yanında aranır.", "Save the project first; the body file is looked up next to it.").into())
}
impl Dosyalar { fn klasor(&self, no: Option<usize>) -> Option<PathBuf> { no.and_then(|n| self.yollar.lock().unwrap().get(n).and_then(|p| p.parent().map(Path::to_path_buf))) } }
#[tauri::command]
async fn govde_sec(w: WebviewWindow, d: State<'_, Dosyalar>, no: Option<usize>) -> Result<Option<String>, String> {
    let k = d.klasor(no);
    let y = spawn_blocking(move || w.dialog().file().set_parent(&w).set_title(dilde("3B gövde aç", "Open 3D body")).add_filter(dilde("3B gövde", "3D body"), &["step", "stp", "stl", "glb"]).blocking_pick_file()).await.map_err(|e| e.to_string())?;
    y.map(|f| f.into_path().map(|p| goreli(k.as_deref(), &p)).map_err(|e| e.to_string())).transpose()
}
#[tauri::command]
async fn govde_oku(d: State<'_, Dosyalar>, no: Option<usize>, yol: String) -> Result<Response, String> {
    let y = govde_yolu(d.klasor(no).as_deref(), &yol)?;
    spawn_blocking(move || { if fs::metadata(&y).map_err(hata)?.len() > 300_000_000 { return Err("Dosya çok büyük".into()); } fs::read(&y).map(Response::new).map_err(hata) }).await.map_err(|e| e.to_string())?
}
/// Gerber, görüntü ve rehber gibi çıktılar
#[tauri::command]
async fn indir(w: WebviewWindow, istek: Request<'_>) -> Result<Option<String>, String> {
    let InvokeBody::Raw(b) = istek.body().clone() else { return Err("Geçersiz içerik".into()) };
    let oneri = istek.headers().get("ad").and_then(|v| v.to_str().ok()).map(|s| percent_encoding::percent_decode_str(s).decode_utf8_lossy().into_owned()).unwrap_or_else(|| "devre".into());
    let u = Path::new(&oneri).extension().map(|u| u.to_string_lossy().into_owned()).unwrap_or_default();
    let s = if u.is_empty() { vec![] } else { vec![(u.to_uppercase(), vec![u])] };
    let Some(y) = yer_sor(w, dilde("Dosyayı kaydet", "Save file"), oneri, s).await? else { return Ok(None) };
    yaz(&y, &b)?;
    Ok(Some(ad(&y)))
}
#[tauri::command]
async fn ag(istek: ag::Istek) -> ag::Yanit { ag::iste(istek).await }
/// Kartın sayfasını varsayılan tarayıcıda açar
#[tauri::command]
async fn tarayicida_ac(app: AppHandle, ac: bool) -> Result<String, String> { let u = web::baslat(app).await?; if ac { tauri_plugin_opener::open_url(&u, None::<&str>).map_err(|e| e.to_string())?; } Ok(u) }
#[tauri::command]
async fn telefon_ac(app: AppHandle) -> Result<Vec<web::Adres>, String> { web::telefon_ac(app).await }
#[tauri::command]
fn telefon_kapat(app: AppHandle) { web::telefon_kapat(&app) }
#[tauri::command]
fn telefon_durum(app: AppHandle) -> Vec<web::Adres> { web::telefon_durum(&app) }
#[tauri::command]
fn web_yanit(w: State<'_, web::Web>, id: u64, yanit: web::Yanit) { web::yanitla(&w, id, yanit) }
/// Arayüz dinlemeye başladı: açılışta çift tıklanan dosya varsa verilir.
#[tauri::command]
fn hazir(d: State<'_, Dosyalar>) -> Result<Option<Acilan>, String> {
    let y = { let mut a = d.acilis.lock().unwrap(); a.hazir = true; a.bekleyen.take() };
    y.map(|y| d.oku(&y)).transpose()
}
#[tauri::command]
fn yakinlik(w: WebviewWindow, oran: f64) -> Result<(), String> { w.set_zoom(oran.clamp(0.5, 3.0)).map_err(|e| e.to_string()) }
#[tauri::command]
fn tam_ekran(w: WebviewWindow) -> Result<(), String> { let t = w.is_fullscreen().unwrap_or(false); w.set_fullscreen(!t).map_err(|e| e.to_string()) }

fn arg_dosya(a: &[String], klasor: &Path) -> Option<PathBuf> {
    a.iter().skip(1).filter(|x| !x.starts_with('-')).map(|x| klasor.join(x)).find(|y| y.extension().is_some_and(|u| UZANTI.contains(&u.to_string_lossy().to_lowercase().as_str())))
}
fn dosya_ac(app: &AppHandle, y: PathBuf) {
    let d = app.state::<Dosyalar>();
    { let mut a = d.acilis.lock().unwrap(); if !a.hazir { a.bekleyen = Some(y); return; } }
    let _ = match d.oku(&y) { Ok(x) => app.emit_to("ana", "dosya", x), Err(e) => app.emit_to("ana", "dosya", serde_json::json!({ "err": e })) };
}

fn main() {
    let bayrak = StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED;
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, a, k| {
            if let Some(w) = app.get_webview_window("ana") { let _ = w.unminimize(); let _ = w.set_focus(); }
            if let Some(y) = arg_dosya(&a, Path::new(&k)) { dosya_ac(app, y); }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_window_state::Builder::default().with_state_flags(bayrak).build())
        .manage(Dosyalar::default())
        .manage(web::Web::default())
        .manage(kart::Kart::default())
        .manage(yz::Yz::default())
        .invoke_handler(tauri::generate_handler![dil, ac, kaydet, indir, govde_sec, govde_oku, ag, tarayicida_ac, web_yanit, telefon_ac, telefon_kapat, telefon_durum, hazir, yakinlik, tam_ekran, kart::kart_durum, kart::kart_klasor, kart::kart_kur, kart::kart_kaldir, kart::kart_yukle, kart::kart_dur, kart::seri_portlar, kart::seri_ac, kart::seri_yaz, kart::seri_kapat, yz::yz_durum, yz::yz_anahtar, yz::yz_site, yz::yz_dur, yz::yz_iste])
        .setup(|app| {
            let a: Vec<String> = std::env::args().collect();
            app.state::<Dosyalar>().acilis.lock().unwrap().bekleyen = arg_dosya(&a, &std::env::current_dir().unwrap_or_default());
            let ilk = !app.path().app_config_dir().is_ok_and(|k| k.join(tauri_plugin_window_state::DEFAULT_FILENAME).exists());
            let w = WebviewWindowBuilder::new(app, "ana", WebviewUrl::App("index.html".into()))
                .title("DevreLab").inner_size(1440.0, 900.0).min_inner_size(900.0, 560.0).maximized(ilk).visible(false)
                .background_color(tauri::webview::Color(26, 29, 32, 255))
                .disable_drag_drop_handler() // parça sürükleme ve dosya bırakma sayfanın kendi işi
                .enable_clipboard_access()
                .on_navigation(|u| u.host_str() == Some("tauri.localhost") || u.scheme() == "tauri")
                .on_new_window(|_, _| NewWindowResponse::Deny)
                .on_document_title_changed(|w, t| { let _ = w.set_title(&t); })
                .on_page_load(|w, p| if p.event() == PageLoadEvent::Finished { let _ = w.show(); })
                .build()?;
            // F5 sayfayı yenilemesin, simülasyonu çalıştırsın: tarayıcı kısayolları kapalı, tuşlar sayfaya gider
            #[cfg(windows)]
            w.with_webview(|v| unsafe {
                use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2Settings3;
                use windows_core::Interface;
                let _ = v.controller().CoreWebView2().and_then(|c| c.Settings()).and_then(|s| s.cast::<ICoreWebView2Settings3>()).and_then(|s| s.SetAreBrowserAcceleratorKeysEnabled(false));
            })?;
            #[cfg(not(windows))]
            let _ = w;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("DevreLab açılamadı");
}

#[cfg(test)]
mod deneme {
    use super::*;
    #[test]
    fn arguman() {
        let k = Path::new("C:\\iş"); let a = |x: &[&str]| arg_dosya(&x.iter().map(|s| s.to_string()).collect::<Vec<_>>(), k);
        assert_eq!(a(&["d.exe", "çilek.DEVRE"]), Some(k.join("çilek.DEVRE"))); assert_eq!(a(&["d.exe", "D:\\a b.md"]), Some("D:\\a b.md".into())); assert_eq!(a(&["d.exe", "--x.md", "a.exe"]), None); assert_eq!(a(&["x.md"]), None);
    }
    #[test]
    fn yazma() {
        let k = std::env::temp_dir().join(format!("devrelab-yaz-{}", std::process::id())); fs::create_dir_all(&k).unwrap(); let y = k.join("ş.md");
        yaz(&y, b"bir").unwrap(); yaz(&y, b"iki").unwrap(); assert_eq!(fs::read(&y).unwrap(), b"iki"); assert_eq!(fs::read_dir(&k).unwrap().count(), 1);
        assert!(yaz(&k.join("yok").join("a.md"), b"x").is_err()); fs::remove_dir_all(&k).unwrap();
        let k = Path::new("C:\\p\\robot"); assert_eq!((goreli(Some(k), Path::new("C:\\p\\robot\\kol.stl")), goreli(Some(k), Path::new("C:\\p\\cad\\kol.stl")), goreli(Some(k), Path::new("D:\\kol.stl"))), ("kol.stl".into(), "../cad/kol.stl".into(), "D:/kol.stl".into()));
        assert_eq!(govde_yolu(Some(k), "../cad/kol.STL").unwrap(), Path::new("C:\\p\\robot\\../cad/kol.STL")); for s in ["//s/p/a.stl", "\\\\s\\p\\a.stl", "/\\s\\a.stl", "\\/s\\a.stl", "/a.stl", "C:a.stl", "gizli.txt", "../a.pem"] { assert!(govde_yolu(Some(k), s).is_err(), "{s}"); } assert!(govde_yolu(None, "a.stl").is_err());
        let d = Dosyalar::default(); assert_eq!((d.no(Path::new("a")), d.no(Path::new("b")), d.no(Path::new("a"))), (0, 1, 0));
    }
}
