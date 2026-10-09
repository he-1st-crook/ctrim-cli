# ctrim-cli

Conversation dumps get long fast. This CLI drops the oldest non-system messages until the transcript fits under an approximate token ceiling.

## Behavior
- Reads a JSON array or one message per JSONL line.
- Keeps system messages by default; `--no-system` lets them be dropped too.
- Estimates tokens from character and word counts, not a model tokenizer.
- Writes a JSON array by default; `--jsonl` writes one message per line.
- Keeps the original message order.
- Exits 2 on bad arguments, 1 on file or parse errors.

## Usage
```sh
node --experimental-strip-types src/cli.ts chat.json --max-tokens 3000
node --experimental-strip-types src/cli.ts chat.jsonl --max-tokens 1200 --jsonl > trimmed.jsonl
```

## Input
Each message needs a string `role` and string `content`. Valid roles are system, user, assistant, and tool. JSONL files can include blank lines; they are skipped.

## Caveats
- The estimate is rough for code-heavy or non-English messages.
- Trimming is message-level, not paired turn-level.
- Tool output is a normal message and can be dropped.
- No stdin streaming yet; pass a file path.

## Tests
```sh
npm test
```
