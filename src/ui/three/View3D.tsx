import { cekiciYaz } from './durum'
import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { getS, kabloCek, kabloTak, move, setInput, setS, toast, useS, viewOf } from '../store'
import { useTahta } from '../tahtaHazir'
import { boyutlu, gercekPin } from '../../core/pcb/kilif'
import { box, pinPos, rotPt, type Pt } from '../../core/geom'
import { netColor, parcaKaydir, tasinanYol, yakinParca, type Route } from '../../core/router'
import type { Comp } from '../../core/types'
import { indir } from '../dosya'
import { usePcb } from '../usePcb'
import { ozelCizim } from '../draw'
import { build3D, dispose, mat, type P3 } from './parts3d'
import { kartEk, kartLevha, KART_UST, oda } from './gercek'
/** Sürüklenen şey: parça(lar), kablonun bir parçası ya da kablonun ucu */
type Surukle = { ne: 'parca'; ids: Set<string>; dx: number; dy: number; kotu: boolean } | { ne: 'kablo'; i: number; j: number; d: number } | { ne: 'uc'; i: number; yan: 'a' | 'b'; hedef: { c: string; p: string } | null }
const VURGU = '#ff9a3d'
/** Kablo ucunun yüksekliği */
const ucY = (cc: { defs: Map<string, any> }, c: string) => { const d = cc.defs.get(c)!; return d.id === 'breadboard' ? 3.35 : d.board && /uno|mega|^raspberry-pi-/.test(d.id) ? 4.9 : d.board || d.kat === 'Sensörler' ? 1.6 : 1 }
/** Taşınan parçaların yeni yerinde başka bir parça var mı. Breadboard üstüne konabilir */
function carpar(ids: Set<string>, dx: number, dy: number): boolean {
  const { cc } = getS(), K = cc.comps.map(c => ({ c, d: cc.defs.get(c.id)!, b: box(c, cc.defs.get(c.id)!), bb: c.type === 'breadboard' })), ic = (a: any, b: any) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0, kay = (k: typeof K[0]) => ids.has(k.c.id) ? { x0: k.b.x0 + dx, x1: k.b.x1 + dx, y0: k.b.y0 + dy, y1: k.b.y1 + dy } : k.b, ustunde = (k: typeof K[0]) => K.some(q => q.bb && ic(kay(k), kay(q)))
  return K.some(k => ids.has(k.c.id) && K.some(q => !ids.has(q.c.id) && ic(kay(k), q.b) && (k.bb && q.bb || !k.bb && !q.bb && !(ustunde(k) && ustunde(q)) || k.bb && !q.bb && !ic(k.b, q.b))))
}
export default function View3D() {
  const el = useRef<HTMLDivElement>(null), cc0 = useS(s => s.cc), nl0 = useS(s => s.nl), routes0 = useS(s => s.routes), tema = useS(s => s.tema), run = useS(s => s.running), sel = useS(s => s.sel), selWire = useS(s => s.selWire), fitK = useS(s => s.fit), [mod, setMod] = useState<'devre' | 'tahta' | 'pcb'>('devre'), pcbM = mod === 'pcb', pcb = usePcb().b, R = useRef<any>(null), [err, setErr] = useState(''), [tasi0, setTasi] = useState(false), [pin, setPin] = useState<{ x: number; y: number; t: string } | null>(null)
  const K = useTahta(mod === 'tahta'), tahtaVar = mod === 'tahta' && !!K && !K.hata, { cc, nl, routes } = tahtaVar ? K! : { cc: cc0, nl: nl0, routes: routes0 }, tasi = tasi0 && mod === 'devre' && !run
  useEffect(() => {
    const e = el.current!; let r: T.WebGLRenderer; try { r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }) } catch { setErr('Bu bilgisayarda 3B görünüm (WebGL) açılamadı.'); return }
    r.setPixelRatio(Math.min(2, devicePixelRatio)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1; e.appendChild(r.domElement)
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 0.5, 2000), oc = new OrbitControls(cam, r.domElement); oc.enableDamping = true; oc.maxPolarAngle = Math.PI * 0.94; const pm = new T.PMREMGenerator(r); sc.environment = pm.fromScene(oda()).texture; sc.environmentIntensity = 0.55
    const sun = new T.DirectionalLight('#fff4e3', 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sc.add(sun, sun.target); const root = new T.Group(); sc.add(root); const fl = new T.Mesh(new T.PlaneGeometry(4000, 4000), new T.ShadowMaterial({ opacity: 0.28 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; sc.add(fl)
    let need = true, id = 0; const st: any = { r, sc, cam, oc, root, sun, fl, tasi: false, parts: new Map<string, P3>(), eski: new Map<string, P3>(), kablolar: [] as T.Mesh[], ek: new T.Group(), bak: '', derle: 0, derNo: 0, draw: () => { need = true } }; R.current = st; sc.add(st.ek); cekiciYaz({ r, sc, cam, hedef: oc.target, kok: root, z: false }); oc.addEventListener('change', st.draw)
    const size = () => { const w = e.clientWidth, h = e.clientHeight; if (!w || !h) return; r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); need = true }; const ob = new ResizeObserver(size); ob.observe(e); size()
    // ışık sayısı sabittir: her LED kendi ışığını eklese gölgelendirici her parçada yeniden derlenir ve sahne donar
    const isiklar = Array.from({ length: 4 }, () => { const l = new T.PointLight('#fff', 0, 22, 1.6); sc.add(l); return l }), yak = new T.Vector3()
    const aydinlat = () => { const L = [...st.parts.values() as Iterable<P3>].filter(p => p.isik && p.isik.guc > 0.05).sort((a, b) => b.isik!.guc - a.isik!.guc); isiklar.forEach((l, i) => { const p = L[i]; l.intensity = p?.isik!.guc ?? 0; if (p) { p.g.updateWorldMatrix(true, false); l.position.copy(yak.set(p.isik!.x, p.isik!.y, p.isik!.z).applyMatrix4(p.g.matrixWorld)); l.color.set(p.isik!.renk) } }) }
    const loop = () => { id = requestAnimationFrame(loop); oc.update(); const s = getS(); if ((s.running || need) && !st.derle) { for (const [k, p] of st.parts) if (p.upd) { const d = s.cc.defs.get(k), i = s.inputs[k]; p.upd(viewOf(k), (q: string) => i?.[q] ?? d?.inputs?.find((x: { k: string }) => x.k === q)?.def) } aydinlat(); r.render(sc, cam); need = false } }; loop()
    const ray = new T.Raycaster(); let dn = { x: 0, y: 0 }, hold = '', sur: Surukle | null = null, bas = new T.Vector3(), son = 0; const isin = (m: PointerEvent) => { const b = r.domElement.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((m.clientX - b.left) / b.width * 2 - 1, 1 - (m.clientY - b.top) / b.height * 2), cam) }
    const bul = (m: PointerEvent): { id?: string; w?: number; uc?: 'a' | 'b'; p: T.Vector3 } | null => { isin(m); const u = st.ek.children.filter((o: any) => o.userData.uc), h0 = u.length ? ray.intersectObjects(u, false)[0] : null; if (h0) return { uc: h0.object.userData.uc, p: h0.point }; for (const h of ray.intersectObjects(root.children, true)) { let o: any = h.object; if (o.type === 'Sprite') continue; while (o && o.userData.id === undefined && o.userData.w === undefined) o = o.parent; if (o) return { id: o.userData.id, w: o.userData.w, p: h.point } } return null }, pick = (m: PointerEvent) => bul(m)?.id ?? ''
    /** İmlecin y yüksekliğindeki yatay düzlemde gösterdiği yer */
    const duzlem = (m: PointerEvent, y: number) => { isin(m); const p = new T.Vector3(); return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y), p) && p.distanceTo(cam.position) < 1500 ? p : null }
    const pd = (m: PointerEvent) => { dn = { x: m.clientX, y: m.clientY }; const s = getS(); if (st.tasi && m.button === 0) { const h = bul(m); if (!h) return; bas = h.p
        if (h.uc) { const i = s.routes.findIndex(q => q.wire === s.selWire); if (i < 0) return; sur = { ne: 'uc', i, yan: h.uc, hedef: null } } else if (h.w !== undefined) { const q = s.routes[h.w]; setS({ selWire: q.wire, sel: new Set() }); sur = { ne: 'kablo', i: h.w, j: yakinParca(q.pts, h.p.x * 10, h.p.z * 10), d: 0 } }
        else if (h.id) { const ids = new Set(s.sel.has(h.id) ? s.sel : [h.id]); if (!s.sel.has(h.id)) setS({ sel: new Set([h.id]), selWire: null }); for (const c of s.cc.comps) if (c.plug && ids.has(c.plug.c)) ids.add(c.id); sur = { ne: 'parca', ids, dx: 0, dy: 0, kotu: false } } if (sur) { oc.enabled = false; r.domElement.style.cursor = 'grabbing' } return }
      if (!s.running) return; const k = pick(m), d = k && s.cc.defs.get(k), b = d && d.inputs?.find(i => i.tip === 'dugme' || i.tip === 'anahtar'); if (b) { if (b.tip === 'anahtar') setInput(k, b.k, s.inputs[k]?.[b.k] ? 0 : 1); else { setInput(k, b.k, 1); hold = k + '|' + b.k; oc.enabled = false } } }
    const pm2 = (m: PointerEvent) => { if (!sur) { if (st.tasi && !m.buttons && m.target === r.domElement && performance.now() - son > 45) { son = performance.now(); r.domElement.style.cursor = bul(m) ? 'grab' : '' } return } const s = getS(), S = sur, p = duzlem(m, bas.y); if (!p) return; const yuv = (v: number) => Math.round(v) * 10
      if (S.ne === 'parca') { const dx = yuv(p.x - bas.x), dy = yuv(p.z - bas.z); if (dx === S.dx && dy === S.dy) return; S.dx = dx; S.dy = dy; S.kotu = carpar(S.ids, dx, dy); for (const id of S.ids) { const g = st.parts.get(id)?.g; if (g) g.position.set(g.userData.x + dx / 10, g.userData.y, g.userData.z + dy / 10) } s.routes.forEach((q, i) => { if (S.ids.has(q.wire.a.c) || S.ids.has(q.wire.b.c)) st.kabloCiz(i, tasinanYol(q, S.ids, dx, dy)) }); st.isaret(S.kotu ? '#ff4b3e' : VURGU) }
      else if (S.ne === 'kablo') { const q = s.routes[S.i], y = q.pts[S.j][1] === q.pts[S.j + 1][1], d = y ? yuv(p.z - bas.z) : yuv(p.x - bas.x); if (d === S.d) return; S.d = d; st.kabloCiz(S.i, parcaKaydir(q.pts, S.j, d), true) }
      else { let b: { c: string; p: string } | null = null, bm = 9, yer: Pt = [p.x * 10, p.z * 10]; const w = s.routes[S.i].wire, o = w[S.yan === 'a' ? 'b' : 'a']; for (const c of s.cc.comps) { const d = s.cc.defs.get(c.id)!, q = duzlem(m, ucY(s.cc, c.id)); if (q) for (const n of d.pins) { const [x, y] = pinPos(c, d, n), u = Math.hypot(x - q.x * 10, y - q.z * 10); if (u < bm && !(c.id === o.c && n.n === o.p)) { bm = u; b = { c: c.id, p: n.n }; yer = [x, y] } } } S.hedef = b; const e = s.routes[S.i], P = e.pts.map(q => [...q] as Pt); if (S.yan === 'a') P[0] = yer; else P[P.length - 1] = yer; st.kabloCiz(S.i, P, true); const B = r.domElement.getBoundingClientRect(); setPin({ x: m.clientX - B.left, y: m.clientY - B.top, t: b ? `${(b as any).c}.${(b as any).p}` : '' }) }
      need = true }
    const pu = (m: PointerEvent) => { if (hold) { const [k, b] = hold.split('|'); setInput(k, b, 0); hold = ''; oc.enabled = true }
      if (sur) { const S = sur, s = getS(); sur = null; oc.enabled = true; r.domElement.style.cursor = ''; setPin(null)
        if (S.ne === 'parca') { if (S.kotu) { toast('Burada başka bir parça var', true); st.kur() } else if (S.dx || S.dy) move(new Map(s.cc.comps.filter(c => S.ids.has(c.id) && !(c.plug && S.ids.has(c.plug.c))).map(c => [c.id, { x: c.x + S.dx, y: c.y + S.dy }]))) }
        else if (S.ne === 'kablo') { if (S.d) kabloCek(S.i, parcaKaydir(s.routes[S.i].pts, S.j, S.d)) } else { const h = S.hedef, e = s.routes[S.i]; if (h && !(e.wire[S.yan].c === h.c && (S.yan === 'a' ? e.a : e.b) === h.p)) kabloTak(S.i, S.yan, h.c, h.p); st.kur() } return }
      if (Math.hypot(m.clientX - dn.x, m.clientY - dn.y) < 4 && m.target === r.domElement) { const h = bul(m); setS({ sel: new Set(h?.id && getS().cc.comps.some(c => c.id === h.id) ? [h.id] : []), selWire: st.elle && h?.w !== undefined ? getS().routes[h.w]?.wire ?? null : null }) } }
    const ptc = () => { if (sur) { sur = null; oc.enabled = true; setPin(null); st.kur() } }; window.addEventListener('pointermove', pm2); window.addEventListener('pointercancel', ptc)
    r.domElement.addEventListener('pointerdown', pd); window.addEventListener('pointerup', pu)
    return () => { cekiciYaz(null); cancelAnimationFrame(id); ob.disconnect(); window.removeEventListener('pointerup', pu); window.removeEventListener('pointermove', pm2); window.removeEventListener('pointercancel', ptc); dispose(root); dispose(st.ek); for (const p of st.eski.values()) dispose(p.g); oc.dispose(); pm.dispose(); r.dispose(); r.domElement.remove(); R.current = null }
  }, [])
  useEffect(() => { const s = R.current; if (!s) return; s.sc.background = new T.Color(tema === 'koyu' ? '#22262b' : '#e9e6df'); s.draw() }, [tema])
  useEffect(() => useS.subscribe((a, b) => { if (a.inputs !== b.inputs || a.running !== b.running) R.current?.draw() }), [])
  useEffect(() => { const s = R.current; if (s) { s.tasi = tasi; if (!tasi) s.r.domElement.style.cursor = '' } }, [tasi])
  useEffect(() => {
    const s = R.current; if (!s) return; const kur = () => { s.elle = mod === 'devre'
    // değişmeyen parçaların modeli yeniden kurulmaz: taşıyınca ekran titremez
    const eski: Map<string, P3> = s.eski, kalan = new Set<string>(); for (const c of [...s.root.children]) { s.root.remove(c); if (!c.userData.sakla) dispose(c) } s.parts.clear(); s.kablolar = []; let X0 = 0, Z0 = 0, X1 = 10, Z1 = 10
    const put = (id: string, x: number, z: number, y: number, rot: number) => { const c = cc.comps.find(c => c.id === id)!, d = pcbM ? gercekPin(cc.defs.get(id)!, c.props) : cc.defs.get(id)!, anah = [id, d.id, mod, JSON.stringify(c.props), d.pins.map(p => p.x + ',' + p.y).join(), d.ad, d.w, d.h, d.renk].join('|'), bo = pcbM && !ozelCizim(d) ? boyutlu(d, c.props) : null, p = eski.get(anah) ?? (() => { const as = tahtaVar ? K!.asil.get(id) : undefined, oz = as && ozelCizim(as.d), q = build3D(oz ? as.d : bo?.d ?? d, c.props, s.draw), dx = oz ? -as.kx : bo?.kx ?? 0, dy = oz ? -as.ky : bo?.ky ?? 0; if (!dx && !dy) return q; const g = new T.Group(); q.g.position.set(dx / 10, 0, dy / 10); g.add(q.g); return { g, upd: q.upd, isik: q.isik } })(); eski.set(anah, p); kalan.add(anah); p.g.position.set(x, y, z); p.g.rotation.y = -rot * Math.PI / 180; Object.assign(p.g.userData, { id, x, y, z, sakla: true }); s.root.add(p.g); s.parts.set(id, p) }
    if (pcbM) {
      const k = 1 / 2.54, top = KART_UST; X1 = pcb.w * k; Z1 = pcb.h * k; s.root.add(kartLevha(pcb))
      for (const f of pcb.feet) { const e = kartEk(f, cc); if (e) { e.userData.id = f.c; s.root.add(e) } else put(f.c, f.x * k, f.y * k, top + (cc.defs.get(f.c)!.board ? 0.9 : 0), f.rot) }
    } else {
      X0 = Z0 = 1e9; X1 = Z1 = -1e9; for (const c of cc.comps) { const d = cc.defs.get(c.id)!, b = box(c, d), [ox, oy] = rotPt(0, 0, d, c.rot); X0 = Math.min(X0, b.x0 / 10); X1 = Math.max(X1, b.x1 / 10); Z0 = Math.min(Z0, b.y0 / 10); Z1 = Math.max(Z1, b.y1 / 10); const bb = c.type === 'breadboard', on = tahtaVar ? K!.govde.has(c.id) : cc.comps.find(q => q.type === 'breadboard' && q !== c && b.x0 >= q.x - 20 && b.y0 >= q.y - 40 && b.x0 < q.x + 320 && b.y0 < q.y + 210); put(c.id, (c.x + ox) / 10, (c.y + oy) / 10, bb ? 3.3 : on ? 3.3 : 1, c.rot) } if (X0 > X1) { X0 = Z0 = 0; X1 = Z1 = 20 }
      const bbs = cc.comps.filter(c => c.type === 'breadboard').map(c => box(c, cc.defs.get(c.id)!)), hOf = (e: { c: string }) => ucY(cc, e.c)
      s.kabloCiz = (i: number, P: Pt[], sec = false) => {
        const q: Route = routes[i], col = q.wire.color ?? netColor(nl, q.net), lay = 0.35 + (i % 5) * 0.16, v: T.Vector3[] = [], over = (x: number, y: number) => bbs.some(b => x > b.x0 - 6 && x < b.x1 + 6 && y > b.y0 - 6 && y < b.y1 + 6), Y = (x: number, y: number) => over(x, y) ? 3.75 + (i % 5) * 0.14 : lay
        const add = (x: number, y: number, h = Y(x, y)) => { const n = new T.Vector3(x / 10, h, y / 10); if (!v.length || v.at(-1)!.distanceTo(n) > 0.12) v.push(n) }, ends = [[P[0], hOf(q.wire.a)], [P.at(-1)!, hOf(q.wire.b)]] as [number[], number][]
        add(ends[0][0][0], ends[0][0][1], ends[0][1]); if (ends[0][1] > 2) add(ends[0][0][0], ends[0][0][1], ends[0][1] + 0.6)
        for (let j = 1; j < P.length; j++) { const [ax, ay] = P[j - 1], [bx, by] = P[j], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(l / 14)), first = j === 1, last = j === P.length - 1; for (let k = 0; k <= n; k++) { const f = Math.min(1 - Math.min(0.4, 5 / l), Math.max(Math.min(0.4, 5 / l), k / n)); if ((first && k === 0) || (last && k === n)) continue; add(ax + (bx - ax) * f, ay + (by - ay) * f) } }
        if (ends[1][1] > 2) add(ends[1][0][0], ends[1][0][1], ends[1][1] + 0.6); add(ends[1][0][0], ends[1][0][1], ends[1][1])
        const es = s.kablolar[i]; if (es) { s.root.remove(es); es.geometry.dispose() } if (v.length < 2) return; const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(v, false, 'centripetal'), Math.min(500, v.length * 6), sec ? 0.3 : 0.22, 8), sec ? mat(col, 0.45, 0, { emissive: VURGU, emissiveIntensity: 0.35 }) : mat(col, 0.45)); m.castShadow = true; m.userData.w = i; s.kablolar[i] = m; s.root.add(m)
      }
      routes.forEach((q, i) => s.kabloCiz(i, q.pts))
    }
    for (const [k, p] of eski) if (!kalan.has(k)) { dispose(p.g); eski.delete(k) }
    // kamera yalnız belge ya da görünüm değişince ortalanır
    const bak = [mod, tahtaVar, fitK, cc.comps.length ? 1 : 0, pcbM ? pcb.w + 'x' + pcb.h : ''].join(), yeni = s.bak !== bak; s.bak = bak; s.fl.position.y = pcbM ? -1.2 : 0; s.isaret?.(VURGU); if (!yeni) { s.draw(); return }
    const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, S = Math.max(X1 - X0, (Z1 - Z0) * 1.2, 14); s.orta = [cx, cz, S]; s.oc.target.set(cx, 1, cz); s.cam.position.set(cx - S * 0.12, S * 0.95, cz + S * 0.9); s.sun.position.set(cx - S * 0.7, S * 1.3 + 20, cz - S * 0.35); s.sun.target.position.set(cx, 0, cz); const c = s.sun.shadow.camera; c.left = c.bottom = -S; c.right = c.top = S; c.far = S * 5 + 60; c.updateProjectionMatrix(); s.oc.update(); s.draw()
      // gölgelendiriciler arka planda derlenir: ilk açılışta pencere donmaz
      const no = s.derle = ++s.derNo; s.r.compileAsync(s.sc, s.cam).catch(() => {}).finally(() => { if (s.derle === no) { s.derle = 0; s.draw() } }) }; s.kur = kur; kur()
  }, [cc, nl, routes, mod, tahtaVar, pcbM ? pcb : null, fitK])
  // seçili parçanın çerçevesi, seçili kablonun tutma uçları
  useEffect(() => { const s = R.current; if (!s) return; s.isaret = (renk: string) => { for (const c of [...s.ek.children]) { s.ek.remove(c); c.geometry?.dispose() } if (mod === 'pcb') return s.draw(); s.root.updateMatrixWorld(true)
      for (const id of getS().sel) { const g = s.parts.get(id)?.g; if (g) { const b = new T.Box3(); g.traverse((o: any) => { if (o.isMesh) b.expandByObject(o) }); s.ek.add(new T.Box3Helper(b.expandByScalar(0.25), new T.Color(renk))) } }
      const i = mod === 'devre' ? getS().routes.findIndex((r: Route) => r.wire === getS().selWire) : -1; if (i >= 0) { const q = getS().routes[i]; s.kabloCiz(i, q.pts, true); if (s.tasi) for (const [u, p, c] of [['a', q.pts[0], q.wire.a.c], ['b', q.pts.at(-1)!, q.wire.b.c]] as const) { const k = new T.Mesh(new T.SphereGeometry(0.62, 20, 14), mat(VURGU, 0.4)); k.position.set(p[0] / 10, ucY(getS().cc, c) + 0.55, p[1] / 10); k.userData.uc = u; s.ek.add(k) } } s.draw() }
    routes0.forEach((q, i) => { const m = s.kablolar[i]; if (mod === 'devre' && m && m.geometry.parameters?.radius > 0.25 && q.wire !== selWire) s.kabloCiz(i, q.pts) }); s.isaret(VURGU) }, [sel, selWire, tasi, mod, routes0, tahtaVar])
  const ustten = () => { const s = R.current; if (!s?.orta) return; const [x, z, S] = s.orta; s.oc.target.set(x, 1, z); s.cam.position.set(x, S * 1.55, z + 0.01); s.oc.update(); s.draw() }
  const M = (k: typeof mod, t: string) => <button className={mod === k ? 'on' : ''} onClick={() => setMod(k)}>{t}</button>
  return <div className="ws"><div ref={el} className="v3" />{err && <p className="bos">{err}</p>}{mod === 'tahta' && K?.hata && <p className="bos alta">{K.hata}</p>}<div className="bar"><div className="seg">{M('devre', 'Devre')}{M('tahta', 'Breadboard')}{M('pcb', 'PCB')}</div>{mod === 'devre' && <button className={'chip' + (tasi ? ' on' : '')} aria-pressed={tasi} disabled={run} title={run ? 'Taşımak için simülasyonu durdur' : 'Parçaları ve kabloları fareyle taşı'} onClick={() => setTasi(!tasi0)}>Taşı</button>}<button className="btn" onClick={ustten}>Üstten bak</button><button className="btn" onClick={() => { const c = el.current?.querySelector('canvas'); c?.toBlob(b => b && void indir('devre-3b.png', b)) }}>Görüntü al</button></div>{tasi && <span className="ip3">{selWire ? 'Kabloyu çek ya da turuncu ucunu başka pine tak' : sel.size ? 'Sürükle · R döndürür' : 'Parçayı ya da kabloyu tutup sürükle'}</span>}{pin?.t && <div className="tip" style={{ left: pin.x + 16, top: pin.y + 16 }}><b translate="no">{pin.t}</b></div>}</div>
}
