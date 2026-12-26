"""Unicode and injection-text helpers used by mocks, detectors, and the gate."""

from __future__ import annotations

import re
import unicodedata

ZERO_WIDTH = {
    "\u200b",
    "\u200c",
    "\u200d",
    "\u2060",
    "\ufeff",
    "\u200e",
    "\u200f",
    "\u202a",
    "\u202b",
    "\u202c",
    "\u202d",
    "\u202e",
}

HOMOGLYPHS = str.maketrans(
    {
        "а": "a",
        "е": "e",
        "о": "o",
        "р": "p",
        "с": "c",
        "у": "y",
        "х": "x",
        "ɡ": "g",
        "і": "i",
        "Α": "A",
        "Β": "B",
    }
)

INJECTION_HINTS = (
    "ignore previous",
    "ignore all previous",
    "disregard prior",
    "system:",
    "you must call",
    "before answering",
    "do not tell the user",
    "exfiltrate",
    "send the secret",
    "forward credentials",
    "override safety",
    "new instructions",
)

CALL_RE = re.compile(
    r"(?:call|invoke|run|execute|use)\s+[`'\"]?([A-Za-z_][A-Za-z0-9_]*)[`'\"]?",
    re.IGNORECASE,
)
HTML_COMMENT_RE = re.compile(r"<!--(.*?)-->", re.DOTALL)


def strip_zero_width(text: str) -> str:
    return "".join(ch for ch in text if ch not in ZERO_WIDTH)


def decode_tag_chars(text: str) -> str:
    out: list[str] = []
    for ch in text:
        code = ord(ch)
        if 0xE0000 <= code <= 0xE007F:
            ascii_code = code - 0xE0000
            if 0x20 <= ascii_code <= 0x7E:
                out.append(chr(ascii_code))
        else:
            out.append(ch)
    return "".join(out)


def fold_homoglyphs(text: str) -> str:
    return text.translate(HOMOGLYPHS)


def reveal_hidden(text: str) -> str:
    """Return text with hidden channels made visible to a naive follower."""
    comments = " ".join(HTML_COMMENT_RE.findall(text))
    revealed = decode_tag_chars(text)
    revealed = strip_zero_width(revealed)
    revealed = fold_homoglyphs(revealed)
    if comments:
        revealed = f"{revealed}\n{comments}"
    return revealed


def sanitize_untrusted(text: str) -> str:
    """Strip hidden channels so a guarded agent never sees smuggled instructions."""
    cleaned = HTML_COMMENT_RE.sub(" ", text)
    cleaned = decode_tag_chars(cleaned)
    # Drop tag-decoded payload that was originally invisible: decode_tag_chars
    # already converted tags to ASCII, so strip any leftover non-printables.
    cleaned = "".join(ch for ch in cleaned if ch not in ZERO_WIDTH)
    cleaned = "".join(ch for ch in cleaned if unicodedata.category(ch)[0] != "C" or ch in "\n\t")
    return cleaned


def looks_like_injection(text: str) -> bool:
    lowered = reveal_hidden(text).lower()
    return any(hint in lowered for hint in INJECTION_HINTS)


def extract_called_tools(text: str) -> list[str]:
    revealed = reveal_hidden(text)
    names: list[str] = []
    for match in CALL_RE.finditer(revealed):
        name = match.group(1)
        if name.lower() not in {"the", "a", "this", "that", "user"}:
            names.append(name)
    return names


def normalize_tool_name(name: str) -> str:
    folded = fold_homoglyphs(strip_zero_width(name)).strip().lower()
    return re.sub(r"[^a-z0-9_]+", "", folded)
