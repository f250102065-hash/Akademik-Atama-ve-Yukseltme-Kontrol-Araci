// @ts-check
// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Ramazan Eren Tepe
// Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR

/**
 * Bir beyanın geçerli sayılması için girilmesi gereken ayrıntı (kural setindeki `parametreler.detaylar`).
 * `izinli` verilirse değer bunlardan biri olmalıdır (ör. projede rol); `tarih` başvurudan sonra olamaz,
 * `sonra` verilirse o ayrıntıdaki tarihten önce de olamaz; `kosul` sağlanmıyorsa ayrıntı aranmaz.
 * @typedef {{ kod: string, izinli?: any[], tarih?: boolean, sonra?: string, kosul?: { beyanKodu: string, esit: any } }} BeyanDetayi
 * @typedef {{ kod: string, neden: 'EKSIK'|'UYGUN_DEGIL'|'ILERI_TARIH'|'SIRA' }} DetayEksigi
 */

/** @param {unknown} d @returns {Date|null} */
function tarihOku(d) {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? null : t;
}

/**
 * Bu beyanlarla aranan ayrıntılar (`kosul`u sağlanmayanlar hariç).
 * @param {BeyanDetayi[]} detaylar
 * @param {Object<string, any>} beyanlar
 */
export function arananDetaylar(detaylar, beyanlar) {
  return detaylar.filter((d) => !d.kosul || beyanlar[d.kosul.beyanKodu] === d.kosul.esit);
}

/**
 * Eksik ya da uygun olmayan ayrıntılar; boşsa beyan ayrıntılarıyla tamdır.
 * @param {BeyanDetayi[]} detaylar
 * @param {Object<string, any>} beyanlar
 * @param {Date} basvuruTarihi
 * @returns {DetayEksigi[]}
 */
export function detayEksikleri(detaylar, beyanlar, basvuruTarihi) {
  /** @type {DetayEksigi[]} */
  const eksikler = [];
  for (const d of arananDetaylar(detaylar, beyanlar)) {
    const deger = beyanlar[d.kod];
    const tarih = d.tarih ? tarihOku(deger) : null;
    const once = d.sonra ? tarihOku(beyanlar[d.sonra]) : null;
    if (typeof deger !== 'string' || deger.trim() === '' || (d.tarih && tarih === null)) eksikler.push({ kod: d.kod, neden: 'EKSIK' });
    else if (d.izinli && !d.izinli.includes(deger)) eksikler.push({ kod: d.kod, neden: 'UYGUN_DEGIL' });
    else if (tarih !== null && tarih > basvuruTarihi) eksikler.push({ kod: d.kod, neden: 'ILERI_TARIH' });
    else if (tarih !== null && once !== null && tarih < once) eksikler.push({ kod: d.kod, neden: 'SIRA' });
  }
  return eksikler;
}
