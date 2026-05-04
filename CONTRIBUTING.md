# Contributing

Thanks for considering a contribution. This is a teaching repo — its job is to stay small and readable. PRs that bloat the codebase or add framework-like abstractions will be politely declined.

## What we accept

- Bug fixes (parse errors, schema validation, race conditions)
- Better prompts that produce more reliable JSON output
- Translations beyond ES/EN (PRs welcome for PT-BR, FR, etc.)
- Examples that teach a new pattern (e.g., parallel agents, agent-as-tool)
- Doc clarifications and typo fixes

## What we don't accept (yet)

- New core agents in `src/agents/` beyond researcher/writer/critic — keep the v1 surface tight
- Framework-style abstractions (no `BaseAgent` class, no plugin system)
- Dependency additions without a strong rationale
- Streaming, MCP, Ollama — these are roadmap items, design discussions first

## Setup

```bash
git clone https://github.com/<your-handle>/agent-swarm-starter.git
cd agent-swarm-starter
npm install
cp config-template.txt .env
# add your ANTHROPIC_KEY
```

## Running tests

```bash
npm test           # vitest, schemas only — no API calls
npm run typecheck  # tsc --noEmit
bash scripts/smoke.sh  # real end-to-end run, requires .env
```

Tests in `tests/` validate zod schemas and orchestrator logic — no API calls. The smoke script in `scripts/smoke.sh` runs both examples against the live API for regression checks.

## Adding an agent

1. Define its zod schema in `src/types.ts` (input + output)
2. Create `src/agents/<name>.ts` following the pattern in `researcher.ts`:
   - `SYSTEM_PROMPT` constant (role + rules)
   - `SCHEMA_HINT` constant (inline JSON shape)
   - Async function that calls `client.messages.create`, extracts JSON, validates with zod
3. Wire it into `src/orchestrator.ts` (or create a new orchestrator)
4. Add a test in `tests/` mocking the Anthropic client
5. Update both READMEs (EN + ES) — at minimum the architecture diagram

## Code style

- TypeScript strict mode
- Explicit over clever
- No comments unless explaining a non-obvious decision
- Function names match domain language (`research`, `write`, `critique`)

## Pull requests

- One concern per PR
- Update both READMEs if behavior changes
- `npm test && npm run typecheck` must pass
- Smoke test must pass (CI runs it on PRs to main)

## Questions

Open an issue. PRs without an associated issue may be closed if scope is unclear.
