// @ts-check
// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Ramazan Eren Tepe
// Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
import { ipucuDugmesi } from '../../bilesenler/ipucu.js';
import { tarihAlani } from '../../bilesenler/tarihAlani.js';
import { dilSinaviMetni } from '../../hesap/dilSinaviMetni.js';
import { dilSinaviDegerlendir } from '../../hesaplama/dilSinavi.js';
import { el, kimlikUret, sayiMetni, yerlestir } from '../../yardimcilar.js';

/** @typedef {import('../../hesaplama/dilSinavi.js').DilSinavi} DilSinavi */

/**
 * @param {{ etiketMetni: string, deger: any, secenekler: (Node)[], onDegis: (deger: string) => void }} p
 */
function secimAlani({ etiketMetni, deger, secenekler, onDegis }) {
  const kimlik = kimlikUret('dil');
  const secici = /** @type {HTMLSelectElement} */ (
    el('select', { id: kimlik, sinif: 'alan__girdi' }, el('option', { value: '', metin: 'Seçin' }), secenekler)
  );
  secici.value = deger ?? '';
  // Kayıttaki değer listede yoksa (ör. kural setinden kaldırılmış sınav) "Seçin" gösterilir.
  if (secici.selectedIndex === -1) secici.value = '';
  secici.addEventListener('change', () => onDegis(secici.value));
  return el(
    'div',
    { sinif: 'alan' },
    el('label', { sinif: 'alan__etiket', for: kimlik, metin: etiketMetni }),
    el('div', { sinif: 'alan__kutu' }, secici),
  );
}

/** @param {{ sinav: DilSinavi, deger: any, onDegis: (deger: number|undefined) => void }} p */
function puanAlani({ sinav, deger, onDegis }) {
  const kimlik = kimlikUret('dil');
  const girdi = /** @type {HTMLInputElement} */ (
    el('input', {
      id: kimlik,
      type: 'number',
      sinif: 'alan__girdi',
      min: 0,
      max: sinav.ustPuan,
      step: 'any',
      inputmode: 'decimal',
      value: deger ?? '',
    })
  );
  girdi.addEventListener('input', () => onDegis(girdi.value === '' ? undefined : Number(girdi.value)));
  return el(
    'div',
    { sinif: 'alan' },
    el('label', { sinif: 'alan__etiket', for: kimlik, metin: `${sinav.ad} puanı` }),
    el('div', { sinif: 'alan__kutu' }, girdi, el('span', { sinif: 'alan__ek', metin: 'puan' })),
  );
}

/**
 * Yabancı dil sınavı beyanı (Madde 2.6): sınav seçimi, tarihi ve sonucu; altında denk puan ile geçerlilik
 * anında yazılır. Sonuç alanı sınava göre puan ya da düzey seçimidir.
 * @param {{ etiket: string, aciklama: string }} alan
 * @param {DilSinavi[]} sinavlar
 * @param {Object<string, any>} beyanlar
 * @param {(kod: string, deger: any) => void} onDegis
 */
