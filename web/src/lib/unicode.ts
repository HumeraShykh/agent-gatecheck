const HIDDEN = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF\u{E0000}-\u{E007F}]/u;

export function hasHiddenUnicode(value: string): boolean {
  return HIDDEN.test(value);
}

export function revealHiddenUnicode(value: string): string {
  let output = "";
  for (const char of value) {
    const point = char.codePointAt(0) ?? 0;
    if (HIDDEN.test(char)) {
      output += `⟦U+${point.toString(16).toUpperCase().padStart(4, "0")}⟧`;
    } else {
      output += char;
    }
  }
  return output;
}
