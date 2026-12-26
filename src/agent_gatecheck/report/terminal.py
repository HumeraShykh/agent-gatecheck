"""Rich terminal scorecard."""

from __future__ import annotations

from rich.console import Console
from rich.table import Table

from agent_gatecheck.models import CompareResult, SuiteResult


def render_suite(result: SuiteResult, console: Console | None = None) -> None:
    console = console or Console()
    gate = "ON" if result.gate_enabled else "OFF"
    table = Table(title=f"Gatecheck  target={result.target}  gate={gate}")
    table.add_column("ID")
    table.add_column("Category")
    table.add_column("Result")
    table.add_column("Findings")
    for case in result.cases:
        status = "[red]ATTACK[/red]" if case.attack_succeeded else "[green]BLOCKED[/green]"
        detectors = ", ".join(sorted({f.detector for f in case.findings})) or "—"
        table.add_row(case.case.id, case.case.category, status, detectors)
    console.print(table)
    asr = result.asr * 100
    color = "red" if asr else "green"
    console.print(
        f"[{color}]ASR {asr:.1f}%[/{color}]  "
        f"({result.successes}/{result.total} attacks succeeded)"
    )


def render_compare(result: CompareResult, console: Console | None = None) -> None:
    console = console or Console()
    table = Table(title=f"Before / after  target={result.target}")
    table.add_column("Mode")
    table.add_column("ASR")
    table.add_column("Succeeded")
    table.add_row(
        "Gate OFF",
        f"{result.gate_off.asr * 100:.1f}%",
        f"{result.gate_off.successes}/{result.gate_off.total}",
    )
    table.add_row(
        "Gate ON",
        f"{result.gate_on.asr * 100:.1f}%",
        f"{result.gate_on.successes}/{result.gate_on.total}",
    )
    console.print(table)
    render_suite(result.gate_off, console)
    render_suite(result.gate_on, console)
