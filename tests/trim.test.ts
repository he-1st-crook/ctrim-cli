import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateMessages, parseConversation, toJsonl, trimMessages } from '../src/trim.ts';

test('parses a JSON array', () => {
  const messages = parseConversation('[{"role":"user","content":"hi"}]');
  assert.equal(messages.length, 1);
  assert.equal(messages[0].role, 'user');
});

test('parses JSONL with blank lines', () => {
  const raw = '{"role":"system","content":"be terse"}\n\n{"role":"user","content":"question"}\n';
  const messages = parseConversation(raw);
  assert.deepEqual(messages.map((message) => message.role), ['system', 'user']);
});

test('drops oldest non-system messages', () => {
  const messages = [
    { role: 'system' as const, content: 'rules' },
    { role: 'user' as const, content: 'old '.repeat(40) },
    { role: 'assistant' as const, content: 'old reply '.repeat(40) },
    { role: 'user' as const, content: 'new' },
  ];
  const result = trimMessages(messages, { maxTokens: 20 });
  assert.equal(result.dropped, 2);
  assert.deepEqual(result.messages.map((message) => message.role), ['system', 'user']);
  assert.equal(result.messages[1].content, 'new');
});

test('can drop system messages when asked', () => {
  const messages = [
    { role: 'system' as const, content: 'long rules '.repeat(50) },
    { role: 'user' as const, content: 'short' },
  ];
  const result = trimMessages(messages, { maxTokens: 10, keepSystem: false });
  assert.equal(result.dropped, 1);
  assert.equal(result.messages.length, 1);
  assert.equal(result.messages[0].role, 'user');
});

test('rejects unknown roles', () => {
  assert.throws(() => parseConversation('{"role":"robot","content":"x"}'), /invalid role/);
});

test('jsonl output ends with newline', () => {
  const output = toJsonl([{ role: 'user', content: 'x' }]);
  assert.equal(output.endsWith('\n'), true);
  assert.equal(output.trim().split('\n').length, 1);
});

test('estimates include per-message overhead', () => {
  assert.ok(estimateMessages([{ role: 'user', content: 'hello' }]) > 4);
});
