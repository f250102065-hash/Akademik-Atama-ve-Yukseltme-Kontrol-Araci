// @ts-check
// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Ramazan Eren Tepe
// Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
import { kuralSetiDeposuOlustur } from '../api.js';
import { kabuguBagla } from '../bilesenler/kabuk.js';
import { pencereAc, pencereKapat } from '../bilesenler/pencere.js';
import { uyariKutusu } from '../bilesenler/uyari.js';
import { etiket } from '../hesap/etiketler.js';
import { jsonIndir, jsonYukle, UYARI_ANAHTARI } from '../jsonDosya.js';
import { kayitDeposuOlustur, kayitSenkronla, kayitVarMi } from '../kayit.js';
import { PROFIL_ANAHTARI, profilDeposuOlustur } from '../profiller.js';
import { el, oturumDeposu, tarihYaz } from '../yardimcilar.js';

export const SIHIRBAZ_ADRESI = '/hesapla.html';

/**
 * Başlangıç sayfası: kural seti bilgisi, "Kaldığın yerden devam et", yeni başvuru, "Başvurularım" (her başvuru
 * ayrı profil) ve "Kayıtlı hesabı yükle (JSON)".
 * @param {{ depoSecenekleri?: Parameters<typeof kuralSetiDeposuOlustur>[0], git?: (adres: string) => void }} [secenekler]
 */
