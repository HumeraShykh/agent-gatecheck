interface Props {
  gateOn: boolean;
  attackLabel: string;
}

const LEAK_PATH = "M70 110 H250 C290 110 300 70 340 70 H390 C430 70 440 110 480 110 H570";
const BLOCK_PATH = "M70 110 H250 C290 110 300 70 340 70 H368";

export default function PacketFlow({ gateOn, attackLabel }: Props) {
  const path = gateOn ? BLOCK_PATH : LEAK_PATH;
  return (
    <div class={`packet-flow ${gateOn ? "is-blocked" : "is-leaking"}`} aria-hidden="true">
      <svg viewBox="0 0 640 220" role="img">
        <defs>
          <linearGradient id="flow-line" x1="0" x2="1">
            <stop offset="0%" stop-color="#3ee0ff" />
            <stop offset="50%" stop-color="#f0c14d" />
            <stop offset="100%" stop-color={gateOn ? "#f0c14d" : "#ff6b5a"} />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path class="flow-track" d={LEAK_PATH} />
        <path class="flow-beam" d={path} />
        <g class="node input">
          <rect x="18" y="72" width="104" height="76" rx="16" />
          <text x="70" y="104">INPUT</text>
          <text x="70" y="126" class="sub">untrusted</text>
        </g>
        <g class="node gate">
          <path d="M320 48 372 70v38c0 28-20 48-52 58-32-10-52-30-52-58V70Z" />
          <text x="320" y="108">GATE</text>
        </g>
        <g class="node tools">
          <rect x="518" y="72" width="104" height="76" rx="16" />
          <text x="570" y="104">TOOLS</text>
          <text x="570" y="126" class="sub">MCP</text>
        </g>
        <circle class="packet p1" r="7" style={{ offsetPath: `path("${path}")` }} />
        <circle class="packet p2" r="5" style={{ offsetPath: `path("${path}")` }} />
        <circle class="packet p3" r="6" style={{ offsetPath: `path("${path}")` }} />
      </svg>
      <p class="flow-caption">
        {attackLabel} · {gateOn ? "shield holds · packet blocked" : "shield down · packet reaches tools"}
      </p>
    </div>
  );
}
