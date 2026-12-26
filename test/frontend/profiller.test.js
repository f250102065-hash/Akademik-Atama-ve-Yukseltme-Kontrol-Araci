// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Ramazan Eren Tepe
// Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
// Başvuru profilleri: her başvurunun verisi ayrı tutulur.
import { describe, expect, it, vi } from 'vitest';
import { kayitDeposuOlustur } from '../../frontend/js/kayit.js';
import { PROFIL_ANAHTARI, profilDeposuOlustur } from '../../frontend/js/profiller.js';
import { baslat } from '../../frontend/js/sayfalar/hesapla.js';
import { alan, dugme, fetchKur, kayitOku, kayitYaz, sayfaYukle, yaz } from './yardimcilar/ortam.js';

const kur = () => {
  const kayit = kayitDeposuOlustur();
  return { kayit, profiller: profilDeposuOlustur(kayit) };
};
const kadroSec = (kayit, kadro) => kayit.gonder({ tur: 'ADAY_GUNCELLE', alanlar: { kadro, temelAlan: 'MUH' } });
const adlar = (profiller) => profiller.listele().map((p) => p.ad);

describe('profil deposu', () => {
  it('eski kayıt değişmeden ilk profil olur', () => {
    const { kayit, profiller } = kur();
    kadroSec(kayit, 'DOCENT');
    expect(adlar(profiller)).toEqual(['Doçent — Mühendislik']);
    expect(localStorage.getItem(PROFIL_ANAHTARI)).toBeNull();
  });

  it('yeni başvuru öncekini korur; geçişte her başvuru kendi verisiyle döner', () => {
    const { kayit, profiller } = kur();
    kadroSec(kayit, 'DOCENT');
    kayit.gonder({ tur: 'FAALIYET_EKLE', faaliyet: { kod: 'G-1', baslik: 'Atıf' } });
    expect(profiller.yeni()).toBe(true);
    expect(kayit.durum.faaliyetler).toEqual([]);
    kadroSec(kayit, 'PROFESOR');
    const [ilk, ikinci] = profiller.listele();
    profiller.sec(ilk.id);
    expect(kayitOku()).toMatchObject({ aday: { kadro: 'DOCENT' }, faaliyetler: [{ baslik: 'Atıf' }] });
    profiller.sec(ikinci.id);
    expect(kayitOku()).toMatchObject({ aday: { kadro: 'PROFESOR' }, faaliyetler: [] });
    expect(adlar(profiller)).toEqual(['Doçent — Mühendislik', 'Profesör — Mühendislik']);
  });

  it('boş başvuru varken yeni başvuru ikinci boş profil açmaz', () => {
    const { profiller } = kur();
    profiller.yeni();
    profiller.yeni();
    expect(profiller.listele()).toHaveLength(1);
  });

  it('etkin başvuru silinince diğeri açılır; sonuncusu silinince kayıt boşalır', () => {
    const { kayit, profiller } = kur();
    kadroSec(kayit, 'DOCENT');
    profiller.yeni();
    kadroSec(kayit, 'PROFESOR');
    profiller.sil(profiller.listele()[1].id);
    expect(kayit.durum.aday.kadro).toBe('DOCENT');
    profiller.sil(profiller.listele()[0].id);
    expect(kayit.durum.aday.kadro).toBeNull();
    expect(profiller.listele()).toHaveLength(1);
  });

  it('depo doluysa yeni başvuru açılmaz ve veriye dokunulmaz', () => {
    const { kayit, profiller } = kur();
    kadroSec(kayit, 'DOCENT');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
    expect(profiller.yeni()).toBe(false);
    expect(kayit.durum.aday.kadro).toBe('DOCENT');
  });

  it('bozuk profil kaydı etkin hesabı etkilemez', () => {
    const { kayit, profiller } = kur();
    kadroSec(kayit, 'DOCENT');
    for (const ham of ['{bozuk', '5', '{"surum":1,"etkin":"x","profiller":[]}', '{"surum":1,"etkin":"x","profiller":[null,{"id":"y","durum":3}]}']) {
      localStorage.setItem(PROFIL_ANAHTARI, ham);
      expect(adlar(profiller), ham).toEqual(['Doçent — Mühendislik']);
    }
  });
});

describe('sihirbazdaki başvuru çubuğu', () => {
  it('ad verilir, yeni başvuru açılır ve seçimle geri dönülür', async () => {
    kayitYaz({ surum: 1, kuralSetiGuncellenme: null, aday: { kadro: 'DOCENT', temelAlan: 'MUH' }, faaliyetler: [] });
    fetchKur();
    sayfaYukle('hesapla');
    await baslat({ depoSecenekleri: { tekrar: 0 } }).hazir;
    yaz(alan('Başvuru adı'), '2027 bahar');
    expect([...alan('Başvuru').options].map((o) => o.textContent)).toEqual(['2027 bahar']);
    dugme('Yeni başvuru').click();
    expect(dugme('Doçent').getAttribute('aria-pressed')).toBe('false');
    expect(alan('Başvuru adı').value).toBe('');
    dugme('Profesör').click();
    expect([...alan('Başvuru').options].map((o) => o.textContent)).toEqual(['2027 bahar', 'Profesör']);
    yaz(alan('Başvuru'), alan('Başvuru').options[0].value);
    expect(dugme('Doçent').getAttribute('aria-pressed')).toBe('true');
    expect(alan('Başvuru adı').value).toBe('2027 bahar');
  });
});
