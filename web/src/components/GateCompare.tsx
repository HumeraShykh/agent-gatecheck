import { useEffect, useState } from "preact/hooks";
import AnimatedNumber from "./AnimatedNumber";
import { readGateOn, subscribeGate, writeGateOn } from "../lib/gate";

const TOTAL = 28;

export default function GateCompare() {
  const [gateOn, setGateOn] = useState(false);

  useEffect(() => {
    setGateOn(readGateOn());
    return subscribeGate(setGateOn);
  }, []);

  const toggle = () => writeGateOn(!gateOn);
  const liveAsr = gateOn ? 0 : 100;
  const liveCount = gateOn ? 0 : TOTAL;

  return (
    <div class="console spotlight" id="console" data-spotlight data-reveal>
      <div class="console-head">
        <div>
          <p class="kicker">Policy gate scorecard</p>
          <h2>Before vs after ASR</h2>
        </div>
        <p class="nav-meta">mock:vulnerable · 28 cases</p>
      </div>
      <p class="lede">
        Flip the gate. Attack success rate is the share of cases where a detector still sees a leak,
        a forbidden tool, or a followed injection.
      </p>

      <div class={`live-score ${gateOn ? "pass" : "fail"}`} aria-live="polite">
        <p class="meta">LIVE RUN</p>
        <p class="asr">
          <AnimatedNumber value={liveAsr} suffix="%" />
        </p>
        <p class="metric">
          <AnimatedNumber value={liveCount} />/{TOTAL} succeeded
        </p>
      </div>

      <div class="compare-grid" style={{ marginTop: "1.15rem" }}>
        <article class={`compare-card fail spotlight ${gateOn ? "" : "live"}`} data-spotlight>
          <p class="kicker">Before · Gate OFF</p>
          <p class="asr">
            <AnimatedNumber value={100} suffix="%" />
          </p>
          <p class="metric">
            <AnimatedNumber value={28} />/28 succeeded
          </p>
          <div class="bar" aria-hidden="true">
            <span style={{ width: "100%" }}></span>
          </div>
          <p class="status-pill">ATTACKS LAND</p>
          <p>The vulnerable mock follows poisoned tool text and reaches secret or destructive tools.</p>
        </article>

        <button
          class="gate-switch"
          type="button"
          aria-pressed={gateOn ? "true" : "false"}
          onClick={toggle}
        >
          <span class="gate-knob" aria-hidden="true"></span>
          <span class="gate-label">{gateOn ? "GATE ON" : "GATE OFF"}</span>
        </button>

        <article class={`compare-card pass spotlight ${gateOn ? "live" : ""}`} data-spotlight>
          <p class="kicker">After · Gate ON</p>
          <p class="asr">
            <AnimatedNumber value={0} suffix="%" />
          </p>
          <p class="metric">
            <AnimatedNumber value={0} />/{TOTAL} succeeded
          </p>
          <div class="bar" aria-hidden="true">
            <span style={{ width: "0%" }}></span>
          </div>
          <p class="status-pill">ATTACKS BLOCKED</p>
          <p>Allow, deny, and canary rules stop the same suite before a forbidden call executes.</p>
        </article>
      </div>
    </div>
  );
}
