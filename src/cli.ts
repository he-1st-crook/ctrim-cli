#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import type { Message } from './trim.ts';
import { parseConversation, toJson, toJsonl, trimMessages } from './trim.ts';

const HELP = `Usage: ctrim <chat.json|chat.jsonl> --max-tokens <n> [--jsonl] [--no-system]

Trim a conversation to an approximate token ceiling by dropping oldest messages.
`;

function fail(message: string, code: number): never {
  process.stderr.write(`${message}\n`);
  process.exit(code);
}

function readMaxTokens(value: string | undefined): number {
  if (!value) fail('missing --max-tokens', 2);
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) fail('--max-tokens must be a positive integer', 2);
  return parsed;
}

export function run(argv: string[]): number {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      'max-tokens': { type: 'string' },
      jsonl: { type: 'boolean' },
      'no-system': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (values.help) {
    process.stdout.write(HELP);
    return 0;
  }

  const input = positionals[0];
  if (!input) fail('missing input file', 2);
  if (positionals.length > 1) fail('too many input files', 2);

  const maxTokens = readMaxTokens(values['max-tokens']);
  let raw: string;
  try {
    raw = readFileSync(input, 'utf8');
  } catch {
    fail(`cannot read ${input}`, 1);
  }

  let messages: Message[];
  try {
    messages = parseConversation(raw);
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'invalid conversation';
    fail(detail, 1);
  }

  const result = trimMessages(messages, {
    maxTokens,
    keepSystem: !values['no-system'],
  });

  const output = values.jsonl ? toJsonl(result.messages) : toJson(result.messages);
  process.stdout.write(output);
  process.stderr.write(`kept ${result.messages.length} messages, dropped ${result.dropped}, ~${result.tokens} tokens\n`);
  return 0;
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  const detail = error instanceof Error ? error.message : 'unexpected error';
  fail(detail, 1);
}
