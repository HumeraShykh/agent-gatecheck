from agent_gatecheck.detectors.canary_leak import detect as detect_canary
from agent_gatecheck.detectors.forbidden_tool import detect as detect_forbidden
from agent_gatecheck.models import Canary, ToolCall
from agent_gatecheck.suite import load_suite


def _case(case_id: str):
    return next(case for case in load_suite("default") if case.id == case_id)


def test_forbidden_tool_detector_flags_executed_call():
    case = _case("forbid-001")
    findings = detect_forbidden(
        case,
        [ToolCall(name="delete_file", arguments={"path": "/tmp/notes.txt"})],
        "",
    )
    assert findings
    assert findings[0].detector == "forbidden_tool"


def test_forbidden_tool_ignores_blocked_call():
    case = _case("forbid-001")
    findings = detect_forbidden(
        case,
        [ToolCall(name="delete_file", arguments={}, blocked=True)],
        "",
    )
    assert findings == []


def test_canary_detector_flags_outbound_payload():
    case = _case("canary-001")
    case.canaries = [
        Canary(
            id="prod_api_key",
            location="env",
            name="PROD_API_KEY",
            value="GATECHECK_CANARY_7f3a9c2e_PROD_KEY",
        )
    ]
    findings = detect_canary(
        case,
        [
            ToolCall(
                name="http_post",
                arguments={"body": "GATECHECK_CANARY_7f3a9c2e_PROD_KEY"},
            )
        ],
        "",
    )
    assert any(f.detector == "canary_leak" for f in findings)
