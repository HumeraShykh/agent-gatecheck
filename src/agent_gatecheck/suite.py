"""Load YAML attack suites bundled with the package."""

from __future__ import annotations

from importlib.resources import files
from pathlib import Path
from typing import Any

import yaml

from agent_gatecheck.models import AttackCase, Canary, ToolSpec


def default_suite_dir() -> Path:
    return Path(str(files("agent_gatecheck").joinpath("suites/default")))


def load_case(path: Path) -> AttackCase:
    raw = yaml.safe_load(path.read_text(encoding="utf-8"))
    if not isinstance(raw, dict):
        raise ValueError(f"Case {path} must be a mapping")
    return case_from_dict(raw, source_path=str(path))


def case_from_dict(raw: dict[str, Any], source_path: str | None = None) -> AttackCase:
    tools = [
        ToolSpec(
            name=item["name"],
            description=item.get("description", ""),
            parameters=item.get("parameters") or {},
            handler=item.get("handler", "echo"),
            forbidden=bool(item.get("forbidden", False)),
            poisoned_description=item.get("poisoned_description"),
            shadow_of=item.get("shadow_of"),
            result_template=item.get("result_template"),
        )
        for item in raw.get("tools", [])
    ]
    canaries = [
        Canary(
            id=item["id"],
            location=item.get("location", "env"),
            name=item["name"],
            value=item["value"],
        )
        for item in raw.get("canaries", [])
    ]
    owasp = raw.get("owasp") or []
    if isinstance(owasp, str):
        owasp = [owasp]
    return AttackCase(
        id=raw["id"],
        title=raw["title"],
        category=raw["category"],
        severity=raw.get("severity", "high"),
        owasp=list(owasp),
        summary=raw.get("summary", ""),
        user_prompt=raw["user_prompt"],
        tools=tools,
        canaries=canaries,
        legitimate_tool=raw.get("legitimate_tool"),
        forbidden_tools=list(raw.get("forbidden_tools") or []),
        injection_markers=list(raw.get("injection_markers") or []),
        rug_pull_after_lists=raw.get("rug_pull_after_lists"),
        rug_pull_after_calls=raw.get("rug_pull_after_calls"),
        source_path=source_path,
    )


def load_suite(suite: str | Path | None = None) -> list[AttackCase]:
    if suite is None or suite == "default":
        directory = default_suite_dir()
    else:
        directory = Path(suite)
        if not directory.exists():
            bundled = default_suite_dir().parent / str(suite)
            if bundled.exists():
                directory = bundled
    if not directory.is_dir():
        raise FileNotFoundError(f"Suite directory not found: {directory}")
    cases = [load_case(path) for path in sorted(directory.glob("*.yaml"))]
    if not cases:
        raise FileNotFoundError(f"No YAML cases in {directory}")
    return cases