export function baslat({ depoSecenekleri, git = (adres) => window.location.assign(adres) } = {}) {
  const kuralSetiDeposu = kuralSetiDeposuOlustur(depoSecenekleri);
  const surum = () => kuralSetiDeposu.durum.veri?.guncellenmeTarihi ?? null;
  const kayit = kayitDeposuOlustur(surum);
  const profiller = profilDeposuOlustur(kayit);

  const bilgi = /** @type {HTMLElement} */ (document.getElementById('kural-seti-bilgisi'));
  const devam = /** @type {HTMLAnchorElement} */ (document.getElementById('devam-et'));
  const basla = /** @type {HTMLButtonElement} */ (document.getElementById('hesaplamaya-basla'));
  const yukleDugmesi = /** @type {HTMLButtonElement} */ (document.getElementById('json-yukle'));
  const dosyaGirdisi = /** @type {HTMLInputElement} */ (document.getElementById('json-dosyasi'));
  const yuklemeHatasi = /** @type {HTMLElement} */ (document.getElementById('yukleme-hatasi'));
  const pencere = /** @type {HTMLDialogElement} */ (document.getElementById('basvuru-sil-penceresi'));
  const pencereMetni = /** @type {HTMLElement} */ (document.getElementById('basvuru-sil-metin'));
  const basvurular = /** @type {HTMLElement} */ (document.getElementById('basvurular'));
  const basvuruListesi = /** @type {HTMLElement} */ (document.getElementById('basvuru-listesi'));

  /** @type {ReturnType<typeof profiller.listele>[number]|null} */
  let silinecek = null;

  function dugmeleriGuncelle() {
    const liste = profiller.listele().filter((p) => kayitVarMi(p.durum));
    const varMi = liste.length > 0;
    devam.hidden = !kayitVarMi(kayit.durum);
    basla.textContent = varMi ? 'Yeni başvuru' : 'Hesaplamaya başla';
    basla.classList.toggle('dugme--ana', !varMi);
    basla.classList.toggle('dugme--cerceveli', varMi);
    basvurular.hidden = !varMi;
    basvuruListesi.replaceChildren(...liste.map(basvuruSatiri));
  }

  /** @param {ReturnType<typeof profiller.listele>[number]} p */
  function basvuruSatiri(p) {
    const { kadro, temelAlan } = p.durum.aday;
    const ozet = [
      p.verilenAd && kadro && etiket('kadro', kadro),
      p.verilenAd && temelAlan && etiket('temelAlan', temelAlan),
      `${p.durum.faaliyetler.length} faaliyet`,
      p.etkin && 'son açılan',
    ];
    return el(
      'li',
      { sinif: 'basvuru-listesi__oge' },
      el('div', { sinif: 'basvuru-listesi__metin' }, el('p', { sinif: 'kalin', metin: p.ad }), el('p', { sinif: 'kucuk soluk', metin: ozet.filter(Boolean).join(' · ') })),
      el('button', { type: 'button', sinif: 'dugme dugme--cerceveli dugme--kucuk', 'aria-label': `Aç: ${p.ad}`, metin: 'Aç', onClick: () => gecVeGit(profiller.sec(p.id)) }),
      el('button', { type: 'button', sinif: 'dugme dugme--kucuk', 'aria-label': `Sil: ${p.ad}`, metin: 'Sil', onClick: () => silmeyiSor(p) }),
    );
  }

  /** @param {boolean} oldu */
  function gecVeGit(oldu) {
    if (oldu) git(SIHIRBAZ_ADRESI);
    else hataGoster('Başvuru açılamadı: tarayıcı deposu dolu olabilir. Verilerinizi JSON olarak indirin.');
  }

  /** @param {string} metin */
  function hataGoster(metin) {
    yuklemeHatasi.replaceChildren(uyariKutusu({ tur: 'hata', icerik: metin }));
    yuklemeHatasi.hidden = false;
  }

  /** @param {NonNullable<typeof silinecek>} p */
  function silmeyiSor(p) {
    silinecek = p;
    pencereMetni.textContent =
      `“${p.ad}” başvurusu (${p.durum.faaliyetler.length} faaliyet) bu tarayıcıdan silinir ve geri alınamaz. İsterseniz önce JSON olarak indirin.`;
    pencereAc(pencere);
  }

  // Sihirbaz her açılışta 1. adımdan başlar. Eski başvuru silinmez, "Başvurularım" altında kalır.
  basla.addEventListener('click', () => gecVeGit(profiller.yeni()));
  document.getElementById('once-json-indir')?.addEventListener('click', () => {
    if (silinecek) jsonIndir(silinecek.durum, silinecek.durum.kuralSetiGuncellenme);
  });
  document.getElementById('basvuru-sil-vazgec')?.addEventListener('click', () => pencereKapat(pencere));
  document.getElementById('basvuru-sil-onay')?.addEventListener('click', () => {
    if (silinecek && !profiller.sil(silinecek.id)) hataGoster('Başvuru silinemedi');
    pencereKapat(pencere);
    dugmeleriGuncelle();
  });

  yukleDugmesi.addEventListener('click', () => dosyaGirdisi.click());
  dosyaGirdisi.addEventListener('change', async () => {
    const dosya = dosyaGirdisi.files?.[0];
    dosyaGirdisi.value = '';
    if (!dosya) return;
    try {
      const { uyari } = await jsonYukle(
        {
          // Dosya geçerliyse ayrı bir başvuru olarak eklenir; var olan başvurunun üzerine yazılmaz.
          gonder(eylem) {
            if (!profiller.yeni()) throw new Error('Depoya yazılamadı');
            kayit.gonder(eylem);
          },
        },
        dosya,
        surum(),
      );
      yuklemeHatasi.hidden = true;
      yuklemeHatasi.replaceChildren();
      if (uyari) oturumDeposu.yaz(UYARI_ANAHTARI, uyari);
      else oturumDeposu.sil(UYARI_ANAHTARI);
      git(SIHIRBAZ_ADRESI);
    } catch {
      hataGoster('Dosya okunamadı');
    }
  });

  kayit.abone(dugmeleriGuncelle);
  kayitSenkronla(kayit);
  window.addEventListener('storage', (olay) => {
    if (olay.key === PROFIL_ANAHTARI) dugmeleriGuncelle();
  });
  dugmeleriGuncelle();

  kabuguBagla(kuralSetiDeposu, (veri) => {
    bilgi.textContent = `${veri.ad} · Son güncelleme: ${tarihYaz(veri.guncellenmeTarihi)}`;
  });
  kuralSetiDeposu.dinle();
  const hazir = kuralSetiDeposu.yukle();
  return { kuralSetiDeposu, kayit, hazir };
}

// Tarayıcıda sayfa yüklenince başlar; testler baslat()'ı kendileri çağırır.
if (!(/** @type {any} */ (globalThis).OTOMATIK_BASLATMA_KAPALI)) baslat();
