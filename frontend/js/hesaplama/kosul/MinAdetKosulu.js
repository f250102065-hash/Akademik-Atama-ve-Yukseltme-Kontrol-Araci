// @ts-check
// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Ramazan Eren Tepe
// Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
import { Kosul } from './Kosul.js';

/**
 * Uygun faaliyet sayısının en az `adet` olmasını ister. `altSart` verilirse
 * uygun faaliyetler içinde `altSart.kodlar` kodlu ve / veya `altSart.tezTuru` tezinden (beyan:
 * `ozellikler.tezTuru`) en az `altSart.adet` faaliyet de aranır.
 */
export class MinAdetKosulu extends Kosul {
  /**
   * @param {ConstructorParameters<typeof Kosul>[0] & {adet: number,
   *   altSart?: {kodlar?: string[], tezTuru?: string, adet: number}|null}} p
   */
  constructor(p) {
    super(p);
    this.adet = p.adet;
    this.altSart = p.altSart ?? null;
  }

  /**
   * @param {import('../modeller/PuanliFaaliyet.js').PuanliFaaliyet} pf
   * @returns {boolean}
   */
  altSartaUyar(pf) {
    if (this.altSart === null) return false;
    const { kodlar, tezTuru } = this.altSart;
    return (kodlar === undefined || kodlar.includes(pf.kod)) && (tezTuru === undefined || pf.faaliyet.ozellik('tezTuru') === tezTuru);
  }

  /**
   * Tüketen koşulda hangi eserin kullanılacağını aday seçer: "adet koşulunda kullan" beyanlı
   * (`ozellikler.adetteKullan`) eserler öne alınır, seçim yoksa ya da eksikse en yüksek puanlılar
   * kullanılır. Alt şarta uyanlar önce gelir; yalnızca seçilenler tüketilir.
   * @param {import('../modeller/Havuz.js').Havuz} havuz
   * @param {import('../modeller/Aday.js').Aday|null} aday
   */
  degerlendir(havuz, aday) {
    const uygunlar = this.adaylar(havuz, aday);
    const isaretli = (/** @type {import('../modeller/PuanliFaaliyet.js').PuanliFaaliyet} */ pf) =>
      pf.faaliyet.ozellik('adetteKullan') === true;
    const adaylar = this.tuketir
      ? [...uygunlar.filter(isaretli), ...uygunlar.filter((pf) => !isaretli(pf))]
      : uygunlar;
    let secilen = adaylar;
    if (this.tuketir) {
      const altAdet = this.altSart === null ? 0 : this.altSart.adet;
      const once = adaylar.filter((pf) => this.altSartaUyar(pf)).slice(0, altAdet);
      const kalan = adaylar.filter((pf) => !once.includes(pf));
      secilen = [...once, ...kalan.slice(0, Math.max(0, this.adet - once.length))];
    }
    const kullanilan = secilen.map((pf) => pf.id);
    if (this.tuketir) havuz.kullan(kullanilan);

    let saglandi = secilen.length >= this.adet;
    /** @type {Object<string, any>} */
    let detay = {};
    if (this.altSart !== null) {
      const altMevcut = adaylar.filter((pf) => this.altSartaUyar(pf)).length;
      detay = { altSartGerekli: this.altSart.adet, altSartMevcut: altMevcut };
      if (this.altSart.tezTuru !== undefined) detay.altSartTezTuru = this.altSart.tezTuru;
      saglandi = saglandi && altMevcut >= this.altSart.adet;
    }
    return this.sonuc(this.adet, secilen.length, kullanilan, { saglandi, detay });
  }
}
