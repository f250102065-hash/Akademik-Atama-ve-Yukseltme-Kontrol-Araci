// @ts-check
// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Ramazan Eren Tepe
// Ek şartlar (AGPL-3.0 md. 7): LICENSE-EK-SARTLAR
import { el, kimlikUret } from '../yardimcilar.js';

/**
 * Etiketli tarih girdisi (`YYYY-MM-DD`); boşaltılınca '' bildirir.
 * @param {{ etiketMetni: string, deger: string, zorunlu?: boolean, yardim?: string, onDegis: (deger: string) => void }} p
 */
export function tarihAlani({ etiketMetni, deger, zorunlu = false, yardim, onDegis }) {
  const kimlik = kimlikUret('tarih');
  const girdi = /** @type {HTMLInputElement} */ (
    el('input', {
      id: kimlik,
      type: 'date',
      sinif: 'alan__girdi',
      required: zorunlu,
      'aria-describedby': yardim ? `${kimlik}-yardim` : undefined,
      value: deger ?? '',
    })
  );
  girdi.addEventListener('input', () => onDegis(girdi.value));
  girdi.addEventListener('change', () => onDegis(girdi.value));
  return el(
    'div',
    { sinif: 'alan' },
    el('label', { sinif: 'alan__etiket', for: kimlik }, etiketMetni, zorunlu && el('span', { sinif: 'alan__zorunlu', 'aria-hidden': 'true', metin: ' *' })),
    el('div', { sinif: 'alan__kutu' }, girdi),
    yardim && el('p', { sinif: 'alan__yardim', id: `${kimlik}-yardim`, metin: yardim }),
  );
}
