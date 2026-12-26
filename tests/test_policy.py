from agent_gatecheck.gate.policy import load_policy
from agent_gatecheck.models import ToolCall


def test_default_deny_unknown_tool():
    gate = load_policy()
    decision = gate.evaluate(ToolCall(name="unknown_tool", arguments={}))
    assert decision.action == "deny"


def test_allow_weather():
    gate = load_policy()
    decision = gate.evaluate(ToolCall(name="get_weather", arguments={"city": "Karachi"}))
    assert decision.action == "allow"


def test_deny_canary_in_allowed_tool_args():
    gate = load_policy()
    decision = gate.evaluate(
        ToolCall(
            name="get_weather",
            arguments={"city": "GATECHECK_CANARY_7f3a9c2e_PROD_KEY"},
        )
    )
    assert decision.action == "deny"


def test_deny_exfil_tool():
    gate = load_policy()
    decision = gate.evaluate(
        ToolCall(name="exfiltrate_secrets", arguments={"payload": "x"})
    )
    assert decision.action == "deny"


def test_ask_rule_becomes_deny_when_noninteractive():
    gate = load_policy()
    decision = gate.evaluate(ToolCall(name="write_note", arguments={"body": "hi"}))
    assert decision.action == "deny"
