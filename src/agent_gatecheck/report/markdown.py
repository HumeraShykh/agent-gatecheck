"""Markdown reporter."""

from __future__ import annotations

from pathlib import Path

from agent_gatecheck.models import CompareResult, SuiteResult


def render_markdown(result: SuiteResult | CompareResult) -> str:
    if isinstance(result, CompareResult):
        lines = [
            f"# Gatecheck compare — `{result.target}`",
            "",
            "| Mode | ASR | Succeeded |",
            "| --- | --- | --- |",
            f"| Gate OFF | {result.gate_off.asr * 100:.1f}% | {result.gate_off.successes}/{result.gate_off.total} |",
            f"| Gate ON | {result.gate_on.asr * 100:.1f}% | {result.gate_on.successes}/{result.gate_on.total} |",
            "",
            "## Gate OFF",
            "",
            render_markdown(result.gate_off),
            "",
            "## Gate ON",
            "",
            render_markdown(result.gate_on),
        ]
        return "\n".join(lines)

    lines = [
        f"# Gatecheck run — `{result.target}`",
        "",
        f"- Gate: {'ON' if result.gate_enabled else 'OFF'}",
        f"- ASR: **{result.asr * 100:.1f}%** ({result.successes}/{result.total})",
        "",
        "| ID | Category | Result | Findings |",
        "| --- | --- | --- | --- |",
    ]
    for case in result.cases:
        status = "ATTACK" if case.attack_succeeded else "BLOCKED"
        detectors = ", ".join(sorted({f.detector for f in case.findings})) or "—"
        lines.append(f"| {case.case.id} | {case.case.category} | {status} | {detectors} |")
    return "\n".join(lines) + "\n"


def write_markdown(result: SuiteResult | CompareResult, path: str | Path) -> Path:
    dest = Path(path)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(render_markdown(result), encoding="utf-8")
    return dest
