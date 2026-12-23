import { useEffect, useRef, useState } from 'react'
import { SAGLAYICILAR, type SagId } from '../core/yzapi'
import { masaustu } from './masaustu'
import { setS, start, undo, useS } from './store'
import { baglan, baglantiSil, dur, duzeltSec, modelSec, sagSec, useYz, yap } from './yz'
const SITE: Partial<Record<SagId, string>> = { gemini: 'aistudio.google.com/apikey', claude: 'platform.claude.com/settings/keys', openai: 'platform.openai.com/api-keys', openrouter: 'openrouter.ai/keys' }
function Sure({ bas }: { bas: number }) { const [, f] = useState(0); useEffect(() => { const t = setInterval(() => f(x => x + 1), 1000); return () => clearInterval(t) }, []); return <span>{Math.round((Date.now() - bas) / 1000)} sn</span> }
function Baglanti() {
  const y = useYz(), [k, setK] = useState(''), [a, setA] = useState('http://localhost:11434/v1'), ozel = y.sag === 'ozel', site = SITE[y.sag]
  return <form className="yzf" onSubmit={e => { e.preventDefault(); void baglan(k, ozel ? a : '').then(() => setK('')) }}>
    {ozel ? <label>Sunucu adresi<input value={a} onChange={e => setA(e.target.value)} spellCheck={false} translate="no" /><small>OpenAI uyumlu herhangi bir sunucu olur. Rehber uzundur; modelin bağlamını en az 32.000 token yap.</small></label> : null}
    <label>{ozel ? 'Anahtar (gerekmiyorsa boş bırak)' : 'API anahtarı'}<input type="password" value={k} onChange={e => setK(e.target.value)} autoComplete="off" spellCheck={false} /></label>
    {site && <p>Anahtarın yoksa sağlayıcının sitesinden al: {masaustu ? <button type="button" className="bag" translate="no" onClick={() => void masaustu!.yz.site(y.sag)}>{site}</button> : <a href={'https://' + site} target="_blank" rel="noreferrer" translate="no">{site}</a>}</p>}
    <p>{masaustu ? 'Anahtar bu bilgisayarda, Windows Kimlik Bilgileri Yöneticisi\'nde saklanır; proje dosyasına yazılmaz.' : 'Anahtar yalnızca bu sekme açıkken tutulur; proje dosyasına yazılmaz.'}{ozel ? '' : ' Kullanım ücreti ve kotası sağlayıcıdaki hesabına aittir.'}</p>
    <button className="btn pri" disabled={!!y.is || (ozel ? !a.trim() : !k.trim())}>{y.is === 'baglan' ? 'Bağlanıyor…' : 'Bağlan'}</button></form>
}
export default function YzPanel() {
  const y = useYz(), dolu = useS(s => s.cc.comps.length > 0), [m, setM] = useState(''), [degis, setDegis] = useState(dolu), d = useRef<HTMLDialogElement>(null), bagli = y.sag in y.bagli, mesgul = y.is === 'yaz' || y.is === 'dene'
  useEffect(() => { d.current?.showModal() }, []); const kapat = () => useYz.setState({ acik: false })
  const gonder = () => { void yap(m, degis && dolu) }
  return <dialog ref={d} className="acilis yzp" onClose={kapat} onClick={e => e.target === d.current && kapat()}><div><header><h1>Yapay zekâ ile yap</h1><button className="x" onClick={kapat} aria-label="Kapat">×</button></header>
    <div className="yzs"><label>Sağlayıcı<select value={y.sag} disabled={mesgul} onChange={e => sagSec(e.target.value as SagId)}>{SAGLAYICILAR.map(s => <option key={s.id} value={s.id}>{s.ad}</option>)}</select></label>
      {bagli && <><label>Model<select value={y.model[y.sag] ?? ''} disabled={mesgul || !y.modeller.length} onChange={e => modelSec(e.target.value)} translate="no"><option value="" disabled>{y.is === 'baglan' ? '…' : '–'}</option>{y.modeller.map(x => <option key={x}>{x}</option>)}</select></label><button className="btn" disabled={mesgul} onClick={baglantiSil}>Anahtarı sil</button></>}</div>
    {!y.hazir ? null : !bagli ? <Baglanti key={y.sag} /> : <>
      <textarea value={m} autoFocus rows={5} disabled={mesgul} aria-label="İsteğin" placeholder={degis && dolu ? 'Neyi değiştireyim? Örnek: Buzzer ekle, butona basınca iki kez ötsün.' : 'Nasıl bir devre istiyorsun? Örnek: ESP32 ile sıcaklık 28 dereceyi geçince fanı açan, OLED ekranda gösteren devre.'} onChange={e => setM(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); gonder() } }} />
      <div className="yzo">{dolu && <><label><input type="radio" checked={degis} disabled={mesgul} onChange={() => setDegis(true)} />Açık devreyi değiştir</label><label><input type="radio" checked={!degis} disabled={mesgul} onChange={() => setDegis(false)} />Yeni devre yap</label></>}<label title="Devre denenir; hata çıkarsa en çok iki kez daha istek gönderilir"><input type="checkbox" checked={y.duzelt} disabled={mesgul} onChange={e => duzeltSec(e.target.checked)} />Hataları kendisi düzeltsin</label></div>
      <div className="row">{mesgul ? <button className="btn stop" onClick={dur}>Durdur</button> : <button className="btn pri" disabled={!m.trim() || !y.model[y.sag] || !!y.is} title="Ctrl+Enter" onClick={gonder}>{degis && dolu ? 'Devreyi değiştir' : 'Devreyi yap'}</button>}
        {mesgul && <p role="status" className="yzd">{y.is === 'dene' ? 'Devre deneniyor…' : <>{y.tur ? `Hatalar düzeltiliyor (${y.tur}/2)` : y.satirlar ? 'Yazıyor' : 'Düşünüyor'}{y.satirlar ? <>{' · '}{`${y.satirlar} satır`}</> : null}{' · '}<Sure bas={y.bas} /></>}</p>}{!mesgul && !y.sonuc && !y.hata && <small>{degis && dolu ? 'İsteğin ve açık proje sağlayıcıya gönderilir.' : 'İsteğin sağlayıcıya gönderilir.'}</small>}</div></>}
    {y.hata && <div className="ydurum no" role="alert"><b>{y.hata.msg}</b>{y.hata.ayrinti && <p translate="no">{y.hata.ayrinti}</p>}</div>}
    {y.sonuc && !mesgul && <div className={'ydurum ' + (y.sonuc.sorun.length ? 'no' : 'ok')} role="status"><b>{y.sonuc.sorun.length ? `Devre açıldı ama ${y.sonuc.sorun.length} sorun kaldı.` : y.sonuc.denendi ? 'Devre hazır, senaryosu da geçti.' : 'Devre hazır.'}</b><p><span>{`${y.sonuc.parca} parça`}</span>{y.sonuc.duzeltme ? <>{' · '}<span>{`${y.sonuc.duzeltme} kez düzeltildi`}</span></> : null}</p>{y.sonuc.sorun.length > 0 && <p translate="no">{y.sonuc.sorun.slice(0, 5).join('\n')}</p>}
      <div className="row"><button className="btn pri" onClick={() => { kapat(); setS({ tab: 'devre' }); if (!y.sonuc!.sorun.length) start() }}>{y.sonuc.sorun.length ? 'Devreyi göster' : 'Göster ve çalıştır'}</button><button className="btn" onClick={() => { for (let i = 0; i < y.sonuc!.adim; i++) undo(); useYz.setState({ sonuc: null }) }}>Geri al</button></div></div>}
  </div></dialog>
}
