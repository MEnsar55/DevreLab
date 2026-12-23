// Yerel ağ köprüsü: benzetilen kartın HTTP isteklerini bilgisayarın internetinden geçirir (tarayıcının CORS engeli olmadan).
// Yalnızca uygulamanın kendi sayfasından çağrılabilir; ev ağındaki cihazlara ve bu bilgisayara erişemez.
import http from 'node:http'
import https from 'node:https'
import dns from 'node:dns'
import net from 'node:net'
const kapali = new net.BlockList()
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]]) kapali.addSubnet(a, n, 'ipv4')
export const yasakIp = ip => { if (net.isIPv4(ip)) return kapali.check(ip, 'ipv4'); if (!net.isIPv6(ip)) return true; return !/^[23][0-9a-f]{3}:/i.test(ip) || /^2002:|^2001:0{0,4}:/i.test(ip) } // IPv6'da yalnız genel adresler
const lookup = (h, o, cb) => dns.lookup(h, { ...o, all: true }, (e, L) => { if (e) return cb(e); const k = L.filter(x => !yasakIp(x.address)); if (!k.length) return cb(new Error('Yerel ağ adreslerine izin verilmiyor')); return o.all ? cb(null, k) : cb(null, k[0].address, k[0].family) })
const MAX = 2 * 1024 * 1024
export function iste({ method = 'GET', url, headers = {}, body = '' }, kalan = 4) {
  return new Promise((coz, red) => {
    const u = new URL(url); if (!/^https?:$/.test(u.protocol)) return red(new Error('Yalnızca http ve https desteklenir'))
    const host = u.hostname.replace(/^\[|\]$/g, ''); if (net.isIP(host) && yasakIp(host)) return red(new Error('Yerel ağ adreslerine izin verilmiyor'))
    const H = { 'user-agent': 'DevreLab', accept: '*/*' }; for (const [k, v] of Object.entries(headers)) if (/^[\w-]+$/.test(k) && !/^(host|connection|content-length|transfer-encoding|cookie|proxy-.*)$/i.test(k)) H[k.toLowerCase()] = String(v).replace(/[\r\n]/g, ' ')
    if (body) H['content-length'] = Buffer.byteLength(body)
    const q = (u.protocol === 'https:' ? https : http).request(u, { method, headers: H, lookup, timeout: 15000 }, r => {
      const yer = r.headers.location; if (yer && r.statusCode >= 300 && r.statusCode < 400 && kalan > 0) { r.resume(); const y = new URL(yer, u), ayni = y.origin === u.origin; return iste({ method: r.statusCode === 307 || r.statusCode === 308 ? method : 'GET', url: y.href, headers: ayni ? headers : {}, body: r.statusCode === 307 || r.statusCode === 308 ? body : '' }, kalan - 1).then(coz, red) }
      const P = []; let n = 0; r.on('data', d => { n += d.length; if (n > MAX) { q.destroy(new Error('Yanıt çok büyük (2 MB üstü)')) } else P.push(d) }); r.on('end', () => coz({ status: r.statusCode, body: Buffer.concat(P).toString('utf8') })); r.on('error', red)
    })
    q.on('timeout', () => q.destroy(new Error('Zaman aşımı'))); q.on('error', red); if (body) q.write(body); q.end()
  })
}
export function agKoprusu() {
  const kur = s => { s.middlewares.use('/__ag', (rq, rs) => {
    const son = (c, o) => { rs.statusCode = c; rs.setHeader('content-type', 'application/json; charset=utf-8'); rs.end(JSON.stringify(o)) }, host = rq.headers.host ?? ''
    if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) || rq.headers['x-devrelab'] !== '1' || (rq.headers.origin && rq.headers.origin !== 'http://' + host)) return son(403, { err: 'İzin yok' })
    if (rq.method === 'GET') return son(200, { ok: true }); if (rq.method !== 'POST') return son(405, { err: 'Yöntem desteklenmiyor' })
    let b = ''; rq.setEncoding('utf8'); rq.on('data', d => { b += d; if (b.length > MAX) rq.destroy() }); rq.on('end', async () => { try { son(200, await iste(JSON.parse(b))) } catch (e) { son(200, { status: -1, body: '', err: e.message }) } })
  }) }
  return { name: 'devrelab-ag', configureServer: kur, configurePreviewServer: kur }
}
