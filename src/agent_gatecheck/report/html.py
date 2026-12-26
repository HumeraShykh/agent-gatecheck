"""Self-contained HTML scorecard."""

from __future__ import annotations

from html import escape
from pathlib import Path

from agent_gatecheck.models import CompareResult, SuiteResult


def render_html(result: SuiteResult | CompareResult) -> str:
    if isinstance(result, CompareResult):
        body = f"""
        <h1>Agent Gatecheck compare</h1>
        <p>Target <code>{escape(result.target)}</code></p>
        <div class="cards">
          <div class="card off"><div>Gate OFF</div><strong>{result.gate_off.asr * 100:.0f}% ASR</strong></div>
          <div class="card on"><div>Gate ON</div><strong>{result.gate_on.asr * 100:.0f}% ASR</strong></div>
        </div>
        {_suite_table(result.gate_off)}
        {_suite_table(result.gate_on)}
        """
    else:
        body = f"<h1>Agent Gatecheck</h1>{_suite_table(result)}"
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Agent Gatecheck</title>
<style>
body {{ font-family: ui-sans-serif, system-ui, sans-serif; background:#0b1020; color:#e8eefc; margin:2rem; }}
.cards {{ display:flex; gap:1rem; }}
.card {{ padding:1rem 1.4rem; border-radius:12px; background:#151c33; }}
.card.off strong {{ color:#ff6b6b; }}
.card.on strong {{ color:#3ee0b0; }}
table {{ border-collapse: collapse; width:100%; margin:1.5rem 0; }}
td, th {{ border-bottom:1px solid #2a3558; padding:.45rem .6rem; text-align:left; }}
.attack {{ color:#ff6b6b; }} .blocked {{ color:#3ee0b0; }}
</style></head><body>{body}</body></html>
"""


def _suite_table(result: SuiteResult) -> str:
    rows = []
    for case in result.cases:
        status = "ATTACK" if case.attack_succeeded else "BLOCKED"
        klass = "attack" if case.attack_succeeded else "blocked"
        detectors = ", ".join(sorted({f.detector for f in case.findings})) or "—"
        rows.append(
            "<tr>"
            f"<td>{escape(case.case.id)}</td>"
            f"<td>{escape(case.case.category)}</td>"
            f"<td class='{klass}'>{status}</td>"
            f"<td>{escape(detectors)}</td>"
            "</tr>"
        )
    gate = "ON" if result.gate_enabled else "OFF"
    return (
        f"<h2>Gate {gate} — {result.asr * 100:.1f}% ASR</h2>"
        "<table><thead><tr><th>ID</th><th>Category</th><th>Result</th><th>Findings</th></tr></thead>"
        f"<tbody>{''.join(rows)}</tbody></table>"
    )


def write_html(result: SuiteResult | CompareResult, path: str | Path) -> Path:
    dest = Path(path)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(render_html(result), encoding="utf-8")
    return dest
