// @ts-check
// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Ramazan Eren Tepe
// Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
import { arananDetaylar, detayEksikleri } from '../beyanDetaylari.js';
import { Filtre } from '../modeller/Filtre.js';
import { Kosul } from './Kosul.js';

/**
 * Adayın beyanına bakan koşul; faaliyet havuzunu kullanmaz ve hiçbir zaman tüketmez.
 * `beklenen.min` sayısal alt sınır, `beklenen.esit` birebir eşitlik ister.
 * `detaylar` verilirse beyan ancak ayrıntıları da uygun girildiyse sağlanır (bkz. beyanDetaylari).
 * `beklenen.alternatif` beyanı `esit` değerindeyse `min` yerine `alternatif.min` geçerlidir.
 */
export class BeyanKosulu extends Kosul {
  /**
   * @param {Omit<ConstructorParameters<typeof Kosul>[0], 'filtre'|'tuketir'> & {
   *   filtre?: import('../modeller/Filtre.js').Filtre, beyanKodu: string,
   *   detaylar?: import('../beyanDetaylari.js').BeyanDetayi[],
   *   beklenen: {min?: number, esit?: any,
   *     alternatif?: {beyanKodu: string, esit: any, min: number}}}} p
   */
  constructor(p) {
    super({ ...p, filtre: p.filtre ?? new Filtre(), tuketir: false });
    this.beyanKodu = p.beyanKodu;
    this.beklenen = p.beklenen;
    this.detaylar = p.detaylar ?? [];
  }

  /**
   * Sayısal alt sınır: `alternatif` beyanı tutuyorsa onun `min` değeri.
   * @protected
   * @param {import('../modeller/Aday.js').Aday|null} aday
   * @returns {number}
   */
  gerekliPuan(aday) {
    const { min = 0, alternatif } = this.beklenen;
    const alternatifGecerli = alternatif !== undefined && aday !== null
      && aday.beyan(alternatif.beyanKodu) === alternatif.esit;
    return alternatifGecerli ? alternatif.min : min;
  }

  /**
   * @param {import('../modeller/Havuz.js').Havuz} havuz
   * @param {import('../modeller/Aday.js').Aday|null} aday
   */
  degerlendir(havuz, aday) {
    const deger = aday === null ? undefined : aday.beyan(this.beyanKodu);
    const { min, esit } = this.beklenen;
    /** @type {Object<string, any>} */
    const detay = { beyanKodu: this.beyanKodu, deger };
    const beyanlar = aday?.beyanlar ?? {};
    const eksikler = detayEksikleri(this.detaylar, beyanlar, aday?.basvuruTarihi ?? new Date());
    const detayTamam = eksikler.length === 0;
    if (this.detaylar.length > 0) {
      detay.detayKodlari = arananDetaylar(this.detaylar, beyanlar).map((d) => d.kod);
      detay.detayEksikleri = eksikler;
    }

    if (min !== undefined) {
      const sayi = Number(deger);
      const gerekli = this.gerekliPuan(aday);
      const mevcut = Number.isFinite(sayi) ? sayi : 0;
      return this.sonuc(gerekli, mevcut, [], { saglandi: mevcut >= gerekli && detayTamam, detay });
    }
    return this.sonuc(1, deger !== undefined && deger === esit && detayTamam ? 1 : 0, [], { detay });
  }
}
