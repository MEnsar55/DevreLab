//! Yapay zekâ bağlantısı. Anahtarlar Windows Kimlik Bilgileri Yöneticisi'nde durur, arayüze geri verilmez.
//! Bilinen sağlayıcıların adresi burada sabittir: arayüz anahtarı başka bir adrese göndertemez.
use crate::{ag::yasak_ip, dilde};
use reqwest::{redirect, Client, Url};
use serde::{Deserialize, Serialize};
use std::{sync::OnceLock, time::Duration};
use tauri::{ipc::Channel, AppHandle, State};
use tokio::sync::Notify;

struct Sag { id: &'static str, kok: &'static str, site: &'static str }
const SAG: [Sag; 4] = [
    Sag { id: "gemini", kok: "https://generativelanguage.googleapis.com/v1beta/openai", site: "https://aistudio.google.com/apikey" },
    Sag { id: "claude", kok: "https://api.anthropic.com/v1", site: "https://platform.claude.com/settings/keys" },
    Sag { id: "openai", kok: "https://api.openai.com/v1", site: "https://platform.openai.com/api-keys" },
    Sag { id: "openrouter", kok: "https://openrouter.ai/api/v1", site: "https://openrouter.ai/keys" },
];
const OZEL: &str = "ozel";
const MAX: usize = 8 * 1024 * 1024;
fn bul(id: &str) -> Option<&'static Sag> { SAG.iter().find(|s| s.id == id) }

#[derive(Default)]
pub struct Yz { dur: Notify }
#[derive(Serialize, Deserialize, Default)]
struct Kayit { anahtar: String, adres: String }
#[derive(Serialize)]
pub struct Durum { id: String, adres: String }
#[derive(Serialize)]
pub struct Yanit { status: u16, body: String }

#[cfg(windows)]
mod kasa {
    use windows::{core::{HSTRING, PCWSTR, PWSTR}, Win32::Security::Credentials::*};
    pub fn oku(ad: &str) -> Option<Vec<u8>> {
        let mut p = std::ptr::null_mut::<CREDENTIALW>();
        // Windows'un ayırdığı bellek kopyalanıp geri verilir
        unsafe {
            CredReadW(&HSTRING::from(ad), CRED_TYPE_GENERIC, None, &mut p).ok()?;
            let b = std::slice::from_raw_parts((*p).CredentialBlob, (*p).CredentialBlobSize as usize).to_vec();
            CredFree(p as *const _); Some(b)
        }
    }
    pub fn yaz(ad: &str, b: &mut [u8]) -> Result<(), String> {
        let (h, k) = (HSTRING::from(ad), HSTRING::from("DevreLab"));
        let c = CREDENTIALW { Type: CRED_TYPE_GENERIC, TargetName: PWSTR(PCWSTR(h.as_ptr()).0 as *mut _), UserName: PWSTR(PCWSTR(k.as_ptr()).0 as *mut _), CredentialBlobSize: b.len() as u32, CredentialBlob: b.as_mut_ptr(), Persist: CRED_PERSIST_LOCAL_MACHINE, ..Default::default() };
        unsafe { CredWriteW(&c, 0) }.map_err(|e| e.message())
    }
    pub fn sil(ad: &str) { let _ = unsafe { CredDeleteW(&HSTRING::from(ad), CRED_TYPE_GENERIC, None) }; }
}
#[cfg(not(windows))]
mod kasa {
    pub fn oku(_: &str) -> Option<Vec<u8>> { None }
    pub fn yaz(_: &str, _: &mut [u8]) -> Result<(), String> { Err("Bu sistemde anahtar saklanamıyor".into()) }
    pub fn sil(_: &str) {}
}
fn kasa_adi(app: &AppHandle, id: &str) -> String { format!("{}:yz:{id}", app.config().identifier) }
fn kayit(app: &AppHandle, id: &str) -> Option<Kayit> { serde_json::from_slice(&kasa::oku(&kasa_adi(app, id))?).ok() }

/// Kullanıcının kendi sunucusu: https ya da yalnız bu bilgisayar ve ev ağı için http
fn adres_coz(s: &str) -> Result<String, String> {
    let gecersiz = || dilde("Adres geçersiz. Örnek: http://localhost:11434/v1", "Invalid address. Example: http://localhost:11434/v1").to_string();
    let u = Url::parse(s.trim()).map_err(|_| gecersiz())?;
    if !u.username().is_empty() || u.password().is_some() || u.query().is_some() || u.fragment().is_some() { return Err(gecersiz()); }
    let yakin = match u.host() { Some(url::Host::Domain(d)) => d == "localhost", Some(url::Host::Ipv4(a)) => yasak_ip(a.into()), Some(url::Host::Ipv6(a)) => yasak_ip(a.into()), None => return Err(gecersiz()) };
    if u.scheme() != "https" && !(u.scheme() == "http" && yakin) { return Err(dilde("İnternetteki adresler https ile başlamalı", "Internet addresses must start with https").into()); }
    Ok(u.as_str().trim_end_matches('/').to_string())
}

fn istemci() -> &'static Client {
    static C: OnceLock<Client> = OnceLock::new();
    // Yönlendirme izlenmez: anahtar başka bir siteye taşınmasın. Düşünen modeller uzun süre sessiz kalabilir.
    C.get_or_init(|| Client::builder().redirect(redirect::Policy::none()).connect_timeout(Duration::from_secs(15)).read_timeout(Duration::from_secs(300)).timeout(Duration::from_secs(900)).user_agent("DevreLab").build().expect("yz istemcisi"))
}
fn hata(e: reqwest::Error) -> String {
    if e.is_timeout() { return dilde("Zaman aşımı: sağlayıcı yanıt vermedi", "Timed out: the provider did not respond").into(); }
    if e.is_connect() { return dilde("Sağlayıcıya bağlanılamadı. İnternetini ve adresi denetle.", "Could not connect to the provider. Check your internet connection and the address.").into(); }
    let mut s: &dyn std::error::Error = &e;
    while let Some(i) = s.source() { s = i; }
    s.to_string()
}

