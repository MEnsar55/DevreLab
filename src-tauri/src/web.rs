//! Kartın web sayfasını gerçek tarayıcıda açar. Normalde yalnızca bu bilgisayardan erişilir (127.0.0.1 ve ::1).
//! Kullanıcı telefonu bağlamak isterse ev ağına da açılır; o zaman QR koddaki rastgele anahtarı bilmeyen giremez.
//! İstekler arayüze iletilir, yanıtı benzetilen kart verir.
use bytes::Bytes;
use http_body_util::{BodyExt, Full, Limited};
use hyper::{body::Incoming, header, server::conn::http1, service::service_fn, Request, Response};
use hyper_util::rt::TokioIo;
use serde::{Deserialize, Serialize};
use std::{collections::HashMap, convert::Infallible, sync::{atomic::{AtomicU64, Ordering}, Mutex}, time::Duration};
use tauri::{AppHandle, Emitter, Manager};
use tokio::{net::TcpListener, sync::oneshot};

/// Kendi adı var: tarayıcı, sayfanın çerezlerini localhost'taki başka programlarınkinden ayrı tutar.
const AD: &str = "kart.localhost";
const PORT: u16 = 8042;

#[derive(Default)]
pub struct Web { port: tokio::sync::Mutex<Option<u16>>, sira: AtomicU64, bekleyen: Mutex<HashMap<u64, oneshot::Sender<Yanit>>>, ev: Mutex<Option<Ev>> }
struct Ev { anahtar: String, adresler: Vec<Adres>, isler: Vec<tauri::async_runtime::JoinHandle<()>> }
#[derive(Serialize, Clone)]
pub struct Adres { ad: String, url: String }
#[derive(Serialize, Clone)]
struct Istek { id: u64, method: String, path: String, body: String }
#[derive(Deserialize)]
pub struct Yanit { status: u16, tur: String, body: String, #[serde(default)] bas: HashMap<String, String>, /** Gövde metin değil: her harf bir bayt */ #[serde(default)] ikili: bool }

type Cevap = Response<Full<Bytes>>;
fn duz(kod: u16, m: &str) -> Cevap { Response::builder().status(kod).header(header::CONTENT_TYPE, "text/plain; charset=utf-8").body(Full::new(Bytes::from(m.to_string()))).unwrap() }

#[derive(Debug, PartialEq)]
enum Kapi { Gec, Yonlendir, Kapali }
/// Başka sitelerin ya da başka bir adla gelenlerin (DNS oyunu) karta istek göndermesini önler.
fn kapi(host: &str, origin: Option<&str>, port: u16) -> Kapi {
    let biz = format!("{AD}:{port}");
    if host == biz { return if origin.is_none_or(|o| o == format!("http://{biz}")) { Kapi::Gec } else { Kapi::Kapali }; }
    if [format!("localhost:{port}"), format!("127.0.0.1:{port}"), format!("[::1]:{port}")].iter().any(|h| h == host) && origin.is_none() { Kapi::Yonlendir } else { Kapi::Kapali }
}

/// Ev ağından gelen istek: ad tam bizim adresimiz, anahtar da doğru olmalı
#[derive(Debug, PartialEq)]
enum EvKapi { Gec, Tanit, Kapali }
fn ev_kapi(host: &str, origin: Option<&str>, cerez: &str, sorgu: Option<&str>, biz: &str, anahtar: &str) -> EvKapi {
    if host != biz || !origin.is_none_or(|o| o == format!("http://{biz}")) { return EvKapi::Kapali; }
    if sorgu.is_some_and(|q| q.strip_prefix("anahtar=") == Some(anahtar)) { return EvKapi::Tanit; }
    if cerez.split(';').any(|c| c.trim().strip_prefix("devrelab=") == Some(anahtar)) { EvKapi::Gec } else { EvKapi::Kapali }
}
async fn ev_karsila(app: AppHandle, biz: String, rq: Request<Incoming>) -> Result<Cevap, Infallible> {
    let bas = |k: header::HeaderName| rq.headers().get(k).map(|v| v.to_str().unwrap_or("?").to_string());
    let anahtar = app.state::<Web>().ev.lock().unwrap().as_ref().map(|e| e.anahtar.clone()); let Some(anahtar) = anahtar else { return Ok(duz(403, crate::dilde("Telefon erişimi kapatıldı.", "Phone access is turned off."))) };
    match ev_kapi(&bas(header::HOST).unwrap_or_default(), bas(header::ORIGIN).as_deref(), &bas(header::COOKIE).unwrap_or_default(), rq.uri().query(), &biz, &anahtar) {
        EvKapi::Gec => iletle(app, rq).await,
        EvKapi::Tanit => Ok(Response::builder().status(303).header(header::LOCATION, "/").header(header::SET_COOKIE, format!("devrelab={anahtar}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200")).header(header::CACHE_CONTROL, "no-store").header(header::REFERRER_POLICY, "no-referrer").body(Full::default()).unwrap()),
        EvKapi::Kapali => Ok(duz(403, crate::dilde("Bu sayfayı açmak için DevreLab'daki QR kodu okut.", "Scan the QR code in DevreLab to open this page."))),
    }
}
async fn karsila(app: AppHandle, port: u16, rq: Request<Incoming>) -> Result<Cevap, Infallible> {
    let bas = |k: header::HeaderName| rq.headers().get(k).map(|v| v.to_str().unwrap_or("?").to_string());
    let path = rq.uri().path_and_query().map_or("/".into(), |p| p.to_string());
    match kapi(&bas(header::HOST).unwrap_or_default(), bas(header::ORIGIN).as_deref(), port) {
        Kapi::Gec => {}
        Kapi::Yonlendir => return Ok(Response::builder().status(307).header(header::LOCATION, format!("http://{AD}:{port}{path}")).body(Full::default()).unwrap()),
        Kapi::Kapali => return Ok(duz(403, crate::dilde("İzin yok", "Not allowed"))),
    }
    iletle(app, rq).await
}
/// İsteği arayüze iletir, benzetilen kartın yanıtını döndürür
async fn iletle(app: AppHandle, rq: Request<Incoming>) -> Result<Cevap, Infallible> {
    let path = rq.uri().path_and_query().map_or("/".into(), |p| p.to_string());
    let method = rq.method().to_string();
    let Ok(govde) = Limited::new(rq.into_body(), 100_000).collect().await else { return Ok(duz(413, crate::dilde("İstek çok büyük", "The request is too large"))) };
    let body = String::from_utf8_lossy(&govde.to_bytes()).into_owned();
    let w = app.state::<Web>(); let id = w.sira.fetch_add(1, Ordering::Relaxed); let (ver, al) = oneshot::channel();
    w.bekleyen.lock().unwrap().insert(id, ver);
    let _ = app.emit_to("ana", "web", Istek { id, method, path, body });
    let y = tokio::time::timeout(Duration::from_secs(12), al).await;
    w.bekleyen.lock().unwrap().remove(&id);
    let Ok(Ok(y)) = y else { return Ok(duz(504, crate::dilde("Kart yanıt vermedi", "The board did not answer"))) };
    let mut c = Response::builder().status(y.status).header(header::CONTENT_TYPE, y.tur);
    for (k, v) in y.bas {
        if matches!(k.as_str(), "content-type" | "content-length" | "transfer-encoding" | "connection") { continue; }
        if let (Ok(k), Ok(v)) = (header::HeaderName::from_bytes(k.as_bytes()), header::HeaderValue::from_str(&v)) { c = c.header(k, v); }
    }
    let govde = if y.ikili { Bytes::from(y.body.chars().map(|k| k as u8).collect::<Vec<u8>>()) } else { Bytes::from(y.body) };
    Ok(c.body(Full::new(govde)).unwrap_or_else(|_| duz(502, crate::dilde("Kart geçersiz bir yanıt gönderdi", "The board sent an invalid response"))))
}

fn dinle(app: AppHandle, l: TcpListener, port: u16) {
    tauri::async_runtime::spawn(async move {
        loop {
            let Ok((s, _)) = l.accept().await else { tokio::time::sleep(Duration::from_millis(200)).await; continue };
            let app = app.clone();
            tauri::async_runtime::spawn(async move { let _ = http1::Builder::new().serve_connection(TokioIo::new(s), service_fn(move |r| karsila(app.clone(), port, r))).await; });
        }
    });
}

/// Sunucuyu ilk istendiğinde başlatır, kartın adresini döndürür.
pub async fn baslat(app: AppHandle) -> Result<String, String> {
    let w = app.state::<Web>(); let mut p = w.port.lock().await;
    if p.is_none() {
        let l = match TcpListener::bind(("127.0.0.1", PORT)).await { Ok(l) => l, Err(_) => TcpListener::bind(("127.0.0.1", 0)).await.map_err(|e| e.to_string())? };
        let n = l.local_addr().map_err(|e| e.to_string())?.port();
        if let Ok(l6) = TcpListener::bind(("::1", n)).await { dinle(app.clone(), l6, n); }
        dinle(app.clone(), l, n); *p = Some(n);
    }
    Ok(format!("http://{AD}:{}/", p.unwrap()))
}
/// Telefonun ulaşabileceği ağ kartları; sanal ağlar ve VPN'ler elenir, Wi-Fi öne alınır
fn ev_adresleri() -> Vec<(String, std::net::Ipv4Addr)> {
    let mut v: Vec<_> = if_addrs::get_if_addrs().unwrap_or_default().into_iter().filter_map(|i| match i.ip() { std::net::IpAddr::V4(a) if a.is_private() && !sanal(&i.name) => Some((i.name, a)), _ => None }).collect();
    v.sort_by_key(|(ad, a)| { let k = ad.to_lowercase(); (!(k.contains("wi-fi") || k.contains("wlan") || k.contains("kablosuz")), a.octets()[0] != 192) }); v.truncate(3); v
}
fn sanal(ad: &str) -> bool { let k = ad.to_lowercase(); ["vethernet", "virtual", "vmware", "vbox", "docker", "wsl", "hyper-v", "warp", "vpn", "tap", "tun", "hamachi", "zerotier", "tailscale", "bluetooth", "loopback", "wireguard"].iter().any(|x| k.contains(x)) }
/// Kartın sayfasını aynı ağdaki telefona açar. Her açılışta yeni anahtar üretilir.
pub async fn telefon_ac(app: AppHandle) -> Result<Vec<Adres>, String> {
    telefon_kapat(&app); let mut h = [0u8; 12]; getrandom::fill(&mut h).map_err(|e| e.to_string())?; let anahtar: String = h.iter().map(|b| format!("{b:02x}")).collect();
    let (mut adresler, mut isler) = (vec![], vec![]);
    for (ad, ip) in ev_adresleri() {
        let l = match TcpListener::bind((ip, PORT)).await { Ok(l) => l, Err(_) => match TcpListener::bind((ip, 0)).await { Ok(l) => l, Err(_) => continue } }; let Ok(yer) = l.local_addr() else { continue }; let biz = yer.to_string();
        adresler.push(Adres { ad, url: format!("http://{biz}/?anahtar={anahtar}") }); let app = app.clone();
        isler.push(tauri::async_runtime::spawn(async move { loop { let Ok((s, _)) = l.accept().await else { tokio::time::sleep(Duration::from_millis(200)).await; continue }; let (app, biz) = (app.clone(), biz.clone()); tauri::async_runtime::spawn(async move { let _ = http1::Builder::new().serve_connection(TokioIo::new(s), service_fn(move |r| ev_karsila(app.clone(), biz.clone(), r))).await; }); } }));
    }
    if adresler.is_empty() { return Err("Bilgisayar bir ev ağına bağlı değil. Telefonla aynı Wi-Fi ağına bağlan.".into()); }
    *app.state::<Web>().ev.lock().unwrap() = Some(Ev { anahtar, adresler: adresler.clone(), isler }); Ok(adresler)
}
pub fn telefon_kapat(app: &AppHandle) { if let Some(e) = app.state::<Web>().ev.lock().unwrap().take() { for i in e.isler { i.abort(); } } }
pub fn telefon_durum(app: &AppHandle) -> Vec<Adres> { app.state::<Web>().ev.lock().unwrap().as_ref().map(|e| e.adresler.clone()).unwrap_or_default() }
pub fn yanitla(w: &Web, id: u64, y: Yanit) { if let Some(v) = w.bekleyen.lock().unwrap().remove(&id) { let _ = v.send(y); } }

#[cfg(test)]
mod deneme {
    use super::*;
    #[test]
    fn ev_kapisi() {
        let k = |h, o, c, q| ev_kapi(h, o, c, q, "192.168.1.5:8042", "abc"); let b = "192.168.1.5:8042";
        assert_eq!(k(b, None, "", Some("anahtar=abc")), EvKapi::Tanit); assert_eq!(k(b, None, "x=1; devrelab=abc", None), EvKapi::Gec); assert_eq!(k(b, Some("http://192.168.1.5:8042"), "devrelab=abc", Some("a=1")), EvKapi::Gec);
        for (h, o, c, q) in [(b, None, "", None), (b, None, "devrelab=abcd", None), (b, None, "devrelab=", None), (b, None, "", Some("anahtar=ab")), ("kotu.example:8042", None, "devrelab=abc", None), (b, Some("https://kotu.example"), "devrelab=abc", None), ("kart.localhost:8042", None, "devrelab=abc", None)] { assert_eq!(k(h, o, c, q), EvKapi::Kapali, "{h} {o:?} {c} {q:?}"); }
        assert!(sanal("vEthernet (WSL)") && sanal("CloudflareWARP") && !sanal("Wi-Fi") && !sanal("Ethernet")); for (_, a) in ev_adresleri() { assert!(a.is_private()); }
    }
    #[test]
    fn kapi_denetimi() {
        let k = |h, o| kapi(h, o, 8042);
        assert_eq!(k("kart.localhost:8042", None), Kapi::Gec); assert_eq!(k("kart.localhost:8042", Some("http://kart.localhost:8042")), Kapi::Gec);
        assert_eq!(k("localhost:8042", None), Kapi::Yonlendir); assert_eq!(k("127.0.0.1:8042", None), Kapi::Yonlendir);
        for (h, o) in [("kart.localhost:8042", Some("https://kotu.example")), ("kart.localhost:8042", Some("null")), ("kotu.example:8042", None), ("", None), ("localhost:8042", Some("http://localhost:3000")), ("kart.localhost:80", None)] { assert_eq!(k(h, o), Kapi::Kapali, "{h} {o:?}"); }
    }
}
