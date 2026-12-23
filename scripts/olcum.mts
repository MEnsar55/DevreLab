// Zaman nereye gidiyor? node scripts/olcum.mts  (saf çekirdek, arayüzsüz)
import { createServer } from 'vite'
const v = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error' }), L = (p: string) => v.ssrLoadModule(p) as Promise<any>
const { kur } = await L('/tests/util.ts'); kur(); const { parseCircuit } = await L('/src/core/dsl.ts'), { autoLayout } = await L('/src/core/layout.ts'), { buildNets } = await L('/src/core/netlist.ts'), { routeWires } = await L('/src/core/router.ts'), { World } = await L('/src/core/sim/world.ts'), { footprints, kartKur, parsePcb } = await L('/src/core/pcb/pcb.ts'), { derle } = await L('/src/core/mcu/derle.ts')
const led = (k: number) => { const o = ['m = arduino-mega']; for (let i = 0; i < k; i++) o.push(`r${i} = direnc 330`, `l${i} = led`, `m.${22 + i} -> r${i} -> l${i} -> m.GND`); return o.join('\n') }
const K: Record<string, [string, string]> = {
  'LED + düğme (küçük)': ['u = uno\nr = direnc 220\nl = led\nb = buton\nu.9 -> r -> l -> u.GND\nu.2 -> b -> u.GND', 'void setup(){pinMode(9,OUTPUT);pinMode(2,INPUT_PULLUP);} void loop(){digitalWrite(9,!digitalRead(2));}'],
  '30 LED + PWM (büyük)': [led(30), 'void setup(){for(int i=22;i<52;i++)pinMode(i,OUTPUT);analogWrite(9,100);} int n=0; void loop(){for(int i=0;i<30;i++)digitalWrite(22+i,(i+n)%3==0);n++;delay(20);}'],
  'yoğun hesap (kod)': ['u = esp32', 'volatile long s=0; void setup(){} void loop(){for(int i=0;i<1000;i++){s+=i*i%7;}}'],
  'NE555 (analog)': ['p = pil-9v\nu = ne555\na = direnc 10k\nb = direnc 47k\nc = kondansator 100nF\ny = direnc 1k\np.+ -> [u.VCC, u.RESET, a.1]\na.2 -> [u.DIS, b.1]\nb.2 -> [u.THR, u.TRIG, c.1]\nu.OUT -> y -> p.-\np.- -> [u.GND, c.2]', ''],
}
console.log('SİMÜLASYON (1 saniyelik benzetim kaç ms sürüyor; 1000 altı gerçek zamandan hızlı)')
for (const [k, [d, c]] of Object.entries(K)) { const cc = parseCircuit(d), w = new World(cc, { '': c }); w.run(2e5); const s0 = w.solves, t = performance.now(); w.run(1e6); console.log(`  ${k.padEnd(24)} ${(performance.now() - t).toFixed(0).padStart(5)} ms   düğüm ${w.s.n}, çözüm ${w.solves - s0}`) }
console.log('DÜZENLEME'); for (const k of [5, 15, 30]) { const cc = parseCircuit(led(k)); let t = performance.now(); autoLayout(cc); const a = performance.now() - t; t = performance.now(); const nl = buildNets(cc); routeWires(cc, nl); const r = performance.now() - t; t = performance.now(); const f = footprints(cc, nl); kartKur(f, nl, parsePcb(''), cc, false); const p = performance.now() - t; t = performance.now(); kartKur(footprints(cc, nl), nl, parsePcb(''), cc); console.log(`  ${k * 2 + 1} parça: yerleşim ${a.toFixed(0)} ms, kablo ${r.toFixed(0)} ms, PCB yerleşim ${p.toFixed(0)} ms, PCB yol ${(performance.now() - t).toFixed(0)} ms`) }
void derle; await v.close()