#[tauri::command]
pub fn yz_durum(app: AppHandle) -> Vec<Durum> {
    SAG.iter().map(|s| s.id).chain([OZEL]).filter_map(|id| kayit(&app, id).map(|k| Durum { id: id.into(), adres: k.adres })).collect()
}
/// Anahtar boşsa kayıt silinir (kendi adresinde anahtar isteğe bağlıdır)
#[tauri::command]
pub fn yz_anahtar(app: AppHandle, id: String, anahtar: String, adres: String) -> Result<(), String> {
    let ozel = id == OZEL;
    if !ozel && bul(&id).is_none() { return Err("Bilinmeyen sağlayıcı".into()); }
    let (anahtar, ad) = (anahtar.trim().to_string(), kasa_adi(&app, &id));
    if anahtar.is_empty() && (!ozel || adres.trim().is_empty()) { kasa::sil(&ad); return Ok(()); }
    if anahtar.len() > 1000 || !anahtar.bytes().all(|b| b.is_ascii_graphic()) { return Err(dilde("Anahtar geçersiz karakter içeriyor. Yalnızca anahtarı yapıştır.", "The key contains invalid characters. Paste only the key.").into()); }
    let adres = if ozel { adres_coz(&adres)? } else { String::new() };
    kasa::yaz(&ad, &mut serde_json::to_vec(&Kayit { anahtar, adres }).map_err(|e| e.to_string())?)
}
#[tauri::command]
pub fn yz_site(id: String) -> Result<(), String> { let s = bul(&id).ok_or("Bilinmeyen sağlayıcı")?; tauri_plugin_opener::open_url(s.site, None::<&str>).map_err(|e| e.to_string()) }
#[tauri::command]
pub fn yz_dur(y: State<'_, Yz>) { y.dur.notify_waiters() }

/// Başarılı sohbet yanıtı satır satır kanala akar; model listesi ve hatalar gövdede döner.
#[tauri::command]
pub async fn yz_iste(app: AppHandle, y: State<'_, Yz>, id: String, govde: Option<String>, kanal: Channel<String>) -> Result<Yanit, String> {
    let k = kayit(&app, &id).ok_or_else(|| dilde("Önce anahtarını ekle", "Add your key first").to_string())?;
    let (kok, claude) = match bul(&id) { Some(s) => (s.kok.to_string(), s.id == "claude"), None => (adres_coz(&k.adres)?, false) };
    let govde_yok = govde.is_none();
    let q = match govde {
        Some(g) => istemci().post(format!("{kok}{}", if claude { "/messages" } else { "/chat/completions" })).header("content-type", "application/json").body(g),
        None => istemci().get(format!("{kok}/models{}", if claude { "?limit=1000" } else { "" })).timeout(Duration::from_secs(20)),
    };
    // OpenRouter model listesini herkese verir; anahtar ayrıca denenir
    if id == "openrouter" && govde_yok {
        let r = istemci().get(format!("{kok}/key")).bearer_auth(&k.anahtar).timeout(Duration::from_secs(20)).send().await.map_err(hata)?;
        if !r.status().is_success() { return Ok(Yanit { status: r.status().as_u16(), body: r.text().await.map_err(hata)?.chars().take(4000).collect() }); }
    }
    let q = if claude { q.header("x-api-key", &k.anahtar).header("anthropic-version", "2023-06-01") } else if k.anahtar.is_empty() { q } else { q.bearer_auth(&k.anahtar) };
    let is = async {
        let mut r = q.send().await.map_err(hata)?;
        let status = r.status().as_u16();
        let (mut b, mut toplam) = (Vec::<u8>::new(), 0usize);
        let akis = !govde_yok && r.status().is_success();
        while let Some(p) = r.chunk().await.map_err(hata)? {
            toplam += p.len(); if toplam > MAX { return Err(dilde("Yanıt çok büyük", "The response is too large").to_string()); }
            b.extend_from_slice(&p);
            // satır bitmeden gönderilmez: çok baytlı harfler bölünmesin
            if akis { while let Some(n) = b.iter().position(|c| *c == b'\n') { let s: Vec<u8> = b.drain(..=n).collect(); let s = String::from_utf8_lossy(&s); let s = s.trim(); if !s.is_empty() { kanal.send(s.to_string()).map_err(|e| e.to_string())?; } } }
        }
        if akis && !b.is_empty() { kanal.send(String::from_utf8_lossy(&b).trim().to_string()).map_err(|e| e.to_string())?; b.clear(); }
        Ok(Yanit { status, body: String::from_utf8_lossy(&b).into_owned() })
    };
    tokio::select! { r = is => r, _ = y.dur.notified() => Err("DURDU".into()) }
}

#[cfg(test)]
mod deneme {
    use super::*;
    #[test]
    fn adresler() {
        for (a, b) in [("http://localhost:11434/v1/", "http://localhost:11434/v1"), (" https://api.example.com/v1 ", "https://api.example.com/v1"), ("http://192.168.1.5:1234/v1", "http://192.168.1.5:1234/v1")] { assert_eq!(adres_coz(a).unwrap(), b); }
        for a in ["", "localhost", "http://example.com/v1", "http://8.8.8.8/v1", "file:///c:/x", "https://u:p@example.com", "https://example.com/?a=1"] { assert!(adres_coz(a).is_err(), "{a}"); }
    }
    #[test]
    #[cfg(windows)]
    fn kasa_gidis_donus() {
        let ad = format!("app.devrelab.test:{}", std::process::id()); assert!(kasa::oku(&ad).is_none());
        kasa::yaz(&ad, &mut "çok-gizli".as_bytes().to_vec()).unwrap(); assert_eq!(kasa::oku(&ad).unwrap(), "çok-gizli".as_bytes());
        kasa::sil(&ad); assert!(kasa::oku(&ad).is_none());
    }
}
