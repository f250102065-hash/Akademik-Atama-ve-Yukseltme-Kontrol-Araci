-- SPDX-License-Identifier: AGPL-3.0-only
-- Copyright (C) 2026 Ramazan Eren Tepe
-- Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
-- =====================================================================
-- Akademik Puan · Kural seti güncellemesi: beyan ayrıntıları
-- Mevcut kurulumlar içindir; yeni kurulumlar db/init dosyalarıyla aynı
-- sonuca ulaşır. Yalnızca kural seti verisini günceller. Tekrar
-- çalıştırılabilir (idempotent): ikinci çalıştırmada hiçbir satır
-- değişmez ve sürüm damgası ilerlemez. Panelde değiştirilmiş sayısal
-- değerler korunur.
--
-- Değişiklikler:
-- 1. Madde 7.2: post-doktorada üniversite türü ve adı aranır.
-- 2. Madde 7.3: projenin kaynağı, adı, ekibi, tarihleri ve adayın rolü
--    aranır; yalnız yürütücü / araştırmacı rolü sayılır.
-- 3. Madde 9d, 10d: tezden üretilen faaliyetler ayrı beyan yerine
--    faaliyetlerdeki "Kendi lisansüstü tezimden" bilgisiyle sayılır; en
--    az biri doktora tezinden olmalıdır. Ayrı beyan koşulu kaldırılır.
--
-- Çalıştırma ve önbelleği silme: KURULUM.md, "Kural seti güncelleme
-- betikleri".
-- =====================================================================
SET NAMES utf8mb4;

SET @ks := (SELECT `id` FROM `kural_setleri` ORDER BY `id` ASC LIMIT 1);
SET @degisen := 0;

-- 1. Post-doktora ayrıntıları.
UPDATE `kosullar`
  SET `parametreler` = JSON_SET(`parametreler`, '$.detaylar', CAST('[{"kod": "POSTDOK_UNIVERSITE_TURU"}, {"kod": "POSTDOK_UNIVERSITE"}]' AS JSON))
  WHERE `kural_seti_id` = @ks AND `tip` = 'BEYAN' AND JSON_UNQUOTE(JSON_EXTRACT(`parametreler`, '$.beyanKodu')) = 'POSTDOK_AY'
    AND JSON_EXTRACT(`parametreler`, '$.detaylar') IS NULL;
SET @degisen := @degisen + ROW_COUNT();

-- 2. Ar-Ge projesi ayrıntıları.
UPDATE `kosullar`
  SET `parametreler` = JSON_SET(`parametreler`, '$.detaylar', CAST('[{"kod": "ARGE_KAYNAK", "izinli": ["TUBITAK", "TUSEB", "AB", "TUB", "BAP_ONCELIKLI"]}, {"kod": "ARGE_PROJE_ADI"}, {"kod": "ARGE_ROL", "izinli": ["yurutucu", "arastirmaci"]}, {"kod": "ARGE_EKIP"}, {"kod": "ARGE_BASLANGIC", "tarih": true}, {"kod": "ARGE_DURUM"}, {"kod": "ARGE_BITIS", "tarih": true, "sonra": "ARGE_BASLANGIC", "kosul": {"beyanKodu": "ARGE_DURUM", "esit": "tamamlandi"}}]' AS JSON))
  WHERE `kural_seti_id` = @ks AND `tip` = 'BEYAN' AND JSON_UNQUOTE(JSON_EXTRACT(`parametreler`, '$.beyanKodu')) = 'ARGE_PROJESI'
    AND JSON_EXTRACT(`parametreler`, '$.detaylar') IS NULL;
SET @degisen := @degisen + ROW_COUNT();

-- 3. Tezden üretilen faaliyetler.
UPDATE `kosullar`
  SET `parametreler` = JSON_SET(`parametreler`, '$.tezden', CAST('true' AS JSON), '$.altSart', CAST('{"adet": 1, "tezTuru": "doktora"}' AS JSON)),
      `aciklama` = REPLACE(`aciklama`, 'A türü, B-1, B-3, D-1 ya da K kapsamında en az iki faaliyet (tezden üretildikleri ayrıca beyan edilir)', 'En az biri doktora tezinden olmak üzere, kendi yüksek lisans ve / veya doktora tezinizden üretilmiş A türü, B-1, B-3, D-1 ya da K kapsamında en az iki faaliyet (faaliyet formunda “Kendi lisansüstü tezimden” işaretlenir)')
  WHERE `id` = 18 AND `kural_seti_id` = @ks AND `madde_no` = '9d' AND JSON_EXTRACT(`parametreler`, '$.tezden') IS NULL;
SET @degisen := @degisen + ROW_COUNT();
UPDATE `kosullar`
  SET `parametreler` = JSON_SET(`parametreler`, '$.tezden', CAST('true' AS JSON), '$.altSart', CAST('{"adet": 1, "tezTuru": "doktora"}' AS JSON)),
      `aciklama` = REPLACE(`aciklama`, 'A türü, B-1, B-3, C-1, C-2, D-1 ya da K kapsamında en az iki faaliyet (tezden üretildikleri ayrıca beyan edilir)', 'En az biri doktora tezinden olmak üzere, kendi yüksek lisans ve / veya doktora tezinizden üretilmiş A türü, B-1, B-3, C-1, C-2, D-1 ya da K kapsamında en az iki faaliyet (faaliyet formunda “Kendi lisansüstü tezimden” işaretlenir)')
  WHERE `id` = 27 AND `kural_seti_id` = @ks AND `madde_no` = '10d' AND JSON_EXTRACT(`parametreler`, '$.tezden') IS NULL;
SET @degisen := @degisen + ROW_COUNT();
DELETE FROM `kosullar`
  WHERE `kural_seti_id` = @ks AND `tip` = 'BEYAN' AND JSON_UNQUOTE(JSON_EXTRACT(`parametreler`, '$.beyanKodu')) = 'TEZDEN_IKI_FAALIYET';
SET @degisen := @degisen + ROW_COUNT();

-- 4. Sürüm damgası: yalnız bir şey değiştiyse ilerler.
UPDATE `kural_setleri` SET `guncelleme_tarihi` = CURRENT_TIMESTAMP(3) WHERE `id` = @ks AND @degisen > 0;
SELECT @degisen AS degisen_satir;
