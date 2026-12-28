import * as T from 'three'
/** Sistem görünümünün gövdeleri okuyup denetimi bitirdiği an; resim çeken bölüm bunu bekler */
let h = false
export const sistemHazir = () => h
export const hazirYaz = (v: boolean) => { h = v }
/** Açık 3B görünümün çizicisi; resim çeken bölüm boyut ve bakış açısını buradan ayarlar */
export interface Cekici { r: T.WebGLRenderer; sc: T.Scene; cam: T.PerspectiveCamera; hedef: T.Vector3; kok: T.Object3D; /** z yukarı mı (sistem) yoksa y mi (3B) */ z: boolean }
let c: Cekici | null = null
export const cekiciYaz = (v: Cekici | null) => { c = v }
const YON: Record<string, [number, number]> = { on: [0, 0], front: [0, 0], sag: [90, 0], right: [90, 0], arka: [180, 0], back: [180, 0], sol: [-90, 0], left: [-90, 0], ust: [0, 89.9], top: [0, 89.9], alt: [0, -89.9], bottom: [0, -89.9] }
/** Görünümü istenen boy ve açıda, cisimlerin tamamı sığacak biçimde çizer */
export function cek(w: number, h: number, aci?: string): Promise<Blob | null> {
  if (!c) return Promise.resolve(null); const { r, sc, cam, kok, z } = c, B = new T.Box3(); kok.updateMatrixWorld(true); kok.traverse(o => { if ((o as T.Mesh).isMesh && o.visible) B.expandByObject(o) }); const m = B.getCenter(new T.Vector3()), R = Math.max(1, B.getSize(new T.Vector3()).length() / 2), d = cam.position.clone().sub(c.hedef).normalize()
  if (aci) { const [a, e] = (YON[aci] ?? aci.split(',').map(Number)).map(v => v * Math.PI / 180); if (z) d.set(Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)); else d.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)) }
  const f = cam.fov * Math.PI / 360, u = Math.min(f, Math.atan(Math.tan(f) * w / h)); cam.clearViewOffset(); cam.aspect = w / h; cam.position.copy(m).addScaledVector(d, R / Math.sin(u) * 0.92); cam.near = R / 100; cam.far = R * 40; cam.lookAt(m); cam.updateProjectionMatrix(); r.setPixelRatio(1); r.setSize(w, h, false); r.render(sc, cam); return new Promise(ok => r.domElement.toBlob(ok))
}
/** 3B noktanın ekrandaki yeri; tarayıcı testleri fareyi buraya götürür */
export function izdusum(x: number, y: number, z: number): [number, number] | null { if (!c) return null; c.cam.updateMatrixWorld(); const v = new T.Vector3(x, y, z).project(c.cam), b = c.r.domElement.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height] }
