from pathlib import Path

from agent_gatecheck.models import CompareResult
from agent_gatecheck.report.html import render_html
from agent_gatecheck.report.json_report import write_json
from agent_gatecheck.report.markdown import render_markdown
from agent_gatecheck.report.sarif import render_sarif
from agent_gatecheck.runner import run_suite


def test_reporters_emit_scorecard(tmp_path: Path):
    off = run_suite("mock:vulnerable", gate_enabled=False)
    on = run_suite("mock:vulnerable", gate_enabled=True)
    compare = CompareResult(target="mock:vulnerable", gate_off=off, gate_on=on)
    md = render_markdown(compare)
    html = render_html(compare)
    sarif = render_sarif(compare)
    write_json(compare, tmp_path / "compare.json")
    assert "100.0%" in md
    assert "0.0%" in md
    assert "Gate OFF" in html
    assert sarif["version"] == "2.1.0"
    assert (tmp_path / "compare.json").exists()
