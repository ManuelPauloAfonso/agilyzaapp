import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import ts from 'typescript';

import {
  DATES_TAKEN_REASON,
  MATCH_MESSAGE,
  ROOM_REMOVED_REASON,
  systemMessageText,
} from '../features/conversations/system-messages';
import { en } from './en';
import { pickLanguage, setLanguage, t } from './index';

const ROOT = join(__dirname, '..', '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

const sources = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !entry.name.includes('.test.') ? [path] : [];
  });

/** Todos os textos passados a `t()` no código. */
function usedTexts(): Map<string, string> {
  const texts = new Map<string, string>();
  for (const path of sources('src')) {
    const file = ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true);
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node) && node.expression.getText() === 't') {
        const [text] = node.arguments;
        if (text && ts.isStringLiteralLike(text)) texts.set(text.text, path);
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  return texts;
}

const vars = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

afterEach(() => setLanguage('pt'));

test('todos os textos da app têm tradução em inglês', () => {
  const used = usedTexts();
  assert.ok(used.size > 500);
  assert.deepEqual(
    [...used].filter(([text]) => !en[text]).map(([text, path]) => `${path}: ${text}`),
    [],
  );
});

test('as traduções têm os mesmos dados', () => {
  for (const [pt, text] of Object.entries(en)) assert.deepEqual(vars(text), vars(pt), pt);
});

test('os textos do servidor mostrados na app têm tradução', () => {
  const server = ['match', 'visits', 'callable'].map((f) => read(`functions/src/${f}.ts`)).join();
  const errors = [...server.matchAll(/(?:fail|HttpsError)\(\s*'[a-z-]+',\s*'([^']+)'/g)];
  assert.ok(errors.length >= 14);
  for (const [, text] of errors) assert.ok(en[text], text);
  assert.ok(read('functions/src/match-text.ts').includes(MATCH_MESSAGE));
  assert.ok(read('functions/src/inbox-text.ts').includes(DATES_TAKEN_REASON));
  assert.ok(read('functions/src/inbox-text.ts').includes(ROOM_REMOVED_REASON));
  assert.ok(en[ROOM_REMOVED_REASON]);
});

test('só os telemóveis em português veem português', () => {
  assert.equal(pickLanguage('pt'), 'pt');
  assert.equal(pickLanguage('en'), 'en');
  assert.equal(pickLanguage('fr'), 'en');
  assert.equal(pickLanguage(undefined), 'en');
});

test('traduz e preenche os dados', () => {
  assert.equal(t('Olá, {{firstName}}', { firstName: 'Ana' }), 'Olá, Ana');
  setLanguage('en');
  assert.equal(t('Olá, {{firstName}}', { firstName: 'Ana' }), 'Hi, Ana');
  assert.equal(t('Texto sem tradução'), 'Texto sem tradução');
});

test('mensagens de sistema guardadas em português aparecem em inglês', () => {
  const visit = '✅ Proposta aceite. Visita marcada para sábado, 26 de dezembro, às 15:00.';
  assert.equal(systemMessageText(visit), visit);
  setLanguage('en');
  assert.equal(
    systemMessageText(visit),
    '✅ Request accepted. Viewing booked for Saturday 26 December at 15:00.',
  );
  assert.equal(
    systemMessageText('📅 Nova data da visita: terça-feira, 2 de março, às 09:30.'),
    '📅 New viewing date: Tuesday 2 March at 09:30.',
  );
  assert.equal(systemMessageText('Proposta recusada: Outro'), 'Request declined: Outro');
  assert.equal(
    systemMessageText('✅ Perfil aceite: entrada a 01/02/2027 (6 meses)'),
    '✅ Profile accepted: moving in 01/02/2027 (6 months)',
  );
  assert.ok(systemMessageText(MATCH_MESSAGE).startsWith("🎉 It's a match!"));
  // O que as pessoas escrevem não se traduz.
  assert.equal(systemMessageText('Olá!'), 'Olá!');
});
