import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sharesContact } from './contact';

test('apanha contactos', () => {
  for (const text of [
    'liga 912345678',
    '912 345 678',
    'tel. 21-123-4567 ou 266.123.456',
    '+55 11 91234-5678',
    '00351 912 345 678',
    'ana.silva@gmail.com',
    'https://wa.me/351912345678',
  ])
    assert.ok(sharesContact(text), text);
});

test('não confunde datas, preços nem moradas', () => {
  for (const text of [
    'Entrada a 01-09-2026 e saída a 30-06-2027',
    '300 € por mês, 2 meses de caução, 12 m2',
    'De 2026 a 2027, rua 25 de Abril 112',
    'Código postal 7000-645 Évora',
    'IBAN fica para depois, renda de 1 250,00 €',
  ])
    assert.ok(!sharesContact(text), text);
});
