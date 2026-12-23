/** Yapay zekâ sağlayıcılarıyla konuşma biçimi. Ağdan ve arayüzden bağımsızdır; istekleri src/ui/yz.ts gönderir. */
export type SagId = 'gemini' | 'claude' | 'openai' | 'openrouter' | 'ozel'
export interface Saglayici { id: SagId; ad: string; /** Masaüstünde adresleri src-tauri/src/yz.rs belirler */ kok: string; oneri?: (m: string[]) => string | undefined }
const surum = (s: string) => (s.match(/\d+/g) ?? []).map(Number)
const yeni = (a: string, b: string) => { const x = surum(a), y = surum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (y[i] ?? 0) - (x[i] ?? 0); return 0 }
const enYeni = (m: string[], r: RegExp) => m.filter(x => r.test(x)).sort(yeni)[0]
export const SAGLAYICILAR: Saglayici[] = [
  { id: 'gemini', ad: 'Google Gemini', kok: 'https://generativelanguage.googleapis.com/v1beta/openai', oneri: m => enYeni(m, /^gemini-[\d.]+-flash$/) },
  { id: 'claude', ad: 'Claude (Anthropic)', kok: 'https://api.anthropic.com/v1', oneri: m => m.includes('claude-opus-5-6') ? 'claude-opus-5-6' : enYeni(m, /^claude-opus-[\d-]+$/) },
  { id: 'openai', ad: 'OpenAI (ChatGPT)', kok: 'https://api.openai.com/v1', oneri: m => enYeni(m, /^gpt-\d+(?:\.\d+)?$/) },
  { id: 'openrouter', ad: 'OpenRouter', kok: 'https://openrouter.ai/api/v1' },
  { id: 'ozel', ad: 'Kendi adresim (Ollama, LM Studio…)', kok: '' },
]
export interface Mesaj { role: 'user' | 'assistant'; content: string }
export const yolu = (s: SagId, y: 'modeller' | 'sohbet') => y === 'modeller' ? (s === 'claude' ? '/models?limit=1000' : '/models') : s === 'claude' ? '/messages' : '/chat/completions'
export function govde(s: SagId, model: string, sistem: string, mesajlar: Mesaj[]): string {
  return JSON.stringify(s === 'claude'
    ? { model, max_tokens: 32000, stream: true, system: [{ type: 'text', text: sistem, cache_control: { type: 'ephemeral' } }], messages: mesajlar }
    : { model, stream: true, messages: [{ role: 'system', content: sistem }, ...mesajlar] })
}
/** Metin üretmeyen modeller listede görünmez */
const DISARI = /embed|tts|whisper|audio|image|dall-e|moderation|realtime|transcri|sora|veo-|imagen|lyria|guard|rerank|\baqa\b|-live|robotics|computer-use|speech|music/i
export function modeller(json: string): string[] { const d = JSON.parse(json).data; return Array.isArray(d) ? [...new Set<string>(d.map((x: any) => String(x?.id ?? '').replace(/^models\//, '')).filter((x: string) => x && !DISARI.test(x)))] : [] }
export interface Parca { metin?: string; son?: 'tamam' | 'uzun' | 'red'; hata?: string }
const sonu = (r: unknown): Parca['son'] => !r ? undefined : r === 'length' || r === 'max_tokens' || r === 'model_context_window_exceeded' ? 'uzun' : r === 'refusal' || r === 'content_filter' ? 'red' : 'tamam'
const ileti = (e: any): string => typeof e === 'string' ? e : e?.message ?? JSON.stringify(e)
/** Akıştaki tek satır. Akış desteklemeyen sunucunun tek parça JSON yanıtı da okunur. */
export function satir(l: string): Parca {
  const h = l.startsWith('data:') ? l.slice(5).trim() : l.trim(); if (!h.startsWith('{')) return {}
  let j: any; try { j = JSON.parse(h) } catch { return {} }
  if (j.error) return { hata: ileti(j.error) }
  if (j.type === 'content_block_delta') return j.delta?.type === 'text_delta' ? { metin: j.delta.text } : {}
  if (j.type === 'message_delta') return { son: sonu(j.delta?.stop_reason) }
  const c = j.choices?.[0]; if (!c) return {}
  if (c.error) return { hata: ileti(c.error) }
  const m = c.delta?.content ?? c.message?.content
  return { metin: typeof m === 'string' ? m : Array.isArray(m) ? m.map((x: any) => x?.text ?? '').join('') : undefined, son: sonu(c.finish_reason) }
}
/** HTTP hatasını kullanıcının yapabileceği işe çevirir; sağlayıcının kendi iletisi ayrı satırda kalır */
export function hataMetni(kod: number, g: string): { msg: string; ayrinti: string } {
  let a = ''; try { const j = JSON.parse(g), e = (Array.isArray(j) ? j[0] : j)?.error ?? j; a = ileti(e) } catch { a = g.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() } a = a.slice(0, 400)
  const para = /credit|billing|balance|insufficient_quota|quota.*plan/i.test(a)
  const msg = kod === 401 || kod === 403 || /api.?key.*(?:not valid|invalid)|(?:invalid|pass a valid).*api.?key/i.test(a) ? 'Anahtar kabul edilmedi. Doğru sağlayıcıyı seçtiğini ve anahtarın tamamını yapıştırdığını denetle.'
    : kod === 402 || para ? 'Hesabının bakiyesi ya da kotası yetmiyor. Sağlayıcının sitesinden denetle.'
    : kod === 429 ? 'Çok sık istek gönderildi ya da ücretsiz kota doldu. Biraz bekleyip yeniden dene.'
    : kod === 404 ? 'Bu model ya da adres bulunamadı. Listeden başka bir model seç.'
    : kod === 413 || /context.*(?:length|window)|too (?:long|large|many tokens)/i.test(a) ? 'Bu model rehberi alacak kadar büyük değil. Daha büyük bağlamlı bir model seç.'
    : kod >= 500 ? 'Sağlayıcı şu an yanıt veremiyor. Biraz sonra yeniden dene.' : 'Sağlayıcı isteği kabul etmedi.'
  return { msg, ayrinti: a }
}
