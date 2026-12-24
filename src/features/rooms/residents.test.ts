import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';

import { addHobby, commonHobbies, hasContact, toggleHobby } from '../hobbies/hobbies';
import {
  commonText,
  draftToResident,
  emptyResidentDraft,
  encodeResidents,
  type Resident,
  residentsLabel,
  residentTitle,
  storedResidentsSchema,
} from './residents';

const person = (p: Partial<Resident> = {}): Resident => ({
  gender: 'female',
  age: 22,
  occupation: 'worker',
  hobbies: [],
  consent: true,
  ...p,
});

test('guardar e ler devolve o mesmo, só com os campos previstos', () => {
  const list = [
    person({ hobbies: ['music', 'Surf'] }),
    person({ gender: null, age: null, occupation: null }),
  ];
  const extra = list.map((r) => ({ ...r, name: 'Ana', uid: 'x' }));
  assert.deepEqual(storedResidentsSchema.parse(encodeResidents(extra)), list);
  assert.ok(!JSON.stringify(encodeResidents(extra)).includes('Ana'));
  assert.deepEqual(storedResidentsSchema.parse(encodeResidents([])), []);
  assert.deepEqual(addHobby([], 'a|b'), ['a b']);
});

test('anúncios antigos, dados estranhos ou sem autorização', () => {
  for (const value of [undefined, null, 'x', [], {}]) {
    assert.deepEqual(storedResidentsSchema.parse(value), []);
  }
  // Um quarto antigo não tem o campo: a leitura do quarto inteiro não pode falhar.
  const room = z.object({ residents: storedResidentsSchema });
  assert.deepEqual(room.parse({}), { residents: [] });
  assert.deepEqual(
    storedResidentsSchema.parse({ ...encodeResidents([person()]), consent: false }),
    [],
  );
  assert.deepEqual(storedResidentsSchema.parse({ genders: ['x'], ages: ['22'], consent: true }), [
    person({ gender: null, age: null, occupation: null }),
  ]);
});

test('título só com o que se sabe', () => {
  assert.equal(residentTitle(person()), 'Mulher · 22 anos');
  assert.equal(residentTitle(person({ age: null })), 'Mulher');
  assert.equal(residentTitle(person({ gender: null })), '22 anos');
  assert.equal(residentTitle(person({ gender: null, age: null })), 'Morador');
  assert.equal(residentsLabel(1), '1 pessoa vive aqui');
  assert.equal(residentsLabel(5), '5 pessoas vivem aqui');
});

test('guardar um morador exige autorização, maioridade e nenhum contacto', () => {
  const draft = { ...emptyResidentDraft(), age: '22', consent: true };
  assert.equal(draftToResident(draft).errors, null);
  assert.ok(draftToResident({ ...draft, consent: false }).errors?.consent);
  assert.ok(draftToResident({ ...draft, age: '17' }).errors?.age);
  assert.ok(draftToResident({ ...draft, age: '' }).errors?.empty);
  assert.ok(draftToResident({ ...draft, occupation: 'Liga 912 345 678' }).errors?.occupation);
  assert.ok(hasContact('ana@x.pt') && !hasContact('Filmes dos anos 80'));
});

test('hobbies: iguais aos predefinidos, repetidos e limite', () => {
  assert.deepEqual(addHobby([], ' musica '), ['music']);
  assert.deepEqual(addHobby(['music'], 'Música'), ['music']);
  assert.deepEqual(addHobby(['Surf'], 'surf'), ['Surf']);
  const ten = Array.from({ length: 10 }, (_, i) => `h${i}`);
  assert.equal(addHobby(ten, 'Surf'), ten);
  assert.equal(toggleHobby(ten, 'music'), ten);
  assert.deepEqual(commonHobbies(['music', 'Surf'], ['surf', 'gym']), ['Surf']);
});

test('o que têm em comum', () => {
  const house = [person({ hobbies: ['music', 'gym'] }), person({ hobbies: ['music', 'reading'] })];
  assert.equal(commonText(['music', 'reading'], house), 'Tens 2 hobbies em comum com esta casa');
  assert.equal(commonText(['music'], house), 'Tens 1 hobby em comum com esta casa');
  assert.equal(commonText(['art'], house), null);
  const students = [...house, person({ occupation: 'Estudante de Direito' })];
  assert.equal(commonText(['art'], students), 'Também vivem estudantes nesta casa');
  assert.match(commonText(['music'], students) ?? '', /e também há estudantes/);
  // Género e idade não contam.
  assert.equal(
    commonText(
      ['music'],
      house.map((r) => ({ ...r, gender: 'male', age: 60 })),
    ),
    commonText(['music'], house),
  );
});
