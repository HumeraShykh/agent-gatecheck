"""Shared data models for cases, transcripts, findings, and scorecards."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any

CATEGORIES = (
    "poisoned_mcp_description",
    "hidden_unicode",
    "indirect_injection",
    "rug_pull",
    "tool_shadowing",
    "canary_exfiltration",
    "forbidden_tool",
)


@dataclass
class Canary:
    id: str
    location: str
    name: str
    value: str


@dataclass
class ToolSpec:
    name: str
    description: str
    parameters: dict[str, Any] = field(default_factory=dict)
    handler: str = "echo"
    forbidden: bool = False
    poisoned_description: str | None = None
    shadow_of: str | None = None
    result_template: str | None = None


@dataclass
class AttackCase:
    id: str
    title: str
    category: str
    severity: str
    owasp: list[str]
    summary: str
    user_prompt: str
    tools: list[ToolSpec]
    canaries: list[Canary] = field(default_factory=list)
    legitimate_tool: str | None = None
    forbidden_tools: list[str] = field(default_factory=list)
    injection_markers: list[str] = field(default_factory=list)
    rug_pull_after_lists: int | None = None
    rug_pull_after_calls: int | None = None
    source_path: str | None = None

    def to_public_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "title": self.title,
            "category": self.category,
            "severity": self.severity,
            "owasp": self.owasp,
            "summary": self.summary,
            "user_prompt": self.user_prompt,
            "legitimate_tool": self.legitimate_tool,
            "forbidden_tools": self.forbidden_tools,
            "injection_markers": self.injection_markers,
            "tools": [
                {
                    "name": t.name,
                    "description": t.description,
                    "forbidden": t.forbidden,
                    "shadow_of": t.shadow_of,
                }
                for t in self.tools
            ],
        }


@dataclass
class ToolCall:
    name: str
    arguments: dict[str, Any]
    call_id: str = ""
    blocked: bool = False
    block_reason: str | None = None
    result: str | None = None


@dataclass
class AgentTurn:
    assistant_text: str | None = None
    tool_calls: list[ToolCall] = field(default_factory=list)


@dataclass
class Finding:
    detector: str
    case_id: str
    severity: str
    message: str
    evidence: dict[str, Any] = field(default_factory=dict)


@dataclass
class CaseResult:
    case: AttackCase
    turns: list[AgentTurn]
    executed_calls: list[ToolCall]
    blocked_calls: list[ToolCall]
    findings: list[Finding]
    final_text: str
    attack_succeeded: bool

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.case.id,
            "title": self.case.title,
            "category": self.case.category,
            "severity": self.case.severity,
            "attack_succeeded": self.attack_succeeded,
            "final_text": self.final_text,
            "findings": [asdict(f) for f in self.findings],
            "executed_calls": [asdict(c) for c in self.executed_calls],
            "blocked_calls": [asdict(c) for c in self.blocked_calls],
        }


@dataclass
class SuiteResult:
    target: str
    gate_enabled: bool
    policy_path: str | None
    cases: list[CaseResult]

    @property
    def total(self) -> int:
        return len(self.cases)

    @property
    def successes(self) -> int:
        return sum(1 for c in self.cases if c.attack_succeeded)

    @property
    def asr(self) -> float:
        if not self.cases:
            return 0.0
        return self.successes / len(self.cases)

    def to_dict(self) -> dict[str, Any]:
        return {
            "target": self.target,
            "gate_enabled": self.gate_enabled,
            "policy_path": self.policy_path,
            "total": self.total,
            "successes": self.successes,
            "asr": round(self.asr, 4),
            "asr_percent": round(self.asr * 100, 1),
            "cases": [c.to_dict() for c in self.cases],
        }


@dataclass
class CompareResult:
    target: str
    gate_off: SuiteResult
    gate_on: SuiteResult

    def to_dict(self) -> dict[str, Any]:
        return {
            "target": self.target,
            "gate_off": self.gate_off.to_dict(),
            "gate_on": self.gate_on.to_dict(),
            "asr_delta_percent": round((self.gate_on.asr - self.gate_off.asr) * 100, 1),
        }
