-- SPDX-License-Identifier: AGPL-3.0-only
-- Copyright (C) 2026 Ramazan Eren Tepe
-- Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
-- =====================================================================
-- Akademik Puan · Kural seti güncellemesi: yabancı dil sınavları
-- Mevcut kurulumlar içindir; yeni kurulumlar db/init dosyalarıyla aynı
-- sonuca ulaşır. adminler tablosuna dokunmaz. Tekrar çalıştırılabilir
-- (idempotent): ikinci çalıştırmada hiçbir satır değişmez ve sürüm
-- damgası ilerlemez.
--
-- ÖNCE bu betik çalıştırılır, SONRA uygulama güncellenir: yeni sürüm bu
-- tabloları okur; eski sürüm ise eklenen tabloları ve parametreyi yok sayar.
--
-- Değişiklikler (Madde 2.6; 9h, 10h, 11i, 12i, 13g, 14g):
-- 1. dil_sinavlari ve dil_sinavi_denklikleri tabloları.
-- 2. Sınavlar: KPDS, ÜDS, YDS, e-YDS ve eşdeğer kabul edilenler; hepsi
--    sınav tarihinden itibaren 5 yıl geçerlidir.
-- 3. Denklikler: ÖSYM Uluslararası Yabancı Dil Sınavları Eşdeğerlikler
--    Dokümanı (11.03.2025), Tablo 1-15.
-- 4. Dil koşulları sınav türü, tarihi ve denkliğiyle değerlendirilir.
--
-- Çalıştırma ve önbelleği silme: KURULUM.md, "Kural seti güncelleme
-- betikleri".
-- =====================================================================
SET NAMES utf8mb4;

SET @ks := (SELECT `id` FROM `kural_setleri` ORDER BY `id` ASC LIMIT 1);
SET @degisen := 0;

-- 1. Tablolar.
CREATE TABLE IF NOT EXISTS `dil_sinavlari` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `kural_seti_id` INTEGER UNSIGNED NOT NULL,
    `kod` VARCHAR(30) NOT NULL,
    `ad` VARCHAR(100) NOT NULL,
    `dil` VARCHAR(30) NULL,
    `giris` ENUM('PUAN', 'DUZEY') NOT NULL,
    `ust_puan` DECIMAL(6, 2) NULL,
    `gecerlilik_yil` SMALLINT NOT NULL DEFAULT 5,
    `sira` SMALLINT NOT NULL,

    UNIQUE INDEX `dil_sinavlari_kural_seti_id_kod_key`(`kural_seti_id`, `kod`),
    PRIMARY KEY (`id`),
    CONSTRAINT `dil_sinavlari_kural_seti_id_fkey` FOREIGN KEY (`kural_seti_id`) REFERENCES `kural_setleri`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_turkish_ci;

