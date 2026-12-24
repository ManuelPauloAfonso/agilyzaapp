import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addCustomRule, groupRules, MAX_CUSTOM_RULES, roomRuleLabel, toggleRule } from './rules';

test('seleciona, tira e troca regras contrárias', () => {
  assert.deepEqual(toggleRule([], 'pets'), ['pets']);
  assert.deepEqual(toggleRule(['pets'], 'pets'), []);
  assert.deepEqual(toggleRule(['pets', 'visits'], 'no_pets'), ['visits', 'no_pets']);
});

test('junta uma regra escrita, sem espaços a mais', () => {
  assert.deepEqual(addCustomRule(['pets'], '  Tirar   os sapatos '), ['pets', 'Tirar os sapatos']);
  assert.deepEqual(addCustomRule(['pets'], '   '), ['pets']);
});

test('não repete regras e reconhece as predefinidas', () => {
  assert.deepEqual(addCustomRule(['Tirar os sapatos'], 'tirar os sapatos'), ['Tirar os sapatos']);
  assert.deepEqual(addCustomRule(['smoking'], 'não fumar'), ['no_smoking']);
  assert.deepEqual(addCustomRule(['no_smoking'], 'Não fumar'), ['no_smoking']);
});

test('limita as regras escritas', () => {
  const full = Array.from({ length: MAX_CUSTOM_RULES }, (_, i) => `Regra ${i}`);
  assert.deepEqual(addCustomRule(full, 'Mais uma'), full);
  assert.deepEqual(addCustomRule(full, 'Sem festas'), [...full, 'no_parties']);
});

test('mostra as regras antigas e as escritas', () => {
  assert.equal(roomRuleLabel('smoking'), 'Pode fumar');
  assert.equal(roomRuleLabel('Tirar os sapatos'), 'Tirar os sapatos');
});

test('separa proibições de outras condições', () => {
  assert.deepEqual(groupRules(['pets', 'no_smoking', 'Sem velas', 'clean_common', 'quiet_hours']), {
    prohibitions: ['no_smoking', 'Sem velas', 'quiet_hours'],
    conditions: ['pets', 'clean_common'],
  });
});
