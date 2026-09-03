export type MessageRole = 'system' | 'user' | 'assistant' | 'tool';

export interface Message {
  role: MessageRole;
  content: string;
}

export interface TrimOptions {
  maxTokens: number;
  keepSystem?: boolean;
}

export interface TrimResult {
  messages: Message[];
  dropped: number;
  tokens: number;
}

const ROLES: MessageRole[] = ['system', 'user', 'assistant', 'tool'];

export function estimateTokens(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(text.length / 4), words);
}

export function estimateMessages(messages: Message[]): number {
  return messages.reduce((total, message) => total + estimateTokens(message.content) + 4, 0);
}

function asMessage(value: unknown, index: number): Message {
  if (typeof value !== 'object' || value === null) {
    throw new Error(`message ${index + 1} must be an object`);
  }
  const record = value as Record<string, unknown>;
  if (typeof record.role !== 'string' || !ROLES.includes(record.role as MessageRole)) {
    throw new Error(`message ${index + 1} has invalid role`);
  }
  if (typeof record.content !== 'string') {
    throw new Error(`message ${index + 1} must have string content`);
  }
  return { role: record.role as MessageRole, content: record.content };
}

export function parseConversation(raw: string): Message[] {
  const text = raw.trim();
  if (!text) return [];

  if (text.startsWith('[')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('conversation is not valid JSON');
    }
    if (!Array.isArray(parsed)) throw new Error('conversation JSON must be an array');
    return parsed.map((item, index) => asMessage(item, index));
  }

  const messages: Message[] = [];
  text.split(/\r?\n/).forEach((line, lineIndex) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error(`invalid JSONL at line ${lineIndex + 1}`);
    }
    messages.push(asMessage(parsed, messages.length));
  });
  return messages;
}

export function trimMessages(messages: Message[], options: TrimOptions): TrimResult {
  const maxTokens = Math.floor(options.maxTokens);
  if (!Number.isFinite(maxTokens) || maxTokens <= 0) {
    throw new Error('maxTokens must be a positive integer');
  }
  const keepSystem = options.keepSystem ?? true;
  const kept = messages.map((message) => ({ ...message }));
  let dropped = 0;

  while (estimateMessages(kept) > maxTokens) {
    const index = kept.findIndex((message) => !(keepSystem && message.role === 'system'));
    if (index === -1) break;
    kept.splice(index, 1);
    dropped += 1;
  }

  return { messages: kept, dropped, tokens: estimateMessages(kept) };
}

export function toJson(messages: Message[]): string {
  return `${JSON.stringify(messages, null, 2)}\n`;
}

export function toJsonl(messages: Message[]): string {
  if (messages.length === 0) return '';
  return `${messages.map((message) => JSON.stringify(message)).join('\n')}\n`;
}
