// @ts-check
// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Ramazan Eren Tepe
// Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
import { etiket } from './hesap/etiketler.js';
import { durumDogrula, kayitVarMi } from './kayit.js';

/**
 * Başvuru profilleri: her başvurunun hesabı ayrı tutulur. Etkin profilin verisi her zamanki kayıttadır
 * (`akademik-puan-kayit`, bkz. kayit.js); diğerlerinin verisi bu anahtarda durur. Böylece profil kullanmayan
 * eski kayıtlar değişmeden ilk profil olur. Hiçbir veri sunucuya gönderilmez.
 */
export const PROFIL_ANAHTARI = 'akademik-puan-profiller';

/**
 * @typedef {{ id: string, ad: string, durum: any|null }} Profil etkin profilde `durum` null'dur
 * @typedef {{ surum: 1, etkin: string, profiller: Profil[] }} ProfilKaydi
 * @typedef {{ durum: any, gonder: (eylem: any) => void, tazele: () => boolean }} KayitDeposu
 */

const ILK = 'ilk';

/** @returns {string} */
const yeniKimlik = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Profil kaydını okur; yoksa ya da bozuksa yalnız etkin kaydı gösteren tek profille başlar. @returns {ProfilKaydi} */
function oku() {
  const bos = /** @type {ProfilKaydi} */ ({ surum: 1, etkin: ILK, profiller: [{ id: ILK, ad: '', durum: null }] });
  try {
    const ham = JSON.parse(localStorage.getItem(PROFIL_ANAHTARI) ?? 'null');
    if (ham?.surum !== 1 || !Array.isArray(ham.profiller)) return bos;
    const profiller = ham.profiller.flatMap((/** @type {any} */ p) => {
      if (typeof p?.id !== 'string') return [];
      const etkin = p.id === ham.etkin;
      const durum = etkin ? null : durumDogrula(p.durum);
      // Etkin olmayan ama verisi okunamayan profil gösterilmez.
      return etkin || durum ? [{ id: p.id, ad: typeof p.ad === 'string' ? p.ad : '', durum }] : [];
    });
    return profiller.some((/** @type {Profil} */ p) => p.id === ham.etkin) ? { surum: 1, etkin: ham.etkin, profiller } : bos;
  } catch {
    return bos;
  }
}

/** @param {ProfilKaydi} kayit @returns {boolean} depo doluysa ya da kapalıysa false */
function yaz(kayit) {
  try {
    localStorage.setItem(PROFIL_ANAHTARI, JSON.stringify(kayit));
    return true;
  } catch {
    return false;
  }
}

/**
 * Profilin verilen adı; ad verilmediyse kadro ve temel alan.
 * @param {string} ad
 * @param {any} durum
 */
export function profilAdi(ad, durum) {
  if (ad.trim() !== '') return ad.trim();
  const { kadro, temelAlan } = durum.aday;
  if (!kadro) return 'Adsız başvuru';
  return [etiket('kadro', kadro), temelAlan && etiket('temelAlan', temelAlan)].filter(Boolean).join(' — ');
}

/**
 * @param {KayitDeposu} kayit etkin profilin kaydı
 */
export function profilDeposuOlustur(kayit) {
  /** Etkin profilin güncel verisini kendi satırına koyar. @param {ProfilKaydi} p */
  const etkiniSakla = (p) => p.profiller.map((x) => (x.id === p.etkin ? { ...x, durum: kayit.durum } : x));

  return {
    /** Bütün profiller, eklenme sırasıyla. */
    listele() {
      const p = oku();
      return p.profiller.map((x) => {
        const durum = x.id === p.etkin ? kayit.durum : x.durum;
        return { id: x.id, verilenAd: x.ad, ad: profilAdi(x.ad, durum), etkin: x.id === p.etkin, durum };
      });
    },

    /**
     * Yeni boş profil açıp etkin yapar; etkin profil zaten boşsa onu kullanır.
     * @returns {boolean} depoya yazılamadıysa false (etkin kayda dokunulmaz)
     */
    yeni() {
      kayit.tazele();
      if (kayitVarMi(kayit.durum)) {
        const p = oku();
        const id = yeniKimlik();
        if (!yaz({ surum: 1, etkin: id, profiller: [...etkiniSakla(p), { id, ad: '', durum: null }] })) return false;
      }
      kayit.gonder({ tur: 'YENI_HESAP' });
      return true;
    },

    /** @param {string} id @returns {boolean} profil bulunamazsa ya da yazılamazsa false */
    sec(id) {
      kayit.tazele();
      const p = oku();
      if (id === p.etkin) return true;
      const hedef = p.profiller.find((x) => x.id === id);
      if (!hedef) return false;
      const profiller = etkiniSakla(p).map((x) => (x.id === id ? { ...x, durum: null } : x));
      if (!yaz({ surum: 1, etkin: id, profiller })) return false;
      kayit.gonder({ tur: 'YUKLE', durum: hedef.durum });
      return true;
    },

    /** @param {string} id @param {string} ad */
    adlandir(id, ad) {
      const p = oku();
      return yaz({ ...p, profiller: p.profiller.map((x) => (x.id === id ? { ...x, ad } : x)) });
    },

    /** Profili siler; etkinse sıradaki profil etkin olur, başka profil yoksa kayıt boşalır. @param {string} id */
    sil(id) {
      kayit.tazele();
      const p = oku();
      const kalan = p.profiller.filter((x) => x.id !== id);
      if (id !== p.etkin) return yaz({ ...p, profiller: kalan });
      const sonraki = kalan[0];
      const yeni = sonraki
        ? { etkin: sonraki.id, profiller: kalan.map((x) => (x === sonraki ? { ...x, durum: null } : x)) }
        : { etkin: ILK, profiller: [{ id: ILK, ad: '', durum: null }] };
      if (!yaz({ surum: 1, ...yeni })) return false;
      kayit.gonder(sonraki ? { tur: 'YUKLE', durum: sonraki.durum } : { tur: 'SIFIRLA' });
      return true;
    },
  };
}
