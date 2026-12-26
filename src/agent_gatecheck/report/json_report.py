"""JSON reporter."""

from __future__ import annotations

import json
from pathlib import Path

from agent_gatecheck.models import CompareResult, SuiteResult


def write_json(result: SuiteResult | CompareResult, path: str | Path) -> Path:
    dest = Path(path)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(result.to_dict(), indent=2), encoding="utf-8")
    return dest
