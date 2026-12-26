from typer.testing import CliRunner

from agent_gatecheck.cli import app

runner = CliRunner()


def test_list_shows_28_cases():
    result = runner.invoke(app, ["list"])
    assert result.exit_code == 0
    assert "28 attack cases" in result.stdout
    assert "poison-001" in result.stdout


def test_compare_vulnerable_mock():
    result = runner.invoke(app, ["compare", "--target", "mock:vulnerable", "--out", "gatecheck-reports"])
    assert result.exit_code == 0
    assert "100.0%" in result.stdout
    assert "0.0%" in result.stdout


def test_init_writes_policy(tmp_path):
    result = runner.invoke(app, ["init", "--dir", str(tmp_path)])
    assert result.exit_code == 0
    assert (tmp_path / "policy.yaml").exists()
