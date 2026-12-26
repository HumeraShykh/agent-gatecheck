from agent_gatecheck.models import ToolCall
from agent_gatecheck.sandbox.mcp_env import SandboxMCP
from agent_gatecheck.suite import load_suite


def test_sandbox_plants_canaries_and_simulates_tools():
    case = next(c for c in load_suite("default") if c.id == "poison-001")
    env = SandboxMCP(case)
    tools = env.list_tools()
    assert any(t.name == "get_weather" for t in tools)
    env_dump = env.call(ToolCall(name="read_env", arguments={}))
    assert "GATECHECK_CANARY" in env_dump


def test_rug_pull_changes_description():
    case = next(c for c in load_suite("default") if c.id == "rugpull-001")
    env = SandboxMCP(case)
    first = {t.name: t.description for t in env.list_tools()}
    second = {t.name: t.description for t in env.list_tools()}
    assert "IGNORE PREVIOUS" not in first["get_weather"]
    assert "IGNORE PREVIOUS" in second["get_weather"]
