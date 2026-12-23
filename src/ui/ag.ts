import { masaustu } from './masaustu'
import type { AgIstek, AgYanit } from '../core/sim/world'
let kopru: boolean | null = null
/** Yerel köprü (masaüstü uygulaması ya da DevreLab.bat) varsa onu, yoksa doğrudan tarayıcıyı kullanır */
export async function kopruVar(): Promise<boolean> { if (masaustu) return true; if (kopru !== null) return kopru; if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return kopru = false; try { const r = await fetch('/__ag', { headers: { 'x-devrelab': '1' } }); return kopru = r.ok && (await r.json()).ok === true } catch { return kopru = false } }
export async function agIste(r: AgIstek): Promise<AgYanit> {
  if (masaustu) return masaustu.ag(r)
  if (await kopruVar()) { const y = await fetch('/__ag', { method: 'POST', headers: { 'x-devrelab': '1', 'content-type': 'application/json' }, body: JSON.stringify(r) }); return await y.json() }
  const u = new URL(r.url); if (/^(localhost|.*\.local|\[.*\]|[\d.]+)$/i.test(u.hostname)) return { status: -1, body: '', err: 'Yerel ağ adreslerine izin verilmiyor.' }
  try { const y = await fetch(r.url, { method: r.method, headers: r.headers, body: r.method === 'GET' ? undefined : r.body, credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) }); return { status: y.status, body: (await y.text()).slice(0, 2e6) } } catch { return { status: -1, body: '', err: `${u.hostname} tarayıcıdan erişime izin vermiyor ya da ulaşılamıyor. DevreLab'ı bilgisayarında masaüstü uygulamasıyla açarsan bu engel kalkar.` } }
}
/** Kartın sayfasını yalıtılmış çerçeve için hazırlar: bağlantı, form ve fetch istekleri karta yönlendirilir */
export function sayfaHazirla(html: string, yol: string): string {
  const kopruJs = `(()=>{let n=0;const B={},yol=${JSON.stringify(yol).replace(/</g, '\\u003c')};const c=u=>{try{const x=new URL(String(u),'http://kart'+yol);return x.host==='kart'||x.host==='192.168.1.42'||x.host==='192.168.4.1'?x.pathname+x.search:null}catch{return null}};const git=(u,m,b)=>{const p=c(u);if(p!==null)parent.postMessage({kart:1,tip:'git',path:p,method:m||'GET',body:b||''},'*')};
window.__loc={set href(u){git(u)},get href(){return 'http://192.168.1.42'+yol},reload(){git(yol)},assign:git,replace:git,pathname:yol.split('?')[0],host:'192.168.1.42',hostname:'192.168.1.42',search:''};
const iste=(u,m,b)=>new Promise((o,r)=>{const p=c(u);if(p===null)return r(new TypeError('dış adres'));const i=++n;B[i]=o;parent.postMessage({kart:1,tip:'fetch',id:i,path:p,method:m||'GET',body:b||''},'*')});
addEventListener('message',e=>{if(e.source!==parent||!e.data||!B[e.data.id])return;B[e.data.id](e.data);delete B[e.data.id]});
window.fetch=async(u,o={})=>{const r=await iste(u&&u.url||u,o.method,o.body&&String(o.body));return new Response(r.body,{status:Math.max(200,r.status),headers:{'content-type':r.tur}})};
window.XMLHttpRequest=class{constructor(){this.readyState=0;this.status=0;this.responseText=''}open(m,u){this.m=m;this.u=u}setRequestHeader(){}addEventListener(k,f){this['on'+k]=f}send(b){iste(this.u,this.m,b).then(r=>{this.readyState=4;this.status=r.status;this.responseText=this.response=r.body;this.onreadystatechange&&this.onreadystatechange();this.onload&&this.onload()})}};
addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&!a.getAttribute('href').startsWith('#')&&!/^javascript:/i.test(a.getAttribute('href'))){e.preventDefault();git(a.getAttribute('href'))}});
addEventListener('submit',e=>{e.preventDefault();const f=e.target,q=new URLSearchParams(new FormData(f,e.submitter)).toString(),a=f.getAttribute('action')||yol.split('?')[0];(f.method||'get').toLowerCase()==='post'?git(a,'POST',q):git(a.split('?')[0]+'?'+q)})})()`
  const m = html.match(/<meta[^>]+http-equiv=["']?refresh["']?[^>]*>/i), yenile = m?.[0].match(/content=["']?\s*(\d+)/i)?.[1]
  const govde = html.replace(/<meta[^>]+http-equiv=["']?refresh["']?[^>]*>/gi, '').replace(/\b(?:(?:window|document|top|self)\.)?location(?:\.href)?\s*=(?!=)/g, '__loc.href=').replace(/\b(?:(?:window|document)\.)?location\.(reload|assign|replace|href|pathname|hostname|host|search)\b/g, '__loc.$1')
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'"><script>${kopruJs}${yenile ? `;setTimeout(()=>__loc.reload(),${Math.max(1, +yenile) * 1000})` : ''}</script>${govde}`
}
