/** Rastgele yüksek akımlı devre: motorlar, servolar, sürücüler ve bir kart kuralı */
export function gucluDevre(t: number): [string, string] {
  let s = t * 7919 + 77; const r = (n: number) => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return (s >> 8) % n }, V = [12, 24][r(2)], n = 1 + r(4), v = r(5), L = [`g = adaptor-${V}v klemens akim=12`, 'u = nano', 'r = lm2596'], C = ['g.+ > r.IN+', 'g.- > [r.IN-, r.OUT-, u.GND]', 'r.OUT+ > u.VIN']
  for (let i = 1; i <= n; i++) { L.push(`y${i} = yuk ${V}V ${1 + r(4)}A klemens`, `q${i} = nmos`, `d${i} = schottky`, `h${i} = direnc 10k`); C.push(`g.+ > [y${i}.1, d${i}.K]`, `[y${i}.2, d${i}.A] > q${i}.D`, `q${i}.S > g.-`, `u.${i + 2} > [q${i}.G, h${i}.1]`, `h${i}.2 > g.-`) }
  for (let i = 1; i <= v; i++) { L.push(`s${i} = servo klemens`); C.push(`r.OUT+ > s${i}.VCC`, `s${i}.GND > g.-`, `u.${i + 6} > s${i}.SIG`) }
  return [L.join('\n') + '\n' + C.join('\n'), ['', '', 'kural dolgu=yok', 'kural dolgu=iki', 'kural bakir=2'][r(5)]]
}
