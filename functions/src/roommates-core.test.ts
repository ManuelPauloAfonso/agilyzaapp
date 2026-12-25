import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  cleanAnswers,
  cleanSuggestion,
  compareHabits,
  comparePeople,
  isSearchable,
  matchesName,
  publicResident,
} from './roommates-core';

test('o perfil público nunca leva nome, foto, contacto nem uid', () => {
  const user = {
    name: 'João Pedro',
    email: 'j@x.pt',
    phone: '912345678',
    nif: '1',
    photoURL: 'x',
    course: 'Economia',
    hobbies: ['music', 'Surf', 'liga 912345678'],
  };
  const resident = publicResident(user, { gender: 'male', age: 18, answers: { tidy: 1 } });
  assert.deepEqual(resident, {
    gender: 'male',
    age: 18,
    occupation: 'student',
    detail: 'Economia',
    hobbies: ['music', 'Surf'],
  });
  assert.equal(publicResident(undefined, { age: 17 }).age, null);
});

test('sugestão do senhorio: só campos previstos e sem contactos', () => {
  assert.deepEqual(cleanSuggestion({ gender: 'x', age: 22, detail: 'a@b.pt', uid: 'z' }), {
    gender: null,
    age: 22,
    occupation: null,
    detail: null,
    hobbies: [],
  });
  assert.equal(cleanSuggestion(null).age, null);
});

test('hábitos: iguais, opostos e meio-termo', () => {
  const mine = { tidy: 0, sleep: 0, visits: 1, night: 2 };
  assert.deepEqual(compareHabits(mine, [{ tidy: 0, sleep: 2, visits: 2 }]), {
    same: ['tidy'],
    adapt: ['sleep'],
  });
  // Basta um residente no extremo oposto.
  assert.deepEqual(compareHabits({ tidy: 0 }, [{ tidy: 0 }, { tidy: 2 }]).adapt, ['tidy']);
  assert.deepEqual(compareHabits(undefined, [{ tidy: 0 }]), { same: [], adapt: [] });
  assert.deepEqual(compareHabits(mine, []), { same: [], adapt: [] });
});

test('match por pessoa: só temas, nunca respostas', () => {
  const house = [
    { key: 'a', answers: { tidy: 0, sleep: 2, x: 1 } },
    { key: 'b', answers: undefined },
  ];
  assert.deepEqual(comparePeople({ tidy: 0, sleep: 0 }, house), [
    { key: 'a', known: true, same: ['tidy'], adapt: ['sleep'] },
    { key: 'b', known: false, same: [], adapt: [] },
  ]);
  assert.deepEqual(cleanAnswers({ tidy: 3, sleep: '1', visits: 2 }), { visits: 2 });
  assert.deepEqual(cleanAnswers(null), {});
});

test('pesquisa por nome sem acentos, pelo início das palavras', () => {
  assert.ok(matchesName('João Pedro Silva', 'joao ped'));
  assert.ok(matchesName('João Pedro Silva', 'SILVA'));
  assert.ok(!matchesName('João Pedro Silva', 'edro'));
  assert.ok(!isSearchable('jo'));
  assert.ok(!isSearchable('  . '));
});
