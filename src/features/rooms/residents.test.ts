import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';

import { addHobby, commonHobbies, hasContact, toggleHobby } from '../hobbies/hobbies';
import {
  draftToResident,
  emptyResidentDraft,
  encodeResidents,
  inCommon,
  linkedResidentSchema,
  newResidentKey,
  occupationText,
  type Resident,
  residentsLabel,
  residentTitle,
  residentToDraft,
  storedResidentsSchema,
} from './residents';
import { canHaveResidents } from './schemas';

const person = (p: Partial<Resident> = {}): Resident => ({
  key: null,
  gender: 'female',
  age: 22,
  occupation: 'worker',
  detail: null,
  hobbies: [],
  consent: true,
  ...p,
});

test('guardar e ler devolve o mesmo, só com os campos previstos', () => {
  const list = [
    person({ key: 'a1b2c3d4', hobbies: ['music', 'Surf'], detail: 'Enfermeira' }),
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
  assert.equal(residentTitle(person({ gender: null, age: null })), 'Residente');
  assert.equal(residentsLabel(1), '1 pessoa vive aqui');
  assert.equal(residentsLabel(5), '5 pessoas vivem aqui');
});

test('guardar um morador exige autorização, maioridade e nenhum contacto', () => {
  const draft = { ...emptyResidentDraft(), age: '22', consent: true };
  assert.equal(draftToResident(draft).errors, null);
  assert.ok(draftToResident({ ...draft, consent: false }).errors?.consent);
  assert.ok(draftToResident({ ...draft, age: '17' }).errors?.age);
  assert.ok(draftToResident({ ...draft, age: '' }).errors?.empty);
  assert.ok(draftToResident({ ...draft, detail: 'Liga 912 345 678' }).errors?.detail);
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

test('ocupação com curso ou profissão', () => {
  const text = (occupation: string | null, detail: string | null) =>
    occupationText(person({ occupation, detail }));
  assert.equal(text('student', 'Economia'), 'Estudante de Economia');
  assert.equal(text('worker', 'Enfermeira'), 'Enfermeira');
  assert.equal(text('working_student', 'Direito'), 'Trabalhador-estudante · Direito');
  assert.equal(text('Enfermeiro', null), 'Enfermeiro');
  assert.equal(text(null, null), null);
  // Profissões escritas antes de haver `detail`.
  const draft = residentToDraft(person({ occupation: 'Enfermeiro' }));
  assert.deepEqual([draft.occupation, draft.detail], ['worker', 'Enfermeiro']);
});

test('residente com conta: campos estranhos ficam vazios e os outros não passam', () => {
  assert.deepEqual(linkedResidentSchema.parse({ gender: 'x', age: 19, name: 'Ana' }), {
    key: null,
    gender: null,
    age: 19,
    occupation: null,
    detail: null,
    hobbies: [],
    consent: true,
  });
});

test('o que têm em comum, pessoa a pessoa', () => {
  const student = person({ occupation: 'student', detail: 'Economia', hobbies: ['reading'] });
  assert.deepEqual(inCommon({ hobbies: ['music', 'art'] }, person({ hobbies: ['music', 'gym'] })), {
    hobbies: ['music'],
    points: [],
  });
  const same = inCommon({ hobbies: ['reading'], course: 'economia ' }, student);
  assert.deepEqual(same, { hobbies: ['reading'], points: ['Estuda o mesmo que tu'] });
  assert.deepEqual(inCommon({ hobbies: [], course: 'Direito' }, student).points, ['Também estuda']);
  // Género e idade não contam.
  assert.deepEqual(inCommon({ hobbies: [] }, person()), { hobbies: [], points: [] });
});

test('chave de um residente: ao acaso e aceite pelas regras', () => {
  const keys = Array.from({ length: 200 }, newResidentKey);
  assert.ok(keys.every((key) => /^[a-z0-9]{8}$/.test(key)));
  assert.equal(new Set(keys).size, 200);
});

test('só há residentes com 2 quartos ou mais', () => {
  assert.equal(canHaveResidents({ houseRooms: 1 }), false);
  assert.equal(canHaveResidents({ houseRooms: 2 }), true);
  // Anúncios antigos, sem o número: continuam a mostrar quem lá estiver.
  assert.equal(canHaveResidents({ houseRooms: null }), true);
});
