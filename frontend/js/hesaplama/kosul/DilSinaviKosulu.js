// @ts-check
// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Ramazan Eren Tepe
// Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
import { dilSinaviDegerlendir } from '../dilSinavi.js';
import { BeyanKosulu } from './BeyanKosulu.js';

/**
 * Yabancı dil koşulu (Madde 2.6): beyan edilen sınavın KPDS/ÜDS/YDS/e-YDS karşılığını, sınav başvuru
 * tarihinde geçerliyse eşikle karşılaştırır. Eşik ve `alternatif` BeyanKosulu ile aynıdır.
 */
export class DilSinaviKosulu extends BeyanKosulu {
  /** @param {ConstructorParameters<typeof BeyanKosulu>[0] & { sinavlar: import('../dilSinavi.js').DilSinavi[] }} p */
  constructor(p) {
    super(p);
    this.sinavlar = p.sinavlar;
  }

  /**
   * @override
   * @param {import('../modeller/Havuz.js').Havuz} havuz
   * @param {import('../modeller/Aday.js').Aday|null} aday
   */
  degerlendir(havuz, aday) {
    const dilSinavi = dilSinaviDegerlendir(this.sinavlar, aday?.beyanlar ?? {}, aday?.basvuruTarihi ?? new Date());
    const detay = { beyanKodu: this.beyanKodu, deger: aday?.beyan(this.beyanKodu), dilSinavi };
    return this.sonuc(this.gerekliPuan(aday), dilSinavi.puan, [], { detay });
  }
}
