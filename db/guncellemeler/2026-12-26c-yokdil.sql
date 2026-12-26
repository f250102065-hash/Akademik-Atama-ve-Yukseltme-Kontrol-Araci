-- SPDX-License-Identifier: AGPL-3.0-only
-- Copyright (C) 2026 Ramazan Eren Tepe
-- Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
-- =====================================================================
-- Akademik Puan · Kural seti güncellemesi: YÖKDİL
-- Mevcut kurulumlar içindir; 2026-12-26-yabanci-dil-sinavlari.sql
-- betiğinden sonra çalıştırılır. Tekrar çalıştırılabilir (idempotent):
-- ikinci çalıştırmada hiçbir satır değişmez ve sürüm damgası ilerlemez.
--
-- YÖKDİL, Madde 2.6'daki merkezi yabancı dil sınavları arasına eklenir:
-- puanı doğrudan sayılır, sınav tarihinden itibaren 5 yıl geçerlidir.
-- ÖSYM Eşdeğerlikler Dokümanı'nda yer almaz; listeye ayrıca eklenmiştir.
--
-- Çalıştırma ve önbelleği silme: KURULUM.md, "Kural seti güncelleme
-- betikleri".
-- =====================================================================
SET NAMES utf8mb4;

SET @ks := (SELECT `id` FROM `kural_setleri` ORDER BY `id` ASC LIMIT 1);

INSERT INTO `dil_sinavlari` (`kural_seti_id`, `kod`, `ad`, `dil`, `giris`, `ust_puan`, `gecerlilik_yil`, `sira`) VALUES
  (@ks, 'YOKDIL', 'YÖKDİL', NULL, 'PUAN', 100.00, 5, 20)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavlari`.`kod`;
SET @degisen := ROW_COUNT();

-- Sürüm damgası: yalnız bir şey değiştiyse ilerler.
UPDATE `kural_setleri` SET `guncelleme_tarihi` = CURRENT_TIMESTAMP(3) WHERE `id` = @ks AND @degisen > 0;
SELECT @degisen AS degisen_satir;
