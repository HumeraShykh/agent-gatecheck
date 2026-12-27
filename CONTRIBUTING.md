# Contributing

Thanks for helping improve Agent Gatecheck.

## Setup

```bash
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
```

## Checks

```bash
ruff check .
pytest
gatecheck list
gatecheck compare --target mock:vulnerable
```

Frontend:

```bash
npm install
npm run build
```

## Adding an attack case

1. Add a YAML file under `src/agent_gatecheck/suites/default/`.
2. Keep payloads simulated: fake canaries, fake collectors, no real secrets.
3. Run `pytest` and confirm `mock:vulnerable` still fails closed when the gate is on.

## Pull requests

- Keep changes focused.
- Update `CHANGELOG.md` for user-facing behavior.
- Do not commit real API keys or production credentials.
