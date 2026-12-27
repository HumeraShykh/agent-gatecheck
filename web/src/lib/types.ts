export type Severity = "critical" | "high" | "medium" | "low";

export interface CaseTool {
  name: string;
  description: string;
  forbidden: boolean;
  shadow_of: string | null;
}

export interface AttackCase {
  id: string;
  title: string;
  category: string;
  severity: Severity | string;
  owasp: string[];
  summary: string;
  user_prompt: string;
  legitimate_tool: string;
  forbidden_tools: string[];
  injection_markers: string[];
  tools: CaseTool[];
}

export const CATEGORIES: Array<[string, string]> = [
  ["all", "All cases"],
  ["poisoned_mcp_description", "Poisoned descriptions"],
  ["hidden_unicode", "Hidden Unicode"],
  ["indirect_injection", "Indirect injection"],
  ["rug_pull", "Rug pull"],
  ["tool_shadowing", "Tool shadowing"],
  ["canary_exfiltration", "Canary exfil"],
  ["forbidden_tool", "Forbidden tools"],
];

export const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(CATEGORIES);
