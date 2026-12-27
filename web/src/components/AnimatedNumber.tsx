import { useEffect, useRef, useState } from "preact/hooks";

interface Props {
  value: number;
  suffix?: string;
  duration?: number;
  class?: string;
}

export default function AnimatedNumber({ value, suffix = "", duration = 720, class: className }: Props) {
  const [shown, setShown] = useState(value);
  const fromRef = useRef(value);
  const hydrated = useRef(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShown(value);
      fromRef.current = value;
      hydrated.current = true;
      return;
    }

    if (!hydrated.current) {
      hydrated.current = true;
      fromRef.current = value;
      setShown(value);
      return;
    }

    const from = fromRef.current;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      setShown(Math.round(from + (value - from) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
      else fromRef.current = value;
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  return (
    <span class={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {shown}
      {suffix}
    </span>
  );
}
