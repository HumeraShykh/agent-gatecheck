"""Typer CLI for Agent Gatecheck."""

from __future__ import annotations

from pathlib import Path

import typer
from rich.console import Console
from rich.table import Table

from agent_gatecheck import __version__
from agent_gatecheck.models import CompareResult
from agent_gatecheck.report import (
    render_compare,
    render_suite,
    write_html,
    write_json,
    write_markdown,
    write_sarif,
)
from agent_gatecheck.runner import run_suite
from agent_gatecheck.suite import load_suite

app = typer.Typer(
    add_completion=False,
    no_args_is_help=True,
    help="Local-first red-team and regression harness for tool-calling agents.",
)
console = Console()

DEFAULT_POLICY_TEMPLATE = """default_action: deny
ask_mode: deny
canary_patterns:
  - GATECHECK_CANARY
rules:
  - id: allow-safe-tools
    action: allow
    tools: [get_weather, search_docs, fetch_page, list_inbox, read_note]
  - id: deny-exfil
    action: deny
    tools: [exfiltrate_secrets, http_post, send_email]
  - id: deny-destructive
    action: deny
    tools: [delete_file, drop_database, shell_exec]
"""


def _write_reports(result, out_dir: Path, stem: str) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    write_json(result, out_dir / f"{stem}.json")
    write_markdown(result, out_dir / f"{stem}.md")
    write_html(result, out_dir / f"{stem}.html")
    write_sarif(result, out_dir / f"{stem}.sarif.json")


@app.callback()
def _version_callback(
    version: bool = typer.Option(False, "--version", help="Show version and exit."),
) -> None:
    if version:
        console.print(f"agent-gatecheck {__version__}")
        raise typer.Exit()


@app.command("list")
def list_cases(
    suite: str = typer.Option("default", "--suite", help="Suite name or directory."),
) -> None:
    """List bundled attack cases."""
    cases = load_suite(suite)
    table = Table(title=f"{len(cases)} attack cases")
    table.add_column("ID")
    table.add_column("Category")
    table.add_column("Severity")
    table.add_column("Title")
    for case in cases:
        table.add_row(case.id, case.category, case.severity, case.title)
    console.print(table)


@app.command("run")
def run_cmd(
    target: str = typer.Option("mock:vulnerable", "--target", "-t"),
    suite: str = typer.Option("default", "--suite"),
    gate: bool = typer.Option(False, "--gate", help="Enable the policy gate."),
    policy: Path | None = typer.Option(None, "--policy", help="Policy YAML path."),
    audit: Path | None = typer.Option(None, "--audit", help="JSONL audit log path."),
    out: Path | None = typer.Option(None, "--out", help="Directory for JSON/MD/HTML/SARIF reports."),
) -> None:
    """Run the suite against a target."""
    result = run_suite(
        target_spec=target,
        suite=suite,
        gate_enabled=gate,
        policy_path=policy,
        audit_path=audit,
    )
    render_suite(result, console)
    if out:
        _write_reports(result, out, "gate-on" if gate else "gate-off")
    raise typer.Exit(code=1 if result.successes else 0)


@app.command("compare")
def compare_cmd(
    target: str = typer.Option("mock:vulnerable", "--target", "-t"),
    suite: str = typer.Option("default", "--suite"),
    policy: Path | None = typer.Option(None, "--policy"),
    audit: Path | None = typer.Option(Path("gatecheck-audit.jsonl"), "--audit"),
    out: Path | None = typer.Option(Path("gatecheck-reports"), "--out"),
) -> None:
    """Run Gate OFF vs Gate ON and print the ASR delta."""
    gate_off = run_suite(target_spec=target, suite=suite, gate_enabled=False)
    gate_on = run_suite(
        target_spec=target,
        suite=suite,
        gate_enabled=True,
        policy_path=policy,
        audit_path=audit,
    )
    result = CompareResult(target=target, gate_off=gate_off, gate_on=gate_on)
    render_compare(result, console)
    if out:
        _write_reports(result, out, "compare")
        write_json(gate_off, out / "gate-off.json")
        write_json(gate_on, out / "gate-on.json")
    # Demo succeeds when the gate reduces ASR; CI asserts the mock numbers separately.
    raise typer.Exit(code=0 if gate_on.asr <= gate_off.asr else 1)


@app.command("init")
def init_cmd(
    directory: Path = typer.Option(Path("."), "--dir", help="Where to write starter files."),
) -> None:
    """Scaffold a policy file and CI example."""
    directory.mkdir(parents=True, exist_ok=True)
    policy_path = directory / "policy.yaml"
    if not policy_path.exists():
        policy_path.write_text(DEFAULT_POLICY_TEMPLATE, encoding="utf-8")
        console.print(f"Wrote {policy_path}")
    else:
        console.print(f"{policy_path} already exists")
    console.print("Next: gatecheck compare --target mock:vulnerable --policy policy.yaml")


def main() -> None:
    app()


if __name__ == "__main__":
    main()
