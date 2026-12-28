/** Breadboard kurulumu arka planda hesaplanır; arayüz beklemez */
import { buildNets } from '../core/netlist'
import { tahtaKur } from '../core/tahta'
import type { Circuit } from '../core/types'
onmessage = (e: MessageEvent<{ no: number; cc: Circuit }>) => { const { no, cc } = e.data; try { const { nl: _, ...T } = tahtaKur(cc, buildNets(cc)); postMessage({ no, T }) } catch (x: any) { postMessage({ no, err: x.message }) } }
