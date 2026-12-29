//! Gerçek karta kod yükleme ve seri monitör. Derleyici uygulamayla gelmez: kullanıcı isterse Arduino'nun resmi
//! komut satırı aracı ve yalnız seçtiği çipin dosyaları indirilir. Arayüz komut ya da yol veremez, listeden seçer.
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{collections::HashSet, fs, io::{Read, Write}, path::{Path, PathBuf}, process::{Command, Stdio}, sync::{atomic::{AtomicBool, AtomicU32, Ordering}, Arc, Mutex}, time::{Duration, Instant}};
use tauri::{async_runtime::spawn_blocking, AppHandle, Emitter, Manager, State, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

const CLI: &str = "https://downloads.arduino.cc/arduino-cli/arduino-cli_1.6.1_Windows_64bit.zip";
const CLI_SHA: &str = "af2575009a30a0e7963985322857c8ec2439f8ed026c06f293219ee314f99d87";
const KLASOR: &str = "DevreLab-Araclar";
const MB: u64 = 1_000_000;

/// id, paket, mimari, dizin adresi ("" = Arduino'nun kendi dizini), indirme (MB), kurulu boyut (MB)
struct Cip { id: &'static str, paket: &'static str, mimari: &'static str, dizin: &'static str, mb: u64, disk: u64 }
const ESP: &str = "https://espressif.github.io/arduino-esp32/package_esp32_index.json";
const CIPLER: [Cip; 11] = [
    Cip { id: "avr", paket: "arduino", mimari: "avr", dizin: "", mb: 64, disk: 350 },
    Cip { id: "megaavr", paket: "arduino", mimari: "megaavr", dizin: "", mb: 58, disk: 330 },
    Cip { id: "ra4m1", paket: "arduino", mimari: "renesas_uno", dizin: "", mb: 150, disk: 900 },
    Cip { id: "esp32", paket: "esp32", mimari: "esp32", dizin: ESP, mb: 580, disk: 3500 },
    Cip { id: "esp32s2", paket: "esp32", mimari: "esp32", dizin: ESP, mb: 580, disk: 3500 },
    Cip { id: "esp32s3", paket: "esp32", mimari: "esp32", dizin: ESP, mb: 620, disk: 3700 },
    Cip { id: "esp32c3", paket: "esp32", mimari: "esp32", dizin: ESP, mb: 1160, disk: 5000 },
    Cip { id: "esp32c6", paket: "esp32", mimari: "esp32", dizin: ESP, mb: 1160, disk: 5000 },
    Cip { id: "esp8266", paket: "esp8266", mimari: "esp8266", dizin: "https://arduino.esp8266.com/stable/package_esp8266com_index.json", mb: 122, disk: 700 },
    Cip { id: "rp2040", paket: "rp2040", mimari: "rp2040", dizin: "https://github.com/earlephilhower/arduino-pico/releases/download/global/package_rp2040_index.json", mb: 275, disk: 1800 },
    Cip { id: "stm32", paket: "STMicroelectronics", mimari: "stm32", dizin: "https://github.com/stm32duino/BoardManagerFiles/raw/main/package_stmicroelectronics_index.json", mb: 412, disk: 3500 },
];
fn cip(id: &str) -> Result<&'static Cip, String> { CIPLER.iter().find(|c| c.id == id).ok_or_else(|| "Bu kart için derleyici yok".into()) }

#[derive(Default)]
pub struct Kart { is: AtomicBool, iptal: Arc<AtomicBool>, pid: AtomicU32, seri: Mutex<Option<Seri>>, seri_no: AtomicU32 }
struct Seri { yaz: Box<dyn serialport::SerialPort>, dur: Arc<AtomicBool>, is: std::thread::JoinHandle<()> }
/// İş bitince ya da hata verince yeni işe izin verir
struct Mesgul<'a>(&'a Kart);
impl Drop for Mesgul<'_> { fn drop(&mut self) { self.0.pid.store(0, Ordering::SeqCst); self.0.is.store(false, Ordering::SeqCst); } }
impl Kart { fn basla(&self) -> Result<Mesgul<'_>, String> { if self.is.swap(true, Ordering::SeqCst) { return Err("Başka bir işlem sürüyor".into()); } self.iptal.store(false, Ordering::SeqCst); Ok(Mesgul(self)) } }

#[derive(Serialize, Deserialize, Default, Clone)]
struct Ayar { klasor: Option<PathBuf>, #[serde(default)] cipler: Vec<String> }
fn ayar_yolu(app: &AppHandle) -> Result<PathBuf, String> { Ok(app.path().app_config_dir().map_err(|e| e.to_string())?.join("arac.json")) }
fn ayar(app: &AppHandle) -> Ayar { ayar_yolu(app).ok().and_then(|y| fs::read(y).ok()).and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default() }
fn ayar_yaz(app: &AppHandle, a: &Ayar) -> Result<(), String> { let y = ayar_yolu(app)?; if let Some(k) = y.parent() { fs::create_dir_all(k).map_err(hata)?; } fs::write(y, serde_json::to_vec(a).unwrap()).map_err(hata) }
fn hata(e: std::io::Error) -> String { if e.raw_os_error() == Some(112) { "Diskte yer kalmadı".into() } else { e.to_string() } }

/// Derleyiciler Türkçe harfli ve çok uzun yollarda çalışmaz
fn yol_uygun(y: &Path) -> bool { let s = y.to_string_lossy(); s.is_ascii() && s.len() < 60 && !s.contains(['"', '%', '\'', '&', '^', '!']) && !s.starts_with("\\\\") }
fn bos_yer(y: &Path) -> u64 { let mut p = y; while !p.exists() { match p.parent() { Some(u) => p = u, None => return 0 } } disk_bos(p) }
#[cfg(windows)]
fn disk_bos(p: &Path) -> u64 {
    use std::os::windows::ffi::OsStrExt;
    #[link(name = "kernel32")]
    extern "system" { fn GetDiskFreeSpaceExW(d: *const u16, kullanici: *mut u64, toplam: *mut u64, bos: *mut u64) -> i32; }
    let w: Vec<u16> = p.as_os_str().encode_wide().chain([0]).collect(); let mut n = 0u64;
    // SAFETY: w sıfırla biten geçerli bir dizge, n yazılabilir; öteki çıkışlar isteğe bağlı
    if unsafe { GetDiskFreeSpaceExW(w.as_ptr(), &mut n, std::ptr::null_mut(), std::ptr::null_mut()) } == 0 { 0 } else { n }
}
#[cfg(not(windows))]
fn disk_bos(_: &Path) -> u64 { u64::MAX }
/// Yeterli yer varsa kullanıcı klasörü, yoksa en boş disk
fn varsayilan() -> PathBuf {
    let ev = std::env::var_os("LOCALAPPDATA").map(PathBuf::from).map(|k| k.join(KLASOR)).filter(|k| yol_uygun(k));
    if let Some(e) = &ev { if bos_yer(e) > 8_000 * MB { return e.clone(); } }
    let d = ('C'..='Z').map(|h| PathBuf::from(format!("{h}:\\"))).filter(|p| p.exists()).max_by_key(|p| bos_yer(p));
    match (d, ev) { (Some(d), Some(e)) if bos_yer(&d) <= bos_yer(&e) => e, (Some(d), _) => d.join(KLASOR), (None, Some(e)) => e, _ => PathBuf::from("C:\\").join(KLASOR) }
}
fn klasor(app: &AppHandle) -> PathBuf { ayar(app).klasor.unwrap_or_else(varsayilan) }
fn boyut(y: &Path) -> u64 { fs::read_dir(y).map_or(0, |d| d.flatten().map(|e| match e.metadata() { Ok(m) if m.is_dir() => boyut(&e.path()), Ok(m) => m.len(), _ => 0 }).sum()) }
fn surum(k: &Path, c: &Cip) -> Option<String> { fs::read_dir(k.join("data/packages").join(c.paket).join("hardware").join(c.mimari)).ok()?.flatten().find(|e| e.path().join("boards.txt").exists()).map(|e| e.file_name().to_string_lossy().into_owned()) }
fn kurulu(a: &Ayar, k: &Path, c: &Cip) -> bool { surum(k, c).is_some() && (c.dizin != ESP || a.cipler.iter().any(|x| x == c.id)) }

#[derive(Serialize)]
pub struct Durum { klasor: String, bos: u64, araclar: bool, cipler: Vec<CipDurum> }
#[derive(Serialize)]
struct CipDurum { id: &'static str, mb: u64, disk: u64, kurulu: bool }
#[tauri::command]
pub async fn kart_durum(app: AppHandle) -> Durum {
    spawn_blocking(move || { let (a, k) = (ayar(&app), klasor(&app)); Durum { bos: bos_yer(&k), araclar: k.join("arduino-cli.exe").exists(), cipler: CIPLER.iter().map(|c| CipDurum { id: c.id, mb: c.mb, disk: c.disk, kurulu: kurulu(&a, &k, c) }).collect(), klasor: k.to_string_lossy().into_owned() } }).await.unwrap()
}
#[tauri::command]
pub async fn kart_klasor(app: AppHandle, w: WebviewWindow) -> Result<bool, String> {
    let _m = app.state::<Kart>(); let _m = _m.basla()?;
    let Some(f) = spawn_blocking(move || w.dialog().file().set_parent(&w).set_title(crate::dilde("Derleyicilerin kurulacağı yer", "Where to install the compilers")).blocking_pick_folder()).await.map_err(|e| e.to_string())? else { return Ok(false) };
    let mut y = f.into_path().map_err(|e| e.to_string())?; if y.file_name().is_none_or(|a| a != KLASOR) { y.push(KLASOR); }
    if !yol_uygun(&y) { return Err("Klasör yolunda Türkçe harf ya da özel işaret olmamalı ve yol kısa olmalı. Örnek: D:\\".into()); }
    let mut a = ayar(&app); a.klasor = Some(y); a.cipler.clear(); ayar_yaz(&app, &a)?; Ok(true)
}

// ---- ilerleme
#[derive(Serialize, Clone)]
struct Olay<'a> { tip: &'a str, metin: String }
fn bildir(app: &AppHandle, tip: &str, metin: impl Into<String>) { let _ = app.emit_to("ana", "kart", Olay { tip, metin: metin.into() }); }

/// `\r` ile yenilenen ilerleme satırlarını da ayrı satır sayar
fn satirlar(mut r: impl Read, mut f: impl FnMut(&str)) { let (mut b, mut t) = ([0u8; 4096], Vec::new()); loop { let n = r.read(&mut b).unwrap_or(0); for &c in &b[..n] { if c == b'\n' || c == b'\r' { if !t.is_empty() { f(&String::from_utf8_lossy(&t)); t.clear(); } } else { t.push(c); } } if n == 0 { if !t.is_empty() { f(&String::from_utf8_lossy(&t)); } return; } } }
fn komut(k: &Path) -> Command {
    let mut c = Command::new(k.join("arduino-cli.exe")); let g = k.join("gecici"); let _ = fs::create_dir_all(&g);
    c.arg("--config-file").arg(k.join("ayar.yaml")).arg("--no-color").env("TEMP", &g).env("TMP", &g).env_remove("GITHUB_TOKEN").current_dir(k).stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    #[cfg(windows)] { use std::os::windows::process::CommandExt; c.creation_flags(0x0800_0000); } // pencere açma
    c
}
fn kos(app: &AppHandle, mut c: Command) -> Result<String, String> {
    let k = app.state::<Kart>(); let mut p = c.spawn().map_err(|e| format!("Derleyici aracı başlatılamadı: {e}"))?; k.pid.store(p.id(), Ordering::SeqCst);
    if k.iptal.load(Ordering::SeqCst) { oldur(p.id()); }
    let (o, e, cikti) = (p.stdout.take().unwrap(), p.stderr.take().unwrap(), Mutex::new(String::new()));
    let al = |s: &str| { bildir(app, "satir", s); let mut t = cikti.lock().unwrap(); if t.len() < 400_000 { t.push_str(s); t.push('\n'); } };
    std::thread::scope(|s| { s.spawn(|| satirlar(o, al)); satirlar(e, al); });
    let d = p.wait().map_err(hata)?; k.pid.store(0, Ordering::SeqCst); let t = cikti.into_inner().unwrap();
    if k.iptal.load(Ordering::SeqCst) { Err("İPTAL".into()) } else if d.success() { Ok(t) } else { Err(t) }
}
fn oldur(pid: u32) { let mut c = Command::new("taskkill"); c.args(["/PID", &pid.to_string(), "/T", "/F"]).stdout(Stdio::null()).stderr(Stdio::null()); #[cfg(windows)] { use std::os::windows::process::CommandExt; c.creation_flags(0x0800_0000); } let _ = c.status(); }
#[tauri::command]
pub fn kart_dur(k: State<'_, Kart>) { if !k.is.load(Ordering::SeqCst) { return; } k.iptal.store(true, Ordering::SeqCst); let p = k.pid.load(Ordering::SeqCst); if p != 0 { oldur(p); } }

// ---- kurulum
async fn indir(k: &Kart, url: &str, enfazla: u64, mut f: impl FnMut(u64, u64)) -> Result<Vec<u8>, String> {
    let c = reqwest::Client::builder().connect_timeout(Duration::from_secs(20)).read_timeout(Duration::from_secs(40)).user_agent("DevreLab").build().map_err(|e| e.to_string())?;
    let mut y = c.get(url).send().await.and_then(|y| y.error_for_status()).map_err(|_| "İndirilemedi. İnternet bağlantını denetle.".to_string())?; let top = y.content_length().unwrap_or(0); let mut b = Vec::new();
    while let Some(p) = y.chunk().await.map_err(|_| "İndirme yarıda kesildi, yeniden dene.".to_string())? { if k.iptal.load(Ordering::SeqCst) { return Err("İPTAL".into()); } b.extend_from_slice(&p); if b.len() as u64 > enfazla { return Err("Dosya beklenenden büyük".into()); } f(b.len() as u64, top); }
    Ok(b)
}
/// ESP32 ve Pico dizinlerinden seçilen çiplerin kullanmadığı araçları çıkarır: indirme 2,4 GB yerine yaklaşık 0,6 GB olur.
/// Kalanların adresi ve doğrulama özeti üreticinin yazdığı gibi kalır, arduino-cli hepsini yine denetler.
fn suz(j: &mut serde_json::Value, c: &Cip, cipler: &[String]) -> Result<(String, u64), String> {
    let bozuk = || "Kart dizini okunamadı".to_string();
    let p = j["packages"].as_array_mut().ok_or_else(bozuk)?; p.retain(|p| p["name"] == c.paket); let p = p.first_mut().ok_or_else(bozuk)?;
    let v = |x: &serde_json::Value| -> Option<Vec<u64>> { x["version"].as_str()?.split('.').map(|q| q.parse().ok()).collect() };
    let mut s = p["platforms"].as_array().ok_or_else(bozuk)?.iter().filter(|x| x["architecture"] == c.mimari && v(x).is_some()).max_by_key(|x| v(x)).ok_or_else(bozuk)?.clone();
    let riscv = cipler.iter().any(|x| matches!(x.as_str(), "esp32c3" | "esp32c6")); let xt = cipler.iter().any(|x| matches!(x.as_str(), "esp32" | "esp32s2" | "esp32s3"));
    let gerek = |ad: &str| -> bool { match c.paket {
        "esp32" => if ad.contains("gdb") || ad.contains("openocd") || ad.contains("dfu-util") { false } else if let Some(q) = ad.strip_suffix("-libs") { !q.starts_with("esp32") || cipler.iter().any(|x| x == q) } else if ad.contains("rv32") || ad.contains("riscv32") { riscv } else if ad.contains("esp-x32") || ad.contains("xtensa") { xt } else { true },
        "rp2040" => !ad.contains("riscv") && !ad.contains("openocd"),
        _ => true } };
    let d = s["toolsDependencies"].as_array_mut().ok_or_else(bozuk)?; d.retain(|t| t["name"].as_str().is_some_and(gerek));
    let anahtar = |t: &serde_json::Value| (t["name"].as_str().unwrap_or("").to_string(), t["version"].as_str().unwrap_or("").to_string()); let kalan: HashSet<_> = d.iter().map(anahtar).collect();
    let say = |x: &serde_json::Value| x.as_u64().or_else(|| x.as_str()?.parse().ok()).unwrap_or(0); let mut top = say(&s["size"]);
    if let Some(t) = p["tools"].as_array_mut() { t.retain(|t| kalan.contains(&anahtar(t))); for t in t.iter() { top += t["systems"].as_array().into_iter().flatten().filter(|y| y["host"].as_str().is_some_and(|h| h.contains("mingw32"))).map(|y| say(&y["size"])).max().unwrap_or(0); } }
    let sr = s["version"].as_str().unwrap_or("").to_string(); p["platforms"] = serde_json::json!([s]); Ok((sr, top))
}
fn dosya_url(y: &Path) -> Result<String, String> { url::Url::from_file_path(y).map(|u| u.to_string()).map_err(|_| "Klasör yolu geçersiz".into()) }
fn ayar_metni(k: &Path) -> Result<String, String> {
    let g = |a: &str| k.join(a).to_string_lossy().replace('\\', "/"); let mut u = Vec::new();
    if let Ok(d) = fs::read_dir(k.join("dizin")) { for e in d.flatten() { u.push(format!("    - \"{}\"\n", dosya_url(&e.path())?)); } } u.sort();
    Ok(format!("directories:\n  data: \"{}\"\n  downloads: \"{}\"\n  user: \"{}\"\nbuild_cache:\n  path: \"{}\"\nupdater:\n  enable_notification: false\nmetrics:\n  enabled: false\nboard_manager:\n  additional_urls:{}\n", g("data"), g("indir"), g("kutuphane"), g("onbellek"), if u.is_empty() { " []".into() } else { format!("\n{}", u.concat().trim_end()) }))
}
async fn araci_kur(app: &AppHandle, m: &Kart, k: &Path) -> Result<(), String> {
    if k.join("arduino-cli.exe").exists() { return Ok(()); }
    bildir(app, "asama", "Arduino derleyici aracı indiriliyor"); let b = indir(m, CLI, 60 * MB, |n, t| if t > 0 { bildir(app, "yuzde", (n * 100 / t).to_string()) }).await?;
    let h: String = Sha256::digest(&b).iter().map(|x| format!("{x:02x}")).collect(); if h != CLI_SHA { return Err("İndirilen araç doğrulanamadı, kurulmadı.".into()); }
    let (z, g) = (k.join("cli.zip"), k.join("cli-ac")); fs::write(&z, b).map_err(hata)?; let _ = fs::remove_dir_all(&g); fs::create_dir_all(&g).map_err(hata)?;
    // Windows 10 ve sonrasında hazır gelen arşiv aracı
    let mut c = Command::new(PathBuf::from(std::env::var_os("SystemRoot").unwrap_or("C:\\Windows".into())).join("System32\\tar.exe")); c.arg("-xf").arg(&z).arg("-C").arg(&g); #[cfg(windows)] { use std::os::windows::process::CommandExt; c.creation_flags(0x0800_0000); }
    if !c.status().is_ok_and(|s| s.success()) { return Err("Arşiv açılamadı".into()); }
    fs::rename(g.join("arduino-cli.exe"), k.join("arduino-cli.exe")).map_err(hata)?; let _ = fs::remove_dir_all(&g); let _ = fs::remove_file(&z); Ok(())
}
#[tauri::command]
pub async fn kart_kur(app: AppHandle, id: String) -> Result<(), String> {
    let c = cip(&id)?; let m = app.state::<Kart>(); let _b = m.basla()?; let (k, mut a) = (klasor(&app), ayar(&app)); if !yol_uygun(&k) { return Err("Klasör yolu uygun değil, başka bir klasör seç.".into()); }
    if a.klasor.is_none() { a.klasor = Some(k.clone()); ayar_yaz(&app, &a)?; }
    if bos_yer(&k) < (c.mb + c.disk) * MB { return Err(format!("Bu diskte yeterli yer yok. Kurulum sırasında yaklaşık {:.1} GB gerekiyor. Başka bir disk seç.", (c.mb + c.disk) as f64 / 1000.0)); }
    fs::create_dir_all(&k).map_err(hata)?; araci_kur(&app, &m, &k).await?;
    let (mut hedef, mut top) = (format!("{}:{}", c.paket, c.mimari), c.mb * MB); let mut cipler = a.cipler.clone(); if !cipler.contains(&id) { cipler.push(id.clone()); }
    if !c.dizin.is_empty() {
        bildir(&app, "asama", "Kart dizini indiriliyor"); let mut j = serde_json::from_slice(&indir(&m, c.dizin, 30 * MB, |_, _| {}).await?).map_err(|_| "Kart dizini okunamadı".to_string())?;
        let (s, t) = suz(&mut j, c, &cipler)?; top = t; hedef = format!("{hedef}@{s}"); let d = k.join("dizin"); fs::create_dir_all(&d).map_err(hata)?; fs::write(d.join(format!("package_{}_index.json", c.paket)), serde_json::to_vec(&j).unwrap()).map_err(hata)?;
    }
    fs::write(k.join("ayar.yaml"), ayar_metni(&k)?).map_err(hata)?;
    let ap = app.clone(); let r = spawn_blocking(move || -> Result<(), String> {
        bildir(&ap, "asama", "Listeler yenileniyor"); let mut q = komut(&k); q.args(["core", "update-index"]); kos(&ap, q)?;
        // aynı sürüm başka bir çip için kuruluysa eksik araçlar ancak yeniden kurulumla gelir
        if surum(&k, c).is_some() { bildir(&ap, "asama", "Var olan kurulum genişletiliyor"); fs::remove_dir_all(k.join("data/packages").join(c.paket).join("hardware").join(c.mimari)).map_err(hata)?; }
        bildir(&ap, "asama", format!("Derleyici indiriliyor (yaklaşık {} MB)", top / MB));
        let bit = Arc::new(AtomicBool::new(false)); let (b2, a2, d) = (bit.clone(), ap.clone(), k.join("indir")); let bas = boyut(&d);
        let iz = std::thread::spawn(move || { let mut kur = false; while !b2.load(Ordering::SeqCst) { let y = ((boyut(&d).saturating_sub(bas)) * 100 / top.max(1)).min(100); if y >= 99 && !kur { kur = true; bildir(&a2, "asama", "Dosyalar açılıyor, birkaç dakika sürebilir"); bildir(&a2, "yuzde", ""); } else if !kur { bildir(&a2, "yuzde", y.to_string()); } std::thread::sleep(Duration::from_millis(700)); } });
        let mut q = komut(&k); q.args(["core", "install", &hedef]); let s = kos(&ap, q); bit.store(true, Ordering::SeqCst); let _ = iz.join(); s?;
        let _ = fs::remove_dir_all(k.join("indir")); Ok(()) // açılan arşivlere artık gerek yok
    }).await.map_err(|e| e.to_string())?; r.map_err(son_satirlar)?;
    a.cipler = cipler; ayar_yaz(&app, &a)
}
#[tauri::command]
pub async fn kart_kaldir(app: AppHandle, id: String) -> Result<(), String> {
    let c = cip(&id)?; let m = app.state::<Kart>(); let _b = m.basla()?; let k = klasor(&app); let ap = app.clone();
    spawn_blocking(move || { let mut q = komut(&k); q.args(["core", "uninstall", &format!("{}:{}", c.paket, c.mimari)]); kos(&ap, q) }).await.map_err(|e| e.to_string())?.map_err(son_satirlar)?;
    let mut a = ayar(&app); a.cipler.retain(|x| cip(x).is_ok_and(|q| q.paket != c.paket || q.mimari != c.mimari)); ayar_yaz(&app, &a)
}
fn son_satirlar(s: String) -> String { let v: Vec<&str> = s.lines().filter(|l| !l.trim().is_empty()).collect(); v[v.len().saturating_sub(4)..].join("\n") }

// ---- derleme ve yükleme
fn guvenli(s: &str, ek: &str) -> bool { !s.is_empty() && s.len() < 160 && !s.starts_with('-') && s.chars().all(|c| c.is_ascii_alphanumeric() || ek.contains(c)) }
#[derive(Deserialize)]
pub struct Yukle { cip: String, fqbn: String, kod: String, kutuphaneler: Vec<String>, port: Option<String>, portsuz: bool }
#[tauri::command]
pub async fn kart_yukle(app: AppHandle, y: Yukle) -> Result<String, String> {
    let c = cip(&y.cip)?; if !guvenli(&y.fqbn, ":=,._-") || !y.fqbn.starts_with(&format!("{}:{}:", c.paket, c.mimari)) { return Err("Kart tanımı geçersiz".into()); }
    if y.kutuphaneler.len() > 40 || !y.kutuphaneler.iter().all(|l| guvenli(l, " ._-")) { return Err("Kütüphane adı geçersiz".into()); }
    if y.kod.len() > 2_000_000 { return Err("Kod çok büyük".into()); }
    if let Some(p) = &y.port { if !portlar().iter().any(|q| &q.ad == p) { return Err("Seçilen bağlantı noktası artık yok. Kabloyu denetle.".into()); } }
    let m = app.state::<Kart>(); let _b = m.basla()?; let k = klasor(&app); if !kurulu(&ayar(&app), &k, c) { return Err("Önce bu kartın derleyicisini kur.".into()); }
    let ap = app.clone(); spawn_blocking(move || -> Result<String, String> {
        fs::write(k.join("ayar.yaml"), ayar_metni(&k)?).map_err(hata)?; let t = k.join("taslak"); fs::create_dir_all(&t).map_err(hata)?; fs::write(t.join("taslak.ino"), &y.kod).map_err(hata)?;
        let kl = k.join("kutuphane/libraries"); let eksik: Vec<&String> = y.kutuphaneler.iter().filter(|l| !kl.join(l.replace(' ', "_")).exists()).collect();
        if !eksik.is_empty() { bildir(&ap, "asama", format!("Kütüphane kuruluyor: {}", eksik.iter().map(|s| s.as_str()).collect::<Vec<_>>().join(", "))); if !k.join("data/library_index.json").exists() { let mut q = komut(&k); q.args(["lib", "update-index"]); kos(&ap, q)?; } let mut q = komut(&k); q.args(["lib", "install"]).args(eksik); kos(&ap, q)?; }
        bildir(&ap, "asama", "Kod derleniyor (ilk seferde uzun sürebilir)"); let d = k.join("derleme").join(y.fqbn.replace(|c: char| !c.is_ascii_alphanumeric(), "_")); fs::create_dir_all(&d).map_err(hata)?;
        let mut q = komut(&k); q.args(["compile", "--fqbn", &y.fqbn, "--warnings", "none", "--build-path"]).arg(&d).arg(&t); let s = kos(&ap, q)?;
        if y.port.is_none() && !y.portsuz { return Ok(s); }
        seri_birak(&ap.state::<Kart>()); bildir(&ap, "asama", "Karta yazılıyor, kabloyu çıkarma");
        let mut q = komut(&k); q.args(["upload", "--fqbn", &y.fqbn]); if let Some(p) = &y.port { q.args(["--port", p]); } q.arg("--input-dir").arg(&d).arg(&t);
        Ok(s + &kos(&ap, q).map_err(|e| if e == "İPTAL" { e } else { format!("YUKLEME\n{e}") })?)
    }).await.map_err(|e| e.to_string())?
}

// ---- seri bağlantı
#[derive(Serialize)]
pub struct Port { ad: String, usb: bool, vid: u16, pid: u16, urun: String }
fn portlar() -> Vec<Port> { let mut v: Vec<Port> = serialport::available_ports().unwrap_or_default().into_iter().filter_map(|p| match p.port_type { serialport::SerialPortType::UsbPort(u) => Some(Port { ad: p.port_name, usb: true, vid: u.vid, pid: u.pid, urun: u.product.unwrap_or_default() }), serialport::SerialPortType::BluetoothPort => None, _ => Some(Port { ad: p.port_name, usb: false, vid: 0, pid: 0, urun: String::new() }) }).collect(); v.sort_by_key(|p| !p.usb); v }
#[tauri::command]
pub async fn seri_portlar() -> Vec<Port> { spawn_blocking(portlar).await.unwrap_or_default() }
fn seri_birak(k: &Kart) { let s = k.seri.lock().unwrap().take(); if let Some(s) = s { s.dur.store(true, Ordering::SeqCst); drop(s.yaz); let _ = s.is.join(); } }
#[derive(Serialize, Clone)]
struct SeriVeri { no: u32, b: Vec<u8>, bitti: bool }
#[tauri::command]
pub async fn seri_ac(app: AppHandle, port: String, hiz: u32) -> Result<u32, String> {
    spawn_blocking(move || {
        if !(300..=2_000_000).contains(&hiz) || !portlar().iter().any(|p| p.ad == port) { return Err("Bağlantı noktası bulunamadı".into()); }
        let k = app.state::<Kart>(); if k.is.load(Ordering::SeqCst) { return Err("Karta yükleme sürüyor".into()); } seri_birak(&k);
        let mut p = serialport::new(&port, hiz).timeout(Duration::from_millis(60)).dtr_on_open(true).open().map_err(|e| match e.kind() { serialport::ErrorKind::Io(std::io::ErrorKind::PermissionDenied) => format!("{port} başka bir programda açık. Arduino IDE gibi programları kapat."), _ => format!("{port} açılamadı: {e}") })?; let _ = p.write_request_to_send(true);
        let mut o = p.try_clone().map_err(|e| e.to_string())?; let (dur, no) = (Arc::new(AtomicBool::new(false)), k.seri_no.fetch_add(1, Ordering::SeqCst) + 1); let (d, ap) = (dur.clone(), app.clone());
        let is = std::thread::spawn(move || { let (mut b, mut t, mut son) = ([0u8; 4096], Vec::new(), Instant::now()); let at = |b: Vec<u8>, bitti: bool| { let _ = ap.emit_to("ana", "seri", SeriVeri { no, b, bitti }); };
            while !d.load(Ordering::SeqCst) { match o.read(&mut b) { Ok(n) => t.extend_from_slice(&b[..n]), Err(e) if matches!(e.kind(), std::io::ErrorKind::TimedOut | std::io::ErrorKind::Interrupted) => {} Err(_) => { at(std::mem::take(&mut t), true); return; } }
                // arayüzü boğmamak için saniyede en çok 25 paket
                if !t.is_empty() && (son.elapsed() > Duration::from_millis(40) || t.len() > 60_000) { at(std::mem::take(&mut t), false); son = Instant::now(); } } at(t, true); });
        *k.seri.lock().unwrap() = Some(Seri { yaz: p, dur, is }); Ok(no)
    }).await.map_err(|e| e.to_string())?
}
#[tauri::command]
pub async fn seri_yaz(app: AppHandle, metin: String) -> Result<(), String> { spawn_blocking(move || { let k = app.state::<Kart>(); let mut s = k.seri.lock().unwrap(); s.as_mut().ok_or("Seri bağlantı kapalı")?.yaz.write_all(metin.as_bytes()).map_err(|e| e.to_string()) }).await.map_err(|e| e.to_string())? }
#[tauri::command]
pub async fn seri_kapat(app: AppHandle) { let _ = spawn_blocking(move || seri_birak(&app.state::<Kart>())).await; }

#[cfg(test)]
mod deneme {
    use super::*;
    use serde_json::json;
    #[test]
    fn dizin_suzme() {
        let a = |n: &str| json!({ "packager": "esp32", "name": n, "version": "1" }); let t = |n: &str| json!({ "name": n, "version": "1", "systems": [{ "host": "i686-mingw32", "size": "10", "checksum": "SHA-256:ab", "url": "u" }, { "host": "x86_64-linux", "size": "99" }] });
        let adlar = ["esp-x32", "xtensa-esp-elf-gdb", "esp-rv32", "openocd-esp32", "esptool_py", "esp32-libs", "esp32c3-libs", "esp32s3-libs", "esp32p4_es-libs"];
        let j = json!({ "packages": [{ "name": "esp32", "platforms": [{ "architecture": "esp32", "version": "9.0.0-rc1" }, { "architecture": "esp32", "version": "3.10.0", "size": "5", "toolsDependencies": adlar.map(a) }, { "architecture": "esp32", "version": "3.9.0" }], "tools": adlar.map(t) }, { "name": "başka" }] });
        let ad = |j: &serde_json::Value| j["packages"][0]["tools"].as_array().unwrap().iter().map(|t| t["name"].as_str().unwrap().to_string()).collect::<Vec<_>>();
        let mut q = j.clone(); assert_eq!(suz(&mut q, cip("esp32").unwrap(), &["esp32".into()]).unwrap(), ("3.10.0".into(), 35)); assert_eq!(ad(&q), ["esp-x32", "esptool_py", "esp32-libs"]); assert_eq!(q["packages"].as_array().unwrap().len(), 1); assert_eq!(q["packages"][0]["tools"][0]["systems"][0]["checksum"], "SHA-256:ab");
        let mut q = j.clone(); suz(&mut q, cip("esp32c3").unwrap(), &["esp32c3".into()]).unwrap(); assert_eq!(ad(&q), ["esp-rv32", "esptool_py", "esp32c3-libs"]);
        let mut q = j; suz(&mut q, cip("esp32").unwrap(), &["esp32c3".into(), "esp32s3".into()]).unwrap(); assert_eq!(ad(&q), ["esp-x32", "esp-rv32", "esptool_py", "esp32c3-libs", "esp32s3-libs"]);
        assert!(suz(&mut json!({}), cip("esp32").unwrap(), &[]).is_err());
    }
    #[test]
    fn girdi_denetimi() {
        assert!(guvenli("esp32:esp32:esp32c3:CDCOnBoot=cdc", ":=,._-")); for k in ["--config-file", "a b", "a&b", "", "a\"b", "../x"] { assert!(!guvenli(k, ":=,._-"), "{k}"); } assert!(guvenli("DHT sensor library", " ._-")); assert!(!guvenli("--git-url", " ._-"));
        assert!(yol_uygun(Path::new("D:\\DevreLab-Araclar"))); assert!(!yol_uygun(Path::new("D:\\Devre Uygulaması\\x"))); assert!(!yol_uygun(Path::new("\\\\sunucu\\x"))); assert!(cip("rm").is_err());
    }
    #[test]
    fn satir_bolme() { let mut v = vec![]; satirlar("a\r\nyaz 10%\ryaz 20%\n\nson".as_bytes(), |s| v.push(s.to_string())); assert_eq!(v, ["a", "yaz 10%", "yaz 20%", "son"]); }
    #[test]
    fn yer_ve_ayar() {
        assert!(bos_yer(Path::new("C:\\olmayan\\klasor")) > 0); let v = varsayilan(); assert!(yol_uygun(&v), "{v:?}");
        let k = std::env::temp_dir().join(format!("devrelab-kart-{}", std::process::id())); fs::create_dir_all(k.join("dizin")).unwrap(); assert!(!ayar_metni(&k).unwrap().contains("[]") || fs::read_dir(k.join("dizin")).unwrap().count() == 0); fs::write(k.join("dizin/package_esp32_index.json"), "{}").unwrap();
        let m = ayar_metni(&k).unwrap(); assert!(m.contains("    - \"file:///") && m.contains("package_esp32_index.json\"")); assert_eq!(boyut(&k), 2); fs::remove_dir_all(&k).unwrap();
    }
}
