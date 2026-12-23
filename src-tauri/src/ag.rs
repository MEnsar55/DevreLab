//! Ağ köprüsü: benzetilen kartın HTTP isteklerini bilgisayarın internetinden geçirir.
//! Ev ağındaki cihazlara ve bu bilgisayara erişemez. Kurallar scripts/ag.mjs ile aynıdır.
use reqwest::{
    dns::{Addrs, Name, Resolve, Resolving},
    header::{HeaderMap, HeaderName, HeaderValue},
    redirect, Client, Method, Url,
};
use serde::{Deserialize, Serialize};
use std::{collections::HashMap, net::{IpAddr, SocketAddr}, sync::{Arc, OnceLock}, time::Duration};

const MAX: usize = 2 * 1024 * 1024;
const YEREL: &str = "Yerel ağ adreslerine izin verilmiyor";

pub fn yasak_ip(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(a) => {
            let n = u32::from(a);
            [([0, 0, 0, 0], 8), ([10, 0, 0, 0], 8), ([100, 64, 0, 0], 10), ([127, 0, 0, 0], 8), ([169, 254, 0, 0], 16), ([172, 16, 0, 0], 12), ([192, 0, 0, 0], 24), ([192, 168, 0, 0], 16), ([198, 18, 0, 0], 15), ([224, 0, 0, 0], 4), ([240, 0, 0, 0], 4)]
                .iter().any(|(b, k)| (n ^ u32::from_be_bytes(*b)) >> (32 - k) == 0)
        }
        // yalnız genel adresler (2000::/3); içinde IPv4 taşıyan 6to4 ve Teredo hariç
        IpAddr::V6(a) => { let s = a.segments(); s[0] & 0xe000 != 0x2000 || s[0] == 0x2002 || (s[0] == 0x2001 && s[1] == 0) }
    }
}

/// Ad çözümünden sonra denetler: genel bir ad yerel adrese yönlendirilse de bağlanılmaz.
struct Cozucu;
impl Resolve for Cozucu {
    fn resolve(&self, ad: Name) -> Resolving {
        Box::pin(async move {
            let v: Vec<SocketAddr> = tokio::net::lookup_host((ad.as_str(), 0)).await?.filter(|a| !yasak_ip(a.ip())).collect();
            if v.is_empty() { return Err(YEREL.into()); }
            Ok(Box::new(v.into_iter()) as Addrs)
        })
    }
}

fn istemci() -> &'static Client {
    static C: OnceLock<Client> = OnceLock::new();
    C.get_or_init(|| Client::builder().dns_resolver(Arc::new(Cozucu)).redirect(redirect::Policy::none()).no_proxy().timeout(Duration::from_secs(15)).user_agent("DevreLab").build().expect("ağ istemcisi"))
}

