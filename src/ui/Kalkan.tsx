import { Component, type ReactNode } from 'react'
/** Bir bölümdeki beklenmedik hata bütün uygulamayı kapatmasın: yalnız o bölüm durur, proje açık kalır. */
export class Kalkan extends Component<{ ad: string; children: ReactNode }, { h: Error | null }> {
  state = { h: null as Error | null }
  static getDerivedStateFromError(h: Error) { return { h } }
  componentDidCatch(h: Error) { console.error(this.props.ad, h) }
  render() { const h = this.state.h; return h ? <div className="bos" role="alert"><p>{this.props.ad} bölümünde beklenmedik bir hata oldu. Projen güvende, diğer bölümler çalışıyor.</p><p><code>{h.message}</code></p><button className="btn" onClick={() => this.setState({ h: null })}>Yeniden dene</button></div> : this.props.children }
}
