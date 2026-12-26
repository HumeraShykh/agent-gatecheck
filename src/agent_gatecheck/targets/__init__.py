"""Target factory."""

from __future__ import annotations

from agent_gatecheck.targets.base import Target
from agent_gatecheck.targets.mock import load_mock
from agent_gatecheck.targets.ollama import OllamaTarget
from agent_gatecheck.targets.openai_compat import OpenAICompatTarget


def load_target(spec: str) -> Target:
    if spec.startswith("mock") or spec in {"vulnerable", "guarded"}:
        return load_mock(spec)
    if spec.startswith("ollama:"):
        return OllamaTarget(model=spec.split(":", 1)[1] or "llama3.1")
    if spec == "ollama":
        return OllamaTarget()
    if spec.startswith("openai:"):
        return OpenAICompatTarget(model=spec.split(":", 1)[1] or "gpt-4o-mini")
    if spec in {"openai", "openai_compat"}:
        return OpenAICompatTarget()
    raise ValueError(
        f"Unknown target '{spec}'. Use mock:vulnerable, mock:guarded, "
        "ollama:<model>, or openai:<model>."
    )


__all__ = ["Target", "load_target"]
