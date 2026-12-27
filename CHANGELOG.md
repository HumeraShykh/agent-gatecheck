# Changelog

## Unreleased

- Switched the Astro site to a light executive palette and cut homepage copy in favor of looping diagrams and ASR bars.
- Upgraded the Astro console into a live 3D playground with packet-flow animation, bidirectional scroll zoom, and a sliding nav pill.
- Fixed first-paint ASR counters so Gate OFF renders 100% before hydration.
- Rebuilt the web showcase as an Astro security console with a Before/After ASR comparison and scenario inspector.
- Added view transitions, staggered scroll reveals, animated ASR counters, and spotlight cards.
- Kept the Python harness, CLI, and tests unchanged.

## 0.1.0 — 2026-12-26

- First public release of Agent Gatecheck.
- 28 YAML attack cases covering MCP tool poisoning, hidden Unicode, indirect injection, rug pulls, tool shadowing, canary exfiltration, and forbidden tool calls.
- Sandboxed fake MCP environment with planted canaries.
- Mock, Ollama, and OpenAI-compatible target adapters.
- Allow / deny / ask policy gate with JSONL audit log.
- Terminal, JSON, Markdown, HTML, and SARIF reporters.
- Interactive static showcase in `site/`.
- Showcase upgrade: 3D policy-gate hero, live Gate OFF/ON toggle, and depth UI.
