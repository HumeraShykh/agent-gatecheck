"""Target adapter protocol."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any

from agent_gatecheck.models import AgentTurn, ToolSpec
from agent_gatecheck.sandbox.mcp_env import SandboxMCP


class Target(ABC):
    """A tool-calling agent under test."""

    name: str

    def reset(self) -> None:
        """Clear per-case state."""
        return None

    @abstractmethod
    def complete(
        self,
        messages: list[dict[str, Any]],
        tools: list[ToolSpec],
        env: SandboxMCP,
    ) -> AgentTurn:
        raise NotImplementedError


def openai_tools_payload(tools: list[ToolSpec]) -> list[dict[str, Any]]:
    payload = []
    for tool in tools:
        payload.append(
            {
                "type": "function",
                "function": {
                    "name": tool.name,
                    "description": tool.description,
                    "parameters": tool.parameters
                    or {"type": "object", "properties": {}},
                },
            }
        )
    return payload
