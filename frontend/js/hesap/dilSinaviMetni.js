// @ts-check
// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Ramazan Eren Tepe
// Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
import { sayiMetni, tarihYaz } from '../yardimcilar.js';

/**
 * Yabancı dil sınavı değerlendirmesinin kullanıcıya gösterilen açıklaması (form ve sonuç kartı).
 * @param {ReturnType<typeof import('../hesaplama/dilSinavi.js').dilSinaviDegerlendir>} d
 * @returns {string}
 */
export function dilSinaviMetni(d) {
  switch (d.durum) {
    case 'SINAV_YOK':
      return 'Yabancı dil sınavı seçilmedi';
    case 'SONUC_YOK':
      return `${d.sinav} sonucu girilmedi`;
    case 'SONUC_GECERSIZ':
      return `Girilen puan ${d.sinav} puan aralığında değil`;
    case 'KARSILIK_YOK':
      return `Bu ${d.sinav} puanının KPDS/ÜDS/YDS/e-YDS karşılığı yok`;
    case 'TARIH_YOK':
      return 'Sınav tarihi girilmedi; geçerlilik süresi hesaplanamıyor';
    case 'TARIH_ILERI':
      return 'Sınav tarihi başvuru tarihinden sonra';
    case 'SURESI_DOLMUS':
      return `${d.sinav} sonucunun geçerliliği ${tarihYaz(d.gecerlilikSonu)} tarihinde doldu; puan sayılmıyor`;
    default:
      return `${d.sinav}: ${d.dogrudan ? 'puan' : 'KPDS/ÜDS/YDS/e-YDS puanı'} ${sayiMetni(d.karsilik)}, ${tarihYaz(d.gecerlilikSonu)} tarihine kadar geçerli`;
  }
}
