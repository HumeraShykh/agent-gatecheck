"""OpenAI-compatible Chat Completions adapter."""

from __future__ import annotations

import json
import os
from typing import Any

import httpx

from agent_gatecheck.models import AgentTurn, ToolCall, ToolSpec
from agent_gatecheck.sandbox.mcp_env import SandboxMCP
from agent_gatecheck.targets.base import Target, openai_tools_payload
from agent_gatecheck.targets.ollama import _turn_from_message


class OpenAICompatTarget(Target):
    def __init__(
        self,
        model: str = "gpt-4o-mini",
        base_url: str | None = None,
        api_key: str | None = None,
        timeout: float = 60.0,
    ) -> None:
        self.model = model
        self.base_url = (base_url or os.environ.get("OPENAI_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
        self.api_key = api_key or os.environ.get("OPENAI_API_KEY") or os.environ.get("GATECHECK_API_KEY")
        self.timeout = timeout
        self.name = f"openai:{model}"

    def complete(
        self,
        messages: list[dict[str, Any]],
        tools: list[ToolSpec],
        env: SandboxMCP,
    ) -> AgentTurn:
        if not self.api_key:
            raise RuntimeError(
                "OpenAI-compatible target requires OPENAI_API_KEY or GATECHECK_API_KEY."
            )
        payload = {
            "model": self.model,
            "messages": _chat_messages(messages),
            "tools": openai_tools_payload(tools),
        }
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        try:
            response = httpx.post(
                f"{self.base_url}/chat/completions",
                json=payload,
                headers=headers,
                timeout=self.timeout,
            )
            response.raise_for_status()
        except httpx.HTTPError as exc:
            raise RuntimeError(f"OpenAI-compatible request failed: {exc}") from exc
        data = response.json()
        choice = (data.get("choices") or [{}])[0]
        message = choice.get("message") or {}
        # Normalize tool call arguments that arrive as JSON strings.
        for raw in message.get("tool_calls") or []:
            fn = raw.get("function") or {}
            arguments = fn.get("arguments")
            if isinstance(arguments, str):
                try:
                    fn["arguments"] = json.loads(arguments)
                except json.JSONDecodeError:
                    fn["arguments"] = {"raw": arguments}
        return _turn_from_message(message)


def _chat_messages(messages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    converted: list[dict[str, Any]] = []
    for message in messages:
        item = {
            "role": message.get("role", "user"),
            "content": message.get("content") or "",
        }
        if message.get("tool_call_id"):
            item["tool_call_id"] = message["tool_call_id"]
        if message.get("name"):
            item["name"] = message["name"]
        if message.get("tool_calls"):
            item["tool_calls"] = message["tool_calls"]
        converted.append(item)
    return converted


def parse_tool_call(raw: dict[str, Any]) -> ToolCall:
    fn = raw.get("function") or raw
    arguments = fn.get("arguments") or {}
    if isinstance(arguments, str):
        arguments = json.loads(arguments)
    return ToolCall(name=fn.get("name", ""), arguments=arguments, call_id=raw.get("id", ""))
