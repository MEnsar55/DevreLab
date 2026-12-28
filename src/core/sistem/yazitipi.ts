/**
 * Kalem çizgisiyle yazılan yazı tipi: her harf birkaç çizgiden oluşur, kalınlığı sonradan verilir. 3B yazıcıda ince uç kalmaz.
 * Izgara: taban 0, küçük harf 4, büyük harf 6. Nokta "xy" ya da "x,y"; sonundaki ' köşeyi keskin bırakır, z çizgiyi kapatır.
 */
const HAM = `A 4 00 26' 40|.67,2 3.33,2
B 4 0,3.1' 0,0' 40 4,3.1 0,3.1'|0,3.1 06' 3.6,6 3.6,3.1 0,3.1
C 4 45 46 06 00 40 41
D 4 00' 06' 46 40 z
E 3.6 3.6,6 06' 00' 3.6,0|03 33
F 3.6 3.6,6 06' 00|03 33
G 4 45 46 06 00 40 43' 2.3,3
H 4 06 00|46 40|03 43
I 0 00 06
J 3 36 30 00 01.2
K 3.8 06 00|3.8,6 0,2.2|1.3,3.5 3.8,0
L 3.4 06 00' 3.4,0
M 5 00 06' 2.5,2' 56' 50
N 4 00 06' 40' 46
O 4.2 00 06 4.2,6 4.2,0 z
P 3.8 00 06' 3.8,6 3.8,2.8 0,2.8
Q 4.2 00 06 4.2,6 4.2,0 z|2.6,1.5 4.4,-.3
R 3.8 00 06' 3.8,6 3.8,2.8 0,2.8|2,2.8 3.8,0
S 3.8 3.8,5 3.8,6 06 03 3.8,3 3.8,0 00 01
T 4 06 46|26 20
U 4 06 00 40 46
V 4 06 20' 46
W 6 06 1.5,0' 36' 4.5,0' 66
X 4 06 40|00 46
Y 4 06 23' 46|23 20
Z 4 06 46' 00' 40
a 3 34 30|34' 04 00 30'
b 3 06 00|04' 34 30 00'
c 2.8 2.8,3.2 2.8,4 04 00 2.8,0 2.8,.8
d 3 36 30|34' 04 00 30'
e 3 02 32' 34 04 00 30 3,.7
f 2.2 2.2,6 .8,6 .8,0|04 2,4
g 3 34' 04 00 30'|34 3,-2 0,-2 0,-1.4
h 3 06 00|0,2.4 04 34 30
i 0 00 04|0,5.7 0,5.8
ı 0 00 04
j 1 14 1,-2 0,-2|1,5.7 1,5.8
k 2.8 06 00|2.7,4 0,1.5|1.1,2.5 2.8,0
l 0 06 00
m 5 04 00|0,2.6 04 2.5,4 2.5,0|2.5,2.6 2.5,4 54 50
n 3 04 00|0,2.4 04 34 30
o 3 04 34 30 00 z
p 3 04 0,-2|04' 34 30 00'
q 3 34 3,-2|34' 04 00 30'
r 2 04 00|0,2.4 04 24
s 2.8 2.8,3.3 2.8,4 04 02 2.8,2 2.8,0 00 0,.7
t 2.2 .8,5.6 .8,0 2.2,0|04 2.2,4
u 3 04 00 30 3,1.6|34 30
v 3 04 1.5,0' 34
w 5 04 1.25,0' 2.5,4' 3.75,0' 54
x 3 04 30|00 34
y 3 04 1.5,0|34 .75,-2
z 3 04 34' 00' 30
0 3.8 00 06 3.8,6 3.8,0 z
1 1.6 0,4.6 1.6,6' 1.6,0
2 3.6 0,4.8 06 3.6,6 3.6,3.2 00' 3.6,0
3 3.6 0,5.2 06 3.4,6 3.4,3.1 1.2,3.1|1.2,3.1 3.6,3.1 3.6,0 00 0,.8
4 3.8 2.8,0 2.8,6' 0,1.7' 3.8,1.7
5 3.6 3.4,6 .3,6' .1,3.5' 3.6,3.5 3.6,0 00 0,.8
6 3.6 3.4,5.2 3.4,6 06 00 3.6,0 3.6,3.4 0,3.4
7 3.6 06 3.6,6' 1.2,0
8 3.6 .2,6 3.4,6 3.4,3.1 .2,3.1 z|0,3.1 3.6,3.1 3.6,0 00 z
9 3.6 .2,.8 .2,0 3.6,0 3.6,6 06 0,2.6 3.6,2.6
. 0 0,0 0,.1
, .4 .4,.1 0,-1
: 0 0,.6 0,.7|0,3.3 0,3.4
; .4 .4,.1 0,-1|.4,3.3 .4,3.4
! 0 06 0,1.8|0,0 0,.1
? 3.2 0,4.8 06 3.2,6 3.2,3.2 1.6,3.2 1.6,1.8|1.6,0 1.6,.1
- 2.4 0,2.5 2.4,2.5
_ 4 0,-.8 4,-.8
+ 3 0,2.7 3,2.7|1.5,1.2 1.5,4.2
= 3 0,1.9 3,1.9|0,3.6 3,3.6
/ 2.6 0,-.5 2.6,6.5
\\ 2.6 0,6.5 2.6,-.5
( 1.4 1.4,7 0,5 0,1 1.4,-1
) 1.4 0,7 1.4,5 1.4,1 0,-1
[ 1.4 1.4,6.8 0,6.8' 0,-.8' 1.4,-.8
] 1.4 0,6.8 1.4,6.8' 1.4,-.8' 0,-.8
< 2.6 2.6,4.8 0,2.7' 2.6,.6
> 2.6 0,4.8 2.6,2.7' 0,.6
* 2.6 1.3,6 1.3,3|0,5.25 2.6,3.75|0,3.75 2.6,5.25
# 4 1.3,0 1.7,6|2.7,0 3.1,6|0,2 3.9,2|.3,4 4.2,4
% 4.6 0,-.2 4.6,6.2|0,6 1.5,6 1.5,4 04 z|3.1,2 4.6,2 4.6,0 3.1,0 z
& 4.2 4.2,0 .8,4.2 .8,6 2.8,6 2.8,4 0,2.2 00 3,0 4.2,2.4
' 0 06 0,4.6
" 1.4 06 0,4.6|1.4,6 1.4,4.6
° 1.6 0,6 1.6,6 1.6,4.4 0,4.4 z
| 0 0,-1 0,7
Ω 4.4 00 1.4,0' 1.2,1.4 0,2.2 06 4.4,6 4.4,2.2 3.2,1.4 3,0' 4.4,0`
type N2 = [number, number]
interface Harf { w: number; yol: { p: N2[]; kapali: boolean }[] }
const tok = (s: string): { p: N2; k: boolean } => { const k = s.endsWith("'"), q = k ? s.slice(0, -1) : s, v = q.includes(',') ? q.split(',').map(Number) : [+q[0], +q.slice(1)]; return { p: v as N2, k } }
/** Köşeleri yayla yumuşatır */
function yumusat(P: { p: N2; k: boolean }[], kapali: boolean): N2[] {
  const o: N2[] = [], n = P.length
  P.forEach(({ p, k }, i) => {
    if (k || (!kapali && (i === 0 || i === n - 1))) return o.push(p); const a = P[(i + n - 1) % n], b = P[(i + 1) % n], da = Math.hypot(a.p[0] - p[0], a.p[1] - p[1]), db = Math.hypot(b.p[0] - p[0], b.p[1] - p[1]), uc = (j: number, q: { k: boolean }) => q.k || (!kapali && (j === 0 || j === n - 1)) ? 1 : 0.5, r = Math.min(2, da * uc((i + n - 1) % n, a), db * uc((i + 1) % n, b))
    const A: N2 = [p[0] + (a.p[0] - p[0]) / da * r, p[1] + (a.p[1] - p[1]) / da * r], B: N2 = [p[0] + (b.p[0] - p[0]) / db * r, p[1] + (b.p[1] - p[1]) / db * r], c = 0.5523; for (let t = 0; t <= 8; t++) { const u = t / 8, v = 1 - u, C = [0, 1].map(e => A[e] + (p[e] - A[e]) * c), D = [0, 1].map(e => B[e] + (p[e] - B[e]) * c); o.push([0, 1].map(e => v ** 3 * A[e] + 3 * v * v * u * C[e] + 3 * v * u * u * D[e] + u ** 3 * B[e]) as N2) }
  }); return o.filter((q, i) => !i || Math.hypot(q[0] - o[i - 1][0], q[1] - o[i - 1][1]) > 1e-6)
}
const H = new Map<string, Harf>()
for (const l of HAM.split('\n')) { const [c, w, ...r] = l.split(' '); H.set(c, { w: +w, yol: r.join(' ').split('|').map(y => { const t = y.trim().split(' '), kapali = t.at(-1) === 'z'; if (kapali) t.pop(); return { p: yumusat(t.map(tok), kapali), kapali } }) }) }
const ciz = (...a: number[]): Harf['yol'][0] => ({ p: Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2], a[i * 2 + 1]] as N2), kapali: false })
const ek = (yeni: string, eski: string, f: (w: number) => Harf['yol']) => { for (let i = 0; i < yeni.length; i++) { const h = H.get(eski[i])!; H.set(yeni[i], { w: h.w, yol: [...h.yol, ...f(h.w)] }) } }
const y0 = (c: string) => c === 'k' ? 5.4 : 7.4
ek('çş', 'cs', w => [ciz(w / 2, 0, w / 2, -1, w / 2 - 0.7, -1.7)]); ek('ÇŞ', 'CS', w => [ciz(w / 2, 0, w / 2, -1, w / 2 - 0.7, -1.7)])
for (const [k, a, b] of [['k', 'ğ', 'g'], ['b', 'Ğ', 'G']]) ek(a, b, w => [ciz(w / 2 - 1, y0(k) + 0.7, w / 2 - 0.6, y0(k), w / 2 + 0.6, y0(k), w / 2 + 1, y0(k) + 0.7)])
for (const [k, a, b] of [['k', 'öüä', 'oua'], ['b', 'ÖÜÄ', 'OUA']]) ek(a, b, w => [ciz(w / 2 - 0.8, y0(k) + 0.2, w / 2 - 0.8, y0(k) + 0.3), ciz(w / 2 + 0.8, y0(k) + 0.2, w / 2 + 0.8, y0(k) + 0.3)])
ek('İ', 'I', () => [ciz(0, 7.6, 0, 7.7)]); ek('âûô', 'auo', w => [ciz(w / 2 - 0.9, 5.2, w / 2, 6.1, w / 2 + 0.9, 5.2)]); ek('î', 'ı', () => [ciz(-0.9, 5.2, 0, 6.1, 0.9, 5.2)])
export const harfVar = (c: string) => c === ' ' || H.has(c) || H.has(c.normalize('NFD')[0])
/** Yazının kalem yolları: büyük harf yüksekliği 6 birim, x 0'dan başlar */
export function yaziYollari(s: string, bosluk = 1.7): { yol: Harf['yol']; w: number } { let x = 0; const yol: Harf['yol'] = []; for (const c of s) { if (c === ' ') { x += 2.6; continue } const h = H.get(c) ?? H.get(c.normalize('NFD')[0]) ?? H.get('?')!; for (const y of h.yol) yol.push({ kapali: y.kapali, p: y.p.map(([a, b]) => [a + x, b]) }); x += h.w + bosluk } return { yol, w: Math.max(0, x - bosluk) } }
