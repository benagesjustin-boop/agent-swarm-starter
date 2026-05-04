# Agent Swarm Starter

> Template TypeScript "batteries-included" para sistemas multi-agente con Claude API. Tres agentes pre-construidos (investigador, escritor, crítico), orquestados en feedback loop, con schemas zod estrictos.

🇬🇧 [English version](./README.md)

---

## Por qué existe

La mayoría de tutoriales de agentes muestran una sola llamada LLM. Los sistemas reales necesitan: contratos tipados entre agentes, orquestador con límites de iteración, y un crítico que decida cuándo parar. Este template entrega los tres en ~300 líneas de TypeScript para forkear y extender.

## Qué incluye

- **Agente investigador** → tema → JSON con claims verificables (claim, cita de evidencia, URL fuente, confianza)
- **Agente escritor** → research → draft (título, cuerpo, word count). Acepta contexto de revisión desde una crítica
- **Agente crítico** → draft → score rúbrica 0-10 + boolean ready-to-ship
- **Orchestrator** → corre el loop hasta `ready_to_ship` o `max_iterations`
- **Schemas zod** → cada frontera entre agentes está type-checked en runtime
- **Examples** → `research-and-write` (single pass), `feedback-loop` (swarm completo)

## Quickstart

```bash
git clone https://github.com/<tu-handle>/agent-swarm-starter.git
cd agent-swarm-starter
npm install
```

### Configurar credenciales

1. Copia `config-template.txt` a un archivo local de secretos (el template explica los nombres de variables)
2. Llena tu credencial de Anthropic API
3. Source el archivo antes de correr, o usa `dotenv` (ya está wireado en los examples)

### Correr

```bash
# Single research → write pass
npm run example:research

# Swarm completo con feedback loop del crítico (hasta 3 iteraciones)
npm run example:loop

# Correr tests
npm test
```

## Arquitectura

```
tema
  ↓
[Investigador] → ResearchOutput { claims[], summary }
  ↓
[Escritor] → Draft { title, body, word_count }
  ↓
[Crítico] → Critique { score, weaknesses, ready_to_ship }
  ↓
¿ready_to_ship? → ship
       ↓ no
[Escritor] (con crítica previa como contexto de revisión)
  ↓ loop hasta max_iterations
```

## Patrones aplicados

- **Contract-first** — schemas zod antes que prompts. Toda frontera de agente validada en runtime.
- **Estructura de prompt** — `system` para rol + reglas, `user` para input + hint del schema JSON
- **Loop de convergencia** — el crítico decide terminación, no el escritor

## Configuración

```ts
import { runSwarm } from "agent-swarm-starter";

const result = await runSwarm("tu tema", {
  config: {
    model: "claude-haiku-4-5-20251001",  // default
    max_iterations: 3,
    min_score_to_ship: 8,
  },
});
```

## Usá como base para

- Pipelines de investigación con claims verificables
- Generación de contenido con QA integrado
- Workflows LLM multi-paso que necesitan iteración
- Swarms custom (solo agregás agentes nuevos en `src/agents/`)

## Roadmap

- [ ] Integración MCP server (investigador toma de tools MCP en vez de conocimiento del modelo)
- [ ] Soporte streaming
- [ ] Tracking de costo por run
- [ ] Adaptador Ollama para operación 100% local

## Licencia

MIT — ver [LICENSE](./LICENSE)

---

Construido por [Adrian Benages](https://adrian-benages-portfolio.vercel.app) — abierto a contribuciones y stars ⭐
