# ctrim-cli

Trim conversation JSON to a token ceiling by dropping oldest turns.

node --experimental-strip-types src/cli.ts chat.json --max-tokens 3000
