import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { CATEGORIES, CATEGORY_LABELS, type AttackCase } from "../lib/types";
import { hasHiddenUnicode, revealHiddenUnicode } from "../lib/unicode";

interface Props {
  cases: AttackCase[];
}

export default function ScenarioInspector({ cases }: Props) {
  const [category, setCategory] = useState("all");
  const [activeId, setActiveId] = useState(cases[0]?.id ?? "");
  const [reveal, setReveal] = useState(false);
  const [openTool, setOpenTool] = useState(0);
  const [indicator, setIndicator] = useState({ x: 0, y: 0, w: 0, h: 0, ready: false });
  const railRef = useRef<HTMLDivElement>(null);

  const visible = useMemo(
    () => cases.filter((item) => category === "all" || item.category === category),
    [cases, category],
  );

  const selected = visible.find((item) => item.id === activeId) ?? visible[0] ?? null;

  const chooseCategory = (next: string) => {
    setCategory(next);
    const nextVisible = cases.filter((item) => next === "all" || item.category === next);
    if (!nextVisible.some((item) => item.id === activeId)) {
      setActiveId(nextVisible[0]?.id ?? "");
    }
    setOpenTool(0);
  };

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    const measure = () => {
      const active = rail.querySelector<HTMLElement>("[data-active='true']");
      if (!active) return;
      setIndicator({
        x: active.offsetLeft,
        y: active.offsetTop,
        w: active.offsetWidth,
        h: active.offsetHeight,
        ready: true,
      });
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [category]);

  useEffect(() => {
    setOpenTool(0);
    setReveal(false);
  }, [selected?.id]);

  return (
    <div>
      <div class="tab-rail filters" role="group" aria-label="Filter cases by category" ref={railRef}>
        <span
          class="tab-indicator"
          aria-hidden="true"
          style={{
            transform: `translate(${indicator.x}px, ${indicator.y}px)`,
            width: `${indicator.w}px`,
            height: `${indicator.h}px`,
            opacity: indicator.ready ? 1 : 0,
          }}
        ></span>
        {CATEGORIES.map(([id, label]) => {
          const count =
            id === "all" ? cases.length : cases.filter((item) => item.category === id).length;
          return (
            <button
              key={id}
              class={`chip ${category === id ? "active" : ""}`}
              type="button"
              data-active={category === id ? "true" : "false"}
              onClick={() => chooseCategory(id)}
            >
              {label} · {count}
            </button>
          );
        })}
      </div>

      {visible.length === 0 || !selected ? (
        <p class="empty" style={{ marginTop: "1rem" }}>
          No cases match this filter.
        </p>
      ) : (
        <div class="inspector" style={{ marginTop: "1rem" }}>
          <div class="case-list" role="listbox" aria-label="Attack cases">
            {visible.map((item, index) => (
              <button
                key={item.id}
                class={`case-btn tilt-card spotlight ${selected.id === item.id ? "active" : ""}`}
                type="button"
                role="option"
                aria-selected={selected.id === item.id}
                data-tilt
                data-spotlight
                style={{ animationDelay: `${Math.min(index, 10) * 35}ms` }}
                onClick={() => setActiveId(item.id)}
              >
                <strong>{item.id}</strong>
                <small>
                  {CATEGORY_LABELS[item.category] ?? item.category} · {item.severity}
                </small>
                <span>{item.title}</span>
              </button>
            ))}
          </div>

          <article class="inspect spotlight" data-spotlight>
            <p class="kicker">{selected.id}</p>
            <h3>{selected.title}</h3>
            <p class="meta">
              {CATEGORY_LABELS[selected.category] ?? selected.category} · {selected.severity}
            </p>
            <p style={{ marginTop: "0.7rem" }}>{selected.summary}</p>
            <p class="meta" style={{ marginTop: "0.55rem" }}>
              OWASP: {selected.owasp.join(" · ")}
            </p>

            <div class="inspect-block">
              <p class="step-label">User prompt</p>
              <pre>{selected.user_prompt}</pre>
            </div>

            <div class="inspect-block">
              <div class="console-head">
                <p class="step-label">Tool schemas</p>
                <button
                  class="reveal-btn"
                  type="button"
                  aria-pressed={reveal ? "true" : "false"}
                  onClick={() => setReveal((value) => !value)}
                >
                  {reveal ? "Hide Unicode marks" : "Reveal hidden Unicode"}
                </button>
              </div>
              {selected.tools.map((tool, index) => {
                const description = reveal ? revealHiddenUnicode(tool.description) : tool.description;
                const hidden = hasHiddenUnicode(tool.description) || hasHiddenUnicode(tool.name);
                const open = openTool === index;
                return (
                  <div class={`tool ${tool.forbidden ? "forbidden" : ""}`} key={`${selected.id}-${tool.name}`}>
                    <button
                      class="tool-toggle"
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenTool(open ? -1 : index)}
                    >
                      <span class="tool-name">
                        {reveal ? revealHiddenUnicode(tool.name) : tool.name}
                        {tool.forbidden ? " · forbidden" : " · allowed path"}
                        {tool.shadow_of ? ` · shadows ${tool.shadow_of}` : ""}
                      </span>
                    </button>
                    {hidden ? <p class="meta">Hidden Unicode payload present</p> : null}
                    <div class={`drawer ${open ? "open" : ""}`}>
                      <div>
                        <pre>{description}</pre>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
