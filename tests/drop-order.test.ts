import test from 'node:test';
import assert from 'node:assert/strict';
import { trimMessages } from '../src/trim.ts';

test('keeps newest message after trim', () => {
  const messages = [
    { role: 'system' as const, content: 'rules' },
    { role: 'user' as const, content: 'old '.repeat(80) },
    { role: 'assistant' as const, content: 'middle '.repeat(80) },
    { role: 'user' as const, content: 'new' },
  ];
  const result = trimMessages(messages, { maxTokens: 12 });
  assert.equal(result.messages.at(-1)?.content, 'new');
  assert.equal(result.messages[0].role, 'system');
});
