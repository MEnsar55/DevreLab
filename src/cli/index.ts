import { calistir, Kul } from './ana'
import { t } from '../core/ceviri'
const yaz = (a: NodeJS.WriteStream, s: string) => new Promise<void>(ok => a.write(s.endsWith('\n') ? s : s + '\n', () => ok()))
try { const r = await calistir(process.argv.slice(2)); await yaz(process.stdout, r.yazi); process.exitCode = r.kod }
catch (e: any) { const k = e instanceof Kul; if (process.argv.includes('--json')) await yaz(process.stdout, JSON.stringify({ gecti: false, hata: t(e.message) })); await yaz(process.stderr, t(e.message) + (k ? '\n' + t('Yardım için: devrelab --help') : '')); process.exitCode = k ? 2 : 1 }
