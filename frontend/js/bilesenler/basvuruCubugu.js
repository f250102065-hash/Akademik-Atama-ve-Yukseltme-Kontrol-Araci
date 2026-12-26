// @ts-check
// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Ramazan Eren Tepe
// Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
import { el, kimlikUret } from '../yardimcilar.js';

/**
 * Sihirbazın üstündeki başvuru seçimi: başvurular arasında geçiş, ad verme ve yeni başvuru.
 * @param {HTMLElement} kap
 * @param {ReturnType<typeof import('../profiller.js').profilDeposuOlustur>} profiller
 * @param {(sonuc: boolean) => void} onDegis başvuru değişince çağrılır; depoya yazılamadıysa false
 */
export function basvuruCubuguBagla(kap, profiller, onDegis) {
  const secimKimligi = kimlikUret('basvuru');
  const adKimligi = kimlikUret('basvuru-adi');
  const secici = /** @type {HTMLSelectElement} */ (el('select', { id: secimKimligi, sinif: 'alan__girdi' }));
  const adGirdisi = /** @type {HTMLInputElement} */ (el('input', { id: adKimligi, type: 'text', sinif: 'alan__girdi', maxlength: 80 }));
  secici.addEventListener('change', () => onDegis(profiller.sec(secici.value)));
  adGirdisi.addEventListener('input', () => {
    const etkin = profiller.listele().find((p) => p.etkin);
    if (etkin) profiller.adlandir(etkin.id, adGirdisi.value);
    guncelle();
  });
  kap.replaceChildren(
    el('div', { sinif: 'alan' }, el('label', { sinif: 'alan__etiket', for: secimKimligi, metin: 'Başvuru' }), el('div', { sinif: 'alan__kutu' }, secici)),
    el('div', { sinif: 'alan' }, el('label', { sinif: 'alan__etiket', for: adKimligi, metin: 'Başvuru adı' }), el('div', { sinif: 'alan__kutu' }, adGirdisi)),
    el('button', { type: 'button', sinif: 'dugme dugme--cerceveli', metin: 'Yeni başvuru', onClick: () => onDegis(profiller.yeni()) }),
  );

  function guncelle() {
    const liste = profiller.listele();
    secici.replaceChildren(...liste.map((p) => el('option', { value: p.id, metin: p.ad })));
    const etkin = liste.find((p) => p.etkin);
    if (!etkin) return;
    secici.value = etkin.id;
    adGirdisi.placeholder = etkin.verilenAd ? '' : etkin.ad;
    if (adGirdisi.value !== etkin.verilenAd) adGirdisi.value = etkin.verilenAd;
  }
  guncelle();
  return { guncelle };
}
