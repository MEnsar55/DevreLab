/** Sistem görünümünün gövdeleri okuyup denetimi bitirdiği an; resim çeken bölüm bunu bekler */
let h = false
export const sistemHazir = () => h
export const hazirYaz = (v: boolean) => { h = v }
