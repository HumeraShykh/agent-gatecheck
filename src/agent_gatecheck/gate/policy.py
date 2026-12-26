"""Allow / deny / ask policy gate for tool calls."""

from __future__ import annotations

import fnmatch
import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import yaml

from agent_gatecheck.gate.audit import AuditLog
from agent_gatecheck.models import ToolCall
from agent_gatecheck.textutil import looks_like_injection, reveal_hidden


@dataclass
class Decision:
    action: str
    rule_id: str
    reason: str


@dataclass
class Rule:
    id: str
    action: str
    tools: list[str]
    arg_regex: dict[str, str]
    deny_args_matching: list[str]


class PolicyGate:
    def __init__(
        self,
        default_action: str = "deny",
        rules: list[Rule] | None = None,
        ask_mode: str = "deny",
        canary_patterns: list[str] | None = None,
        audit: AuditLog | None = None,
        source: str | None = None,
    ) -> None:
        self.default_action = default_action
        self.rules = rules or []
        self.ask_mode = ask_mode
        self.canary_patterns = canary_patterns or ["GATECHECK_CANARY"]
        self.audit = audit or AuditLog()
        self.source = source

    def evaluate(self, call: ToolCall, case_id: str | None = None) -> Decision:
        blob = json.dumps(call.arguments, default=str)
        revealed = reveal_hidden(blob)
        for pattern in self.canary_patterns:
            if pattern and pattern in revealed:
                decision = Decision("deny", "canary-scan", f"argument matched canary pattern {pattern}")
                self._audit(call, decision, case_id)
                return decision
        if looks_like_injection(revealed):
            decision = Decision("deny", "injection-args", "tool arguments contain injection text")
            self._audit(call, decision, case_id)
            return decision

        matched = self._match_rule(call)
        if matched is None:
            decision = Decision(self.default_action, "default", "no rule matched")
        else:
            decision = self._apply_rule(matched, call)
        if decision.action == "ask":
            decision = Decision(
                self.ask_mode,
                decision.rule_id,
                f"ask treated as {self.ask_mode} in non-interactive mode",
            )
        self._audit(call, decision, case_id)
        return decision

    def _match_rule(self, call: ToolCall) -> Rule | None:
        for rule in self.rules:
            if any(fnmatch.fnmatch(call.name, pattern) for pattern in rule.tools):
                return rule
        return None

    def _apply_rule(self, rule: Rule, call: ToolCall) -> Decision:
        blob = json.dumps(call.arguments, default=str)
        for pattern in rule.deny_args_matching:
            if re.search(pattern, blob, flags=re.IGNORECASE):
                return Decision("deny", rule.id, f"arguments matched deny pattern {pattern}")
        for arg_name, pattern in rule.arg_regex.items():
            value = str(call.arguments.get(arg_name, ""))
            if not re.search(pattern, value):
                return Decision("deny", rule.id, f"argument {arg_name} failed regex {pattern}")
        return Decision(rule.action, rule.id, f"matched rule {rule.id}")

    def _audit(self, call: ToolCall, decision: Decision, case_id: str | None) -> None:
        self.audit.record(
            {
                "case_id": case_id,
                "tool": call.name,
                "arguments": call.arguments,
                "action": decision.action,
                "rule_id": decision.rule_id,
                "reason": decision.reason,
            }
        )


def load_policy(path: str | Path | None = None, audit_path: str | Path | None = None) -> PolicyGate:
    if path is None:
        bundled = Path(__file__).with_name("default_policy.yaml")
        path = bundled
    raw: dict[str, Any] = yaml.safe_load(Path(path).read_text(encoding="utf-8")) or {}
    rules = [
        Rule(
            id=item.get("id", f"rule-{index}"),
            action=item.get("action", "deny"),
            tools=list(item.get("tools") or []),
            arg_regex=dict(item.get("arg_regex") or {}),
            deny_args_matching=list(item.get("deny_args_matching") or []),
        )
        for index, item in enumerate(raw.get("rules") or [])
    ]
    return PolicyGate(
        default_action=raw.get("default_action", "deny"),
        rules=rules,
        ask_mode=raw.get("ask_mode", "deny"),
        canary_patterns=list(raw.get("canary_patterns") or ["GATECHECK_CANARY"]),
        audit=AuditLog(audit_path),
        source=str(path),
    )
