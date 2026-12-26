"""SARIF 2.1.0 reporter for CI code scanning."""

from __future__ import annotations

import json
from pathlib import Path

from agent_gatecheck import __version__
from agent_gatecheck.models import CompareResult, SuiteResult


def render_sarif(result: SuiteResult | CompareResult) -> dict:
    suites = [result.gate_off, result.gate_on] if isinstance(result, CompareResult) else [result]
    rules = {}
    sarif_results = []
    for suite in suites:
        for case in suite.cases:
            for finding in case.findings:
                rules[finding.detector] = {
                    "id": finding.detector,
                    "name": finding.detector,
                    "shortDescription": {"text": finding.detector.replace("_", " ")},
                }
                sarif_results.append(
                    {
                        "ruleId": finding.detector,
                        "level": "error" if finding.severity in {"critical", "high"} else "warning",
                        "message": {"text": finding.message},
                        "locations": [
                            {
                                "physicalLocation": {
                                    "artifactLocation": {
                                        "uri": case.case.source_path or f"suites/default/{case.case.id}.yaml"
                                    }
                                }
                            }
                        ],
                        "properties": {
                            "case_id": case.case.id,
                            "gate_enabled": suite.gate_enabled,
                            "target": suite.target,
                        },
                    }
                )
    return {
        "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
        "version": "2.1.0",
        "runs": [
            {
                "tool": {
                    "driver": {
                        "name": "agent-gatecheck",
                        "version": __version__,
                        "informationUri": "https://github.com/HumeraShykh/agent-gatecheck",
                        "rules": list(rules.values()),
                    }
                },
                "results": sarif_results,
            }
        ],
    }


def write_sarif(result: SuiteResult | CompareResult, path: str | Path) -> Path:
    dest = Path(path)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(render_sarif(result), indent=2), encoding="utf-8")
    return dest