#[derive(Deserialize)]
pub struct Istek { url: String, method: Option<String>, headers: Option<HashMap<String, String>>, body: Option<String> }
#[derive(Serialize)]
pub struct Yanit { pub status: i32, pub body: String, #[serde(skip_serializing_if = "Option::is_none")] pub err: Option<String> }

fn basliklar(h: &HashMap<String, String>) -> HeaderMap {
    let mut m = HeaderMap::new();
    for (k, v) in h {
        let k = k.to_ascii_lowercase();
        if matches!(k.as_str(), "host" | "connection" | "content-length" | "transfer-encoding" | "cookie") || k.starts_with("proxy-") { continue; }
        if let (Ok(k), Ok(v)) = (HeaderName::from_bytes(k.as_bytes()), HeaderValue::from_str(&v.replace(['\r', '\n'], " "))) { m.insert(k, v); }
    }
    m
}

fn hata(e: reqwest::Error) -> String {
    if e.is_timeout() { return "Zaman aşımı".into(); }
    let mut s: &dyn std::error::Error = &e;
    while let Some(i) = s.source() { s = i; }
    s.to_string()
}

async fn git(r: Istek) -> Result<Yanit, String> {
    let mut u = Url::parse(&r.url).map_err(|_| "Adres geçersiz".to_string())?;
    let mut yontem = Method::from_bytes(r.method.as_deref().unwrap_or("GET").as_bytes()).map_err(|_| "Yöntem geçersiz".to_string())?;
    let (mut h, mut govde) = (basliklar(&r.headers.unwrap_or_default()), r.body.unwrap_or_default());
    if govde.len() > MAX { return Err("İstek çok büyük (2 MB üstü)".into()); }
    for kalan in (0..=4).rev() {
        if !matches!(u.scheme(), "http" | "https") { return Err("Yalnızca http ve https desteklenir".into()); }
        // sayısal adresler ad çözücüye uğramaz, burada denetlenir
        let ip = match u.host() { Some(url::Host::Ipv4(a)) => Some(IpAddr::V4(a)), Some(url::Host::Ipv6(a)) => Some(IpAddr::V6(a)), Some(_) => None, None => return Err("Adres geçersiz".into()) };
        if ip.is_some_and(yasak_ip) { return Err(YEREL.into()); }
        let mut q = istemci().request(yontem.clone(), u.clone()).headers(h.clone());
        if !govde.is_empty() { q = q.body(govde.clone()); }
        let mut y = q.send().await.map_err(hata)?;
        let kod = y.status().as_u16();
        if let (true, Some(yer)) = (kalan > 0 && (300..400).contains(&kod), y.headers().get("location").and_then(|v| v.to_str().ok())) {
            let yeni = u.join(yer).map_err(|_| "Yönlendirme adresi geçersiz".to_string())?;
            if yeni.origin() != u.origin() { h = HeaderMap::new(); }
            if kod != 307 && kod != 308 { yontem = Method::GET; govde.clear(); }
            u = yeni; continue;
        }
        let mut b = Vec::new();
        while let Some(p) = y.chunk().await.map_err(hata)? { if b.len() + p.len() > MAX { return Err("Yanıt çok büyük (2 MB üstü)".into()); } b.extend_from_slice(&p); }
        return Ok(Yanit { status: kod as i32, body: String::from_utf8_lossy(&b).into_owned(), err: None });
    }
    unreachable!()
}

pub async fn iste(r: Istek) -> Yanit { git(r).await.unwrap_or_else(|e| Yanit { status: -1, body: String::new(), err: Some(e) }) }

#[cfg(test)]
mod deneme {
    use super::*;
    fn y(url: &str) -> Yanit { tauri::async_runtime::block_on(iste(Istek { url: url.into(), method: None, headers: None, body: None })) }
    #[test]
    fn adres_listesi() {
        for a in ["0.0.0.0", "10.1.2.3", "100.64.0.1", "100.127.255.255", "127.0.0.1", "169.254.169.254", "172.16.0.1", "172.31.255.255", "192.168.1.1", "198.19.0.1", "224.0.0.1", "255.255.255.255", "::1", "::", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "2002:7f00:1::", "2001::1", "64:ff9b::7f00:1"] { assert!(yasak_ip(a.parse().unwrap()), "{a}"); }
        for a in ["1.1.1.1", "8.8.8.8", "100.63.255.255", "100.128.0.1", "172.15.0.1", "172.32.0.1", "192.167.1.1", "2606:4700::1111", "2001:4860:4860::8888"] { assert!(!yasak_ip(a.parse().unwrap()), "{a}"); }
    }
    #[test]
    fn yerel_adreslere_gitmez() {
        for u in ["http://127.0.0.1:1/", "http://localhost/", "http://2130706433/", "http://0x7f.1/", "http://[::1]/", "http://[::ffff:192.168.1.1]/", "http://192.168.1.1/"] { let r = y(u); assert_eq!(r.status, -1, "{u}"); assert_eq!(r.err.as_deref(), Some(YEREL), "{u}"); }
        assert!(y("file:///C:/Windows/win.ini").err.unwrap().contains("http"));
    }
    #[test]
    fn baslik_suzgeci() {
        let h = basliklar(&[("Host", "a"), ("Cookie", "b"), ("Proxy-X", "c"), ("X-Api", "d\r\ne: f"), ("k ö", "g")].map(|(a, b)| (a.to_string(), b.to_string())).into());
        assert_eq!(h.len(), 1); assert_eq!(h["x-api"], "d  e: f");
    }
}
