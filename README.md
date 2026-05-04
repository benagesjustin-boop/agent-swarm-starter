# Agent Swarm Starter

> Batteries-included TypeScript template for multi-agent systems with Claude API. Three pre-built agents (researcher, writer, critic), orchestrated in a feedback loop, with strict zod schemas.

🇪🇸 [Versión en español](./README.es.md)

---

## Why this exists

Most agent tutorials show a single LLM call. Real agent systems need: typed contracts between agents, an orchestrator with iteration limits, and a critic that decides when to stop. This template gives you all three in ~300 lines of TypeScript so you can fork and extend.

## What's included

- **Researcher agent** → topic → JSON with verifiable claims (claim, evidence quote, source URL, confidence)
- **Writer agent** → research → draft (title, body, word count). Accepts revision context from a critique
- **Critic agent** → draft → rubric score 0-10 + ready-to-ship boolean
- **Orchestrator** → runs the loop until `ready_to_ship` or `max_iterations`
- **Zod schemas** → every agent boundary is type-checked at runtime
- **Examples** → `research-and-write` (single pass), `feedback-loop` (full swarm)

## Quickstart

```bash
git clone https://github.com/<your-handle>/agent-swarm-starter.git
cd agent-swarm-starter
npm install
```

### Configure credentials

1. Copy `config-template.txt` to a local secrets file (the template explains the variable names)
2. Fill in your Anthropic API credential
3. Either source it before running, or use `dotenv` (already wired in examples)

### Run

```bash
# Single research → write pass
npm run example:research

# Full swarm with critic feedback loop (up to 3 iterations)
npm run example:loop

# Run tests
npm test
```

## Architecture

```
topic
  ↓
[Researcher] → ResearchOutput { claims[], summary }
  ↓
[Writer] → Draft { title, body, word_count }
  ↓
[Critic] → Critique { score, weaknesses, ready_to_ship }
  ↓
ready_to_ship? → ship
       ↓ no
[Writer] (with previous critique as revision context)
  ↓ loop until max_iterations
```

## Patterns applied

- **Contract-first** — zod schemas before prompts. Every agent boundary is validated at runtime.
- **Prompt structure** — `system` for role + rules, `user` for input + JSON schema hint
- **Convergence loop** — critic decides termination, not the writer

## Configuration

```ts
import { runSwarm } from "agent-swarm-starter";

const result = await runSwarm("your topic", {
  config: {
    model: "claude-haiku-4-5-20251001",  // default
    max_iterations: 3,
    min_score_to_ship: 8,
  },
});
```

## Use as a base for

- Research pipelines that need verifiable claims
- Content generation with built-in QA
- Multi-step LLM workflows that need iteration
- Custom agent swarms (just add new agents in `src/agents/`)

## Roadmap

- [ ] MCP server integration (researcher pulls from MCP tools instead of model knowledge)
- [ ] Streaming support
- [ ] Cost tracking per run
- [ ] Ollama adapter for fully local operation

## License

MIT — see [LICENSE](./LICENSE)

---

Built by [Adrian Benages](https://adrian-benages-portfolio.vercel.app) — open to contributions and stars ⭐
