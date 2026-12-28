import type { Tri } from './ag3'
/** 3MF: birimi ve parça adları belli olan baskı dosyası. Dönen dosyalar zip'lenir. */
const xml = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
export function ucmf(P: { ad: string; tri: Tri }[]): Record<string, string> {
  const nesne = P.map(({ ad, tri }, no) => { const N = new Map<string, number>(), V: string[] = [], U: string[] = [], id = (i: number) => { const k = `${+tri[i].toFixed(5)} ${+tri[i + 1].toFixed(5)} ${+tri[i + 2].toFixed(5)}`; let v = N.get(k); if (v === undefined) { v = N.size; N.set(k, v); const [x, y, z] = k.split(' '); V.push(`<vertex x="${x}" y="${y}" z="${z}"/>`) } return v }; for (let i = 0; i < tri.length; i += 9) { const a = id(i), b = id(i + 3), c = id(i + 6); if (a !== b && b !== c && a !== c) U.push(`<triangle v1="${a}" v2="${b}" v3="${c}"/>`) } return `<object id="${no + 1}" type="model" name="${xml(ad)}"><mesh><vertices>${V.join('')}</vertices><triangles>${U.join('')}</triangles></mesh></object>` })
  return {
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
    '3D/3dmodel.model': `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="tr" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Application">DevreLab</metadata><resources>${nesne.join('')}</resources><build>${P.map((_, i) => `<item objectid="${i + 1}"/>`).join('')}</build></model>`
  }
}
