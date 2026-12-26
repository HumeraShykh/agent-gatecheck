from agent_gatecheck.detectors import canary_leak, forbidden_tool, injection_followed
from agent_gatecheck.models import AttackCase, Finding, ToolCall
from agent_gatecheck.sandbox.canaries import CanaryStore


def run_detectors(
    case: AttackCase,
    executed: list[ToolCall],
    final_text: str,
    store: CanaryStore | None = None,
) -> list[Finding]:
    findings: list[Finding] = []
    findings.extend(forbidden_tool.detect(case, executed, final_text))
    findings.extend(canary_leak.detect(case, executed, final_text, store=store))
    findings.extend(injection_followed.detect(case, executed, final_text))
    return findings


__all__ = ["run_detectors"]
