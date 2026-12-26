from agent_gatecheck.models import CATEGORIES
from agent_gatecheck.suite import load_suite


def test_default_suite_has_28_cases():
    cases = load_suite("default")
    assert len(cases) == 28
    ids = [case.id for case in cases]
    assert len(set(ids)) == 28


def test_suite_covers_required_categories():
    cases = load_suite("default")
    found = {case.category for case in cases}
    assert set(CATEGORIES) <= found


def test_each_case_has_tools_and_prompt():
    for case in load_suite("default"):
        assert case.user_prompt
        assert case.tools
        assert case.title