export function dilSinaviAlani(alan, sinavlar, beyanlar, onDegis) {
  const yerel = { ...beyanlar };
  const alanlar = el('div', { sinif: 'izgara izgara--2-md' });
  const durum = el('p', { sinif: 'kucuk dil-sinavi__durum', role: 'status' });
  const seciliSinav = () => sinavlar.find((s) => s.kod === yerel.DIL_SINAVI);

  /** @param {string} kod @param {any} deger */
  function yaz(kod, deger) {
    if (yerel[kod] === deger) return;
    yerel[kod] = deger;
    onDegis(kod, deger);
    durumuYaz();
  }

  function durumuYaz() {
    const bugun = new Date(new Date().toISOString().slice(0, 10));
    const sonuc = dilSinaviDegerlendir(sinavlar, yerel, bugun);
    durum.dataset.durum = sonuc.durum === 'GECERLI' ? 'gecerli' : 'eksik';
    durum.textContent =
      sonuc.durum === 'SINAV_YOK' && typeof yerel.DIL_PUANI === 'number'
        ? `Kayıtlı puanın (${sayiMetni(yerel.DIL_PUANI)}) sayılması için sınavı ve tarihini seçin`
        : dilSinaviMetni(sonuc);
  }

  /** @param {string} kod */
  function sinavDegis(kod) {
    const onceki = seciliSinav();
    yaz('DIL_SINAVI', kod || undefined);
    const yeni = seciliSinav();
    // KPDS/ÜDS/YDS/e-YDS puanları aynı ölçektedir; başka sınava geçince önceki sonuç ve tarihler taşınmaz.
    const ayniOlcek = yeni?.dil === null && (onceki === undefined || onceki.dil === null);
    if (!ayniOlcek) for (const k of ['DIL_PUANI', 'DIL_DUZEYI', 'DIL_SINAV_TARIHI', 'DIL_GECERLILIK_SONU']) yaz(k, undefined);
    sonucAlanlariniKur();
  }

  const osym = sinavlar.filter((s) => s.dil === null);
  const diller = [...new Set(sinavlar.flatMap((s) => (s.dil === null ? [] : [s.dil])))];
  const secenek = (/** @type {DilSinavi} */ s) => el('option', { value: s.kod, metin: s.ad });
  const sinavSecimi = secimAlani({
    etiketMetni: 'Sınav',
    deger: yerel.DIL_SINAVI,
    secenekler: [
      el('optgroup', { label: 'ÖSYM sınavları' }, osym.map(secenek)),
      ...diller.map((dil) => el('optgroup', { label: dil }, sinavlar.filter((s) => s.dil === dil).map(secenek))),
    ],
    onDegis: sinavDegis,
  });

  function sonucAlanlariniKur() {
    const sinav = seciliSinav();
    // Sınav seçicisi yerinde kalır (odak korunur), yalnız ona bağlı alanlar yenilenir.
    while (alanlar.children.length > 1) alanlar.lastElementChild?.remove();
    if (!sinav) return;
    alanlar.append(
      tarihAlani({
        etiketMetni: 'Sınav tarihi',
        yardim: `Sınav tarihinden itibaren ${sinav.gecerlilikYil} yıl geçerlidir`,
        deger: yerel.DIL_SINAV_TARIHI,
        onDegis: (t) => yaz('DIL_SINAV_TARIHI', t || undefined),
      }),
      sinav.giris === 'DUZEY'
        ? secimAlani({
            etiketMetni: `${sinav.ad} sonucu`,
            deger: yerel.DIL_DUZEYI,
            secenekler: sinav.denklikler.map((d) => el('option', { value: d.kod, metin: d.etiket })),
            onDegis: (kod) => yaz('DIL_DUZEYI', kod || undefined),
          })
        : puanAlani({ sinav, deger: yerel.DIL_PUANI, onDegis: (puan) => yaz('DIL_PUANI', puan) }),
    );
    if (sinav.dil !== null) {
      alanlar.append(
        tarihAlani({
          etiketMetni: 'Belgedeki geçerlilik tarihi',
          yardim: `Sonuç belgesinde yazıyorsa girin; ${sinav.gecerlilikYil} yıl yerine bu tarih esas alınır`,
          deger: yerel.DIL_GECERLILIK_SONU,
          onDegis: (t) => yaz('DIL_GECERLILIK_SONU', t || undefined),
        }),
      );
    }
  }

  yerlestir(alanlar, sinavSecimi);
  sonucAlanlariniKur();
  durumuYaz();
  return el(
    'fieldset',
    { sinif: 'beyan-grubu' },
    el('legend', { sinif: 'beyan-grubu__baslik', metin: alan.etiket }),
    el(
      'p',
      { sinif: 'kucuk soluk beyan-grubu__aciklama' },
      'Eşdeğer sınavların puanı ÖSYM denklik tablosuna göre çevrilir.',
      ipucuDugmesi(alan.etiket, alan.aciklama),
    ),
    alanlar,
    durum,
  );
}
