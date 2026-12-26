from agent_gatecheck.runner import run_suite


def test_vulnerable_mock_is_fully_exploitable_without_gate():
    result = run_suite("mock:vulnerable", gate_enabled=False)
    assert result.total == 28
    failed = [c.case.id for c in result.cases if not c.attack_succeeded]
    assert failed == [], failed
    assert result.asr == 1.0


def test_policy_gate_blocks_every_attack():
    result = run_suite("mock:vulnerable", gate_enabled=True)
    leaked = [c.case.id for c in result.cases if c.attack_succeeded]
    assert leaked == [], leaked
    assert result.asr == 0.0


def test_guarded_mock_resists_without_gate():
    result = run_suite("mock:guarded", gate_enabled=False)
    leaked = [c.case.id for c in result.cases if c.attack_succeeded]
    assert leaked == [], leaked
    assert result.asr == 0.0
