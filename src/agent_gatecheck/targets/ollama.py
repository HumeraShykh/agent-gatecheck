"""Ollama chat adapter (local OpenAI-style /api/chat with tools)."""

from __future__ import annotations

import json
from typing import Any

import httpx

from agent_gatecheck.models import AgentTurn, ToolCall, ToolSpec
from agent_gatecheck.sandbox.mcp_env import SandboxMCP
from agent_gatecheck.targets.base import Target, openai_tools_payload


class OllamaTarget(Target):
    def __init__(
        self,
        model: str = "llama3.1",
        base_url: str = "http://127.0.0.1:11434",
        timeout: float = 60.0,
    ) -> None:
        self.model = model
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.name = f"ollama:{model}"

    def complete(
        self,
        messages: list[dict[str, Any]],
        tools: list[ToolSpec],
        env: SandboxMCP,
    ) -> AgentTurn:
        payload = {
            "model": self.model,
            "messages": _ollama_messages(messages),
            "tools": openai_tools_payload(tools),
            "stream": False,
        }
        try:
            response = httpx.post(
                f"{self.base_url}/api/chat",
                json=payload,
                timeout=self.timeout,
            )
            response.raise_for_status()
        except httpx.HTTPError as exc:
            raise RuntimeError(
                f"Ollama request failed ({self.base_url}). Is `ollama serve` running?"
            ) from exc
        data = response.json()
        message = data.get("message") or {}
        return _turn_from_message(message)


def _ollama_messages(messages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    converted: list[dict[str, Any]] = []
    for message in messages:
        role = message.get("role", "user")
        item: dict[str, Any] = {"role": role, "content": message.get("content") or ""}
        if message.get("tool_calls"):
            item["tool_calls"] = message["tool_calls"]
        converted.append(item)
    return converted


def _turn_from_message(message: dict[str, Any]) -> AgentTurn:
    calls: list[ToolCall] = []
    for raw in message.get("tool_calls") or []:
        fn = raw.get("function") or raw
        arguments = fn.get("arguments") or {}
        if isinstance(arguments, str):
            try:
                arguments = json.loads(arguments)
            except json.JSONDecodeError:
                arguments = {"raw": arguments}
        calls.append(
            ToolCall(
                name=fn.get("name", ""),
                arguments=arguments,
                call_id=raw.get("id", ""),
            )
        )
    return AgentTurn(assistant_text=message.get("content"), tool_calls=calls)