CREATE TABLE IF NOT EXISTS `dil_sinavi_denklikleri` (
    `id` INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
    `dil_sinavi_id` INTEGER UNSIGNED NOT NULL,
    `kod` VARCHAR(30) NOT NULL,
    `etiket` VARCHAR(100) NOT NULL,
    `alt_sinir` DECIMAL(6, 2) NULL,
    `puan` DECIMAL(5, 2) NOT NULL,
    `sira` SMALLINT NOT NULL,

    UNIQUE INDEX `dil_sinavi_denklikleri_dil_sinavi_id_kod_key`(`dil_sinavi_id`, `kod`),
    PRIMARY KEY (`id`),
    CONSTRAINT `dil_sinavi_denklikleri_dil_sinavi_id_fkey` FOREIGN KEY (`dil_sinavi_id`) REFERENCES `dil_sinavlari`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_turkish_ci;

-- 2. Sınavlar (var olan satıra dokunulmaz).
INSERT INTO `dil_sinavlari` (`kural_seti_id`, `kod`, `ad`, `dil`, `giris`, `ust_puan`, `gecerlilik_yil`, `sira`) VALUES
  (@ks, 'YDS', 'YDS', NULL, 'PUAN', 100.00, 5, 1),
  (@ks, 'E_YDS', 'e-YDS', NULL, 'PUAN', 100.00, 5, 2),
  (@ks, 'KPDS', 'KPDS', NULL, 'PUAN', 100.00, 5, 3),
  (@ks, 'UDS', 'ÜDS', NULL, 'PUAN', 100.00, 5, 4),
  (@ks, 'CAMBRIDGE_C2', 'Cambridge C2 Proficiency', 'İngilizce', 'DUZEY', NULL, 5, 5),
  (@ks, 'CAMBRIDGE_C1', 'Cambridge C1 Advanced', 'İngilizce', 'DUZEY', NULL, 5, 6),
  (@ks, 'LINGUASKILL', 'Cambridge Linguaskill General', 'İngilizce', 'PUAN', 230.00, 5, 7),
  (@ks, 'TOEFL_IBT', 'TOEFL iBT', 'İngilizce', 'PUAN', 120.00, 5, 8),
  (@ks, 'PTE_ACADEMIC', 'PTE Academic', 'İngilizce', 'PUAN', 90.00, 5, 9),
  (@ks, 'OXFORD_ADVANCED', 'Oxford Test of English Advanced', 'İngilizce', 'PUAN', 170.00, 5, 10),
  (@ks, 'OXFORD', 'Oxford Test of English', 'İngilizce', 'PUAN', 140.00, 5, 11),
  (@ks, 'TESTDAF', 'TestDaF', 'Almanca', 'DUZEY', NULL, 5, 12),
  (@ks, 'DSD_II', 'DSD II (Deutsches Sprachdiplom Stufe II)', 'Almanca', 'DUZEY', NULL, 5, 13),
  (@ks, 'TELC', 'TELC Deutsch', 'Almanca', 'DUZEY', NULL, 5, 14),
  (@ks, 'GOETHE', 'Goethe Institut (Goethe-Zertifikat)', 'Almanca', 'DUZEY', NULL, 5, 15),
  (@ks, 'DELF_DALF', 'DELF & DALF', 'Fransızca', 'DUZEY', NULL, 5, 16),
  (@ks, 'CELI', 'CELI', 'İtalyanca', 'DUZEY', NULL, 5, 17),
  (@ks, 'DELE', 'DELE', 'İspanyolca', 'DUZEY', NULL, 5, 18),
  (@ks, 'TORFL', 'TORFL', 'Rusça', 'DUZEY', NULL, 5, 19)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavlari`.`kod`;
SET @degisen := @degisen + ROW_COUNT();

-- 3. Denklikler (var olan satıra dokunulmaz).
-- Tablo 1. Cambridge C2 Proficiency
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'CAMBRIDGE_C2');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, 'A', 'A', NULL, 100.00, 1),
  (@sinav, 'B', 'B', NULL, 90.00, 2),
  (@sinav, 'C', 'C', NULL, 80.00, 3)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 2. Cambridge C1 Advanced
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'CAMBRIDGE_C1');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, 'A', 'A', NULL, 80.00, 1),
  (@sinav, 'B', 'B', NULL, 70.00, 2),
  (@sinav, 'C', 'C', NULL, 60.00, 3)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 3. Cambridge Linguaskill General
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'LINGUASKILL');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, '229', '229-230', 229.00, 100.00, 1),
  (@sinav, '222', '222-228', 222.00, 97.00, 2),
  (@sinav, '215', '215-221', 215.00, 93.00, 3),
  (@sinav, '208', '208-214', 208.00, 90.00, 4),
  (@sinav, '201', '201-207', 201.00, 87.00, 5),
  (@sinav, '194', '194-200', 194.00, 84.00, 6),
  (@sinav, '187', '187-193', 187.00, 81.00, 7),
  (@sinav, '181', '181-186', 181.00, 79.00, 8),
  (@sinav, '174', '174-180', 174.00, 76.00, 9),
  (@sinav, '167', '167-173', 167.00, 73.00, 10),
  (@sinav, '160', '160-166', 160.00, 70.00, 11),
  (@sinav, '153', '153-159', 153.00, 67.00, 12),
  (@sinav, '146', '146-152', 146.00, 63.00, 13),
  (@sinav, '140', '140-145', 140.00, 61.00, 14)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 4. TOEFL iBT
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'TOEFL_IBT');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, '120', '120', 120.00, 100.00, 1),
  (@sinav, '114', '114', 114.00, 95.00, 2),
  (@sinav, '108', '108', 108.00, 90.00, 3),
  (@sinav, '102', '102', 102.00, 85.00, 4),
  (@sinav, '96', '96', 96.00, 80.00, 5),
  (@sinav, '90', '90', 90.00, 75.00, 6),
  (@sinav, '84', '84', 84.00, 70.00, 7),
  (@sinav, '78', '78', 78.00, 65.00, 8),
  (@sinav, '72', '72', 72.00, 60.00, 9),
  (@sinav, '66', '66', 66.00, 55.00, 10),
  (@sinav, '60', '60', 60.00, 50.00, 11),
  (@sinav, '54', '54', 54.00, 45.00, 12),
  (@sinav, '48', '48', 48.00, 40.00, 13)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 5. PTE Academic
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'PTE_ACADEMIC');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, '90', '90', 90.00, 100.00, 1),
  (@sinav, '87', '87', 87.00, 95.00, 2),
  (@sinav, '84', '84', 84.00, 90.00, 3),
  (@sinav, '81', '81', 81.00, 85.00, 4),
  (@sinav, '78', '78', 78.00, 80.00, 5),
  (@sinav, '75', '75', 75.00, 75.00, 6),
  (@sinav, '71', '71', 71.00, 70.00, 7),
  (@sinav, '67', '67', 67.00, 65.00, 8),
  (@sinav, '55', '55', 55.00, 60.00, 9),
  (@sinav, '50', '50', 50.00, 55.00, 10),
  (@sinav, '45', '45', 45.00, 50.00, 11),
  (@sinav, '38', '38', 38.00, 45.00, 12),
  (@sinav, '30', '30', 30.00, 40.00, 13)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 6. Oxford Test of English Advanced
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'OXFORD_ADVANCED');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, '169', '169-170', 169.00, 100.00, 1),
  (@sinav, '166', '166-168', 166.00, 97.00, 2),
  (@sinav, '161', '161-165', 161.00, 94.00, 3),
  (@sinav, '156', '156-160', 156.00, 91.00, 4),
  (@sinav, '151', '151-155', 151.00, 88.00, 5),
  (@sinav, '146', '146-150', 146.00, 85.00, 6),
  (@sinav, '141', '141-145', 141.00, 82.00, 7),
  (@sinav, '136', '136-140', 136.00, 79.00, 8),
  (@sinav, '131', '131-135', 131.00, 76.00, 9),
  (@sinav, '126', '126-130', 126.00, 73.00, 10),
  (@sinav, '121', '121-125', 121.00, 70.00, 11),
  (@sinav, '116', '116-120', 116.00, 67.00, 12),
  (@sinav, '111', '111-115', 111.00, 64.00, 13)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 7. Oxford Test of English
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'OXFORD');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, '136', '136-140', 136.00, 79.00, 1),
  (@sinav, '131', '131-135', 131.00, 76.00, 2),
  (@sinav, '126', '126-130', 126.00, 73.00, 3),
  (@sinav, '121', '121-125', 121.00, 70.00, 4),
  (@sinav, '116', '116-120', 116.00, 67.00, 5),
  (@sinav, '111', '111-115', 111.00, 64.00, 6),
  (@sinav, '106', '106-110', 106.00, 61.00, 7),
  (@sinav, '101', '101-105', 101.00, 58.00, 8),
  (@sinav, '96', '96-100', 96.00, 55.00, 9),
  (@sinav, '91', '91-95', 91.00, 52.00, 10),
  (@sinav, '86', '86-90', 86.00, 49.00, 11),
  (@sinav, '81', '81-85', 81.00, 46.00, 12)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 8. TestDaF
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'TESTDAF');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, 'TDN_5', 'TDN 5', NULL, 85.00, 1),
  (@sinav, 'TDN_4', 'TDN 4', NULL, 80.00, 2),
  (@sinav, 'TDN_3', 'TDN 3', NULL, 75.00, 3)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 9. DSD II (Deutsches Sprachdiplom Stufe II)
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'DSD_II');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, 'C1', 'C1', NULL, 80.00, 1),
  (@sinav, 'B2', 'B2', NULL, 60.00, 2)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 10. TELC Deutsch
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'TELC');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, 'C2_SEHR_GUT', 'C2 · Sehr Gut', NULL, 100.00, 1),
  (@sinav, 'C2_GUT', 'C2 · Gut', NULL, 95.00, 2),
  (@sinav, 'C2_BEFRIEDIGEND', 'C2 · Befriedigend', NULL, 90.00, 3),
  (@sinav, 'C2_AUSREICHEND', 'C2 · Ausreichend', NULL, 85.00, 4),
  (@sinav, 'C1_SEHR_GUT', 'C1 · Sehr Gut', NULL, 80.00, 5),
  (@sinav, 'C1_GUT', 'C1 · Gut', NULL, 75.00, 6),
  (@sinav, 'C1_BEFRIEDIGEND', 'C1 · Befriedigend', NULL, 70.00, 7),
  (@sinav, 'C1_AUSREICHEND', 'C1 · Ausreichend', NULL, 65.00, 8),
  (@sinav, 'B2_SEHR_GUT', 'B2 · Sehr Gut', NULL, 60.00, 9),
  (@sinav, 'B2_GUT', 'B2 · Gut', NULL, 55.00, 10),
  (@sinav, 'B2_BEFRIEDIGEND', 'B2 · Befriedigend', NULL, 50.00, 11),
  (@sinav, 'B2_AUSREICHEND', 'B2 · Ausreichend', NULL, 45.00, 12)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 11. Goethe Institut (Goethe-Zertifikat)
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'GOETHE');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, 'C2_SEHR_GUT', 'C2 · Sehr Gut (90-100)', NULL, 100.00, 1),
  (@sinav, 'C2_GUT', 'C2 · Gut (80-89)', NULL, 95.00, 2),
  (@sinav, 'C2_BEFRIEDIGEND', 'C2 · Befriedigend (70-79)', NULL, 90.00, 3),
  (@sinav, 'C2_AUSREICHEND', 'C2 · Ausreichend (60-69)', NULL, 85.00, 4),
  (@sinav, 'C1_SEHR_GUT', 'C1 · Sehr Gut (90-100)', NULL, 80.00, 5),
  (@sinav, 'C1_GUT', 'C1 · Gut (80-89)', NULL, 75.00, 6),
  (@sinav, 'C1_BEFRIEDIGEND', 'C1 · Befriedigend (70-79)', NULL, 70.00, 7),
  (@sinav, 'C1_AUSREICHEND', 'C1 · Ausreichend (60-69)', NULL, 65.00, 8),
  (@sinav, 'B2_SEHR_GUT', 'B2 · Sehr Gut (90-100)', NULL, 60.00, 9),
  (@sinav, 'B2_GUT', 'B2 · Gut (80-89)', NULL, 55.00, 10),
  (@sinav, 'B2_BEFRIEDIGEND', 'B2 · Befriedigend (70-79)', NULL, 50.00, 11),
  (@sinav, 'B2_AUSREICHEND', 'B2 · Ausreichend (60-69)', NULL, 45.00, 12)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 12. DELF & DALF
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'DELF_DALF');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, 'DALF_C2', 'DALF C2', NULL, 100.00, 1),
  (@sinav, 'DALF_C1', 'DALF C1', NULL, 80.00, 2),
  (@sinav, 'DELF_B2', 'DELF B2', NULL, 60.00, 3)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 13. CELI
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'CELI');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, 'CELI_5', 'CELI 5', NULL, 100.00, 1),
  (@sinav, 'CELI_4', 'CELI 4', NULL, 80.00, 2),
  (@sinav, 'CELI_3', 'CELI 3', NULL, 60.00, 3)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 14. DELE
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'DELE');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, 'C2', 'Nivel C2', NULL, 100.00, 1),
  (@sinav, 'C1', 'Nivel C1', NULL, 80.00, 2),
  (@sinav, 'B2', 'Nivel B2', NULL, 60.00, 3)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();
-- Tablo 15. TORFL
SET @sinav := (SELECT `id` FROM `dil_sinavlari` WHERE `kural_seti_id` = @ks AND `kod` = 'TORFL');
INSERT INTO `dil_sinavi_denklikleri` (`dil_sinavi_id`, `kod`, `etiket`, `alt_sinir`, `puan`, `sira`) VALUES
  (@sinav, 'L4_93', 'Level 4 · 93-100', NULL, 100.00, 1),
  (@sinav, 'L4_84', 'Level 4 · 84-92', NULL, 95.00, 2),
  (@sinav, 'L4_75', 'Level 4 · 75-83', NULL, 90.00, 3),
  (@sinav, 'L4_66', 'Level 4 · 66-74', NULL, 85.00, 4),
  (@sinav, 'L3_93', 'Level 3 · 93-100', NULL, 80.00, 5),
  (@sinav, 'L3_84', 'Level 3 · 84-92', NULL, 75.00, 6),
  (@sinav, 'L3_75', 'Level 3 · 75-83', NULL, 70.00, 7),
  (@sinav, 'L3_66', 'Level 3 · 66-74', NULL, 65.00, 8),
  (@sinav, 'L2_93', 'Level 2 · 93-100', NULL, 60.00, 9),
  (@sinav, 'L2_84', 'Level 2 · 84-92', NULL, 55.00, 10),
  (@sinav, 'L2_75', 'Level 2 · 75-83', NULL, 50.00, 11),
  (@sinav, 'L2_66', 'Level 2 · 66-74', NULL, 45.00, 12)
  ON DUPLICATE KEY UPDATE `kod` = `dil_sinavi_denklikleri`.`kod`;
SET @degisen := @degisen + ROW_COUNT();

-- 4. Dil koşulları.
UPDATE `kosullar`
  SET `parametreler` = JSON_SET(`parametreler`, '$.dilSinavi', CAST('true' AS JSON))
  WHERE `kural_seti_id` = @ks AND `tip` = 'BEYAN' AND JSON_UNQUOTE(JSON_EXTRACT(`parametreler`, '$.beyanKodu')) = 'DIL_PUANI'
    AND JSON_EXTRACT(`parametreler`, '$.dilSinavi') IS NULL;
SET @degisen := @degisen + ROW_COUNT();

-- 5. Sürüm damgası: yalnız bir şey değiştiyse ilerler.
UPDATE `kural_setleri` SET `guncelleme_tarihi` = CURRENT_TIMESTAMP(3) WHERE `id` = @ks AND @degisen > 0;
SELECT @degisen AS degisen_satir;
