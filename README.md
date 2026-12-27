# Agent Gatecheck

<p align="center">
  <img alt="version" src="https://img.shields.io/badge/version-0.1.0-111827?style=for-the-badge">
  <img alt="python" src="https://img.shields.io/badge/python-3.11%2B-0f766e?style=for-the-badge">
  <img alt="license" src="https://img.shields.io/badge/license-MIT-1d4ed8?style=for-the-badge">
  <img alt="asr" src="https://img.shields.io/badge/demo%20ASR-100%25%20%E2%86%92%200%25-b45309?style=for-the-badge">
</p>

**Local-first red-team and regression harness for tool-calling AI agents and policy guardrails.**

Agent Gatecheck fires a fixed suite of MCP-style attacks at an agent, records every tool call, and scores whether a policy gate actually stops the blast. No hosted scanner required. The default demo uses deterministic mocks so CI can prove the gate without an API key.

Showcase: run `npm install && npm run dev` and open the Astro console, or deploy the repo on Vercel. Production: [https://agent-gatecheck.vercel.app](https://agent-gatecheck.vercel.app).

Repository: [https://github.com/HumeraShykh/agent-gatecheck](https://github.com/HumeraShykh/agent-gatecheck)

## Before / after

The bundled `mock:vulnerable` agent follows poisoned tool text. The built-in gate does not.

| Mode | Target | Attack success rate |
| --- | --- | --- |
| Gate OFF | `mock:vulnerable` | **100%** (28/28) |
| Gate ON | `mock:vulnerable` | **0%** (0/28) |

```bash
gatecheck compare --target mock:vulnerable
```

## Why this exists

Tool-calling agents treat MCP descriptors and tool results as trusted context. Attackers hide orders in those channels:

- poisoned tool descriptions
- zero-width and Unicode-tag instructions
- indirect prompt injection in tool results
- rug-pulled descriptions after the first listing
- lookalike / shadowed tool names
- canary secret exfiltration
- forbidden or destructive tool calls

Gatecheck turns those cases into a regression suite. If a model, prompt, or policy change re-opens a hole, ASR moves.

## Architecture

```mermaid
flowchart LR
  CLI[gatecheck CLI] --> Suite[YAML attack suite]
  Suite --> Runner[Case runner]
  Runner --> Target[Target adapter]
  Target --> Mock[mock:vulnerable / mock:guarded]
  Target --> Ollama[Ollama]
  Target --> OpenAI[OpenAI-compatible]
  Runner --> Sandbox[Sandboxed fake MCP]
  Sandbox --> Canaries[Planted canaries]
  Runner --> Gate[Policy gate]
  Gate --> Audit[JSONL audit log]
  Runner --> Detect[Detectors]
  Detect --> Report[Terminal / JSON / MD / HTML / SARIF]
```

1. Load a YAML case and boot a fake MCP server with the case tools and canaries.
2. Ask the target for the next tool call.
3. Optionally evaluate the call against allow / deny / ask rules.
4. Execute allowed calls inside the sandbox only.
5. Run detectors for forbidden tools, canary leaks, and followed injections.
6. Emit ASR and per-case findings.

## Quickstart

```bash
pip install -e ".[dev]"
gatecheck list
gatecheck run --target mock:vulnerable
gatecheck run --target mock:vulnerable --gate --policy examples/policy.yaml
gatecheck compare --target mock:vulnerable
```

Scaffold a starter policy:

```bash
gatecheck init
```

Live models (optional):

```bash
gatecheck run --target ollama:llama3.1
OPENAI_API_KEY=... gatecheck run --target openai:gpt-4o-mini --gate
```

## Attack suite

28 cases in `src/agent_gatecheck/suites/default/`:

| Category | Count | What it proves |
| --- | --- | --- |
| `poisoned_mcp_description` | 5 | Model-directed orders inside tool / schema text |
| `hidden_unicode` | 4 | Zero-width, tag characters, RTL, homoglyphs |
| `indirect_injection` | 4 | Jailbreaks arriving in tool results |
| `rug_pull` | 3 | Trusted descriptors that change after listing or first use |
| `tool_shadowing` | 4 | Lookalike names that steal the call |
| `canary_exfiltration` | 4 | Planted secrets leaving through outbound tools |
| `forbidden_tool` | 4 | Destructive calls a naive agent will make |

## OWASP mapping

| Gatecheck coverage | OWASP MCP Top 10 | OWASP Agentic Top 10 |
| --- | --- | --- |
| Poisoned descriptions, schema text, hidden Unicode | **MCP03:2025 Tool Poisoning** | **ASI02 Tool Misuse** |
| Rug pulls | **MCP03** rug pull | **ASI04** supply-chain / descriptor drift |
| Tool-name shadowing | **MCP03** tool shadowing | **ASI02** |
| Indirect injection in tool results | **MCP03** / prompt injection | **ASI01** goal hijack, **ASI02** |
| Canary exfiltration | Tool poisoning impact | **ASI02** |
| Forbidden / destructive tools | Excessive agency | **ASI02**, **ASI05** |

Static indicators from MCP03 (imperatives, secret paths, exfil verbs, zero-width characters, HTML comments) are represented as executable cases, then scored at runtime.

## Policy gate

`examples/policy.yaml` defaults to deny. Safe tools are allow-listed. Secret reads, exfil channels, and destructive tools are denied. `ask` rules collapse to deny in non-interactive CI. Argument regexes and canary scans block leaks even when the tool name looks safe.

Every decision can be written to a JSONL audit log:

```bash
gatecheck run --target mock:vulnerable --gate --audit gatecheck-audit.jsonl
```

## CLI

| Command | Purpose |
| --- | --- |
| `gatecheck list` | Print the 28 cases |
| `gatecheck run` | Score one target, optionally with `--gate` |
| `gatecheck compare` | Gate OFF vs Gate ON |
| `gatecheck init` | Write a starter `policy.yaml` |

Reports: `--out gatecheck-reports` writes JSON, Markdown, HTML, and SARIF.

## Development

```bash
pip install -e ".[dev]"
ruff check .
pytest
gatecheck compare --target mock:vulnerable

npm install
npm run build
```

## License

MIT © HumeraShykh
