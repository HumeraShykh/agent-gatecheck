const EVENT = "gatecheck:gate";

export function readGateOn(): boolean {
  if (typeof document === "undefined") return false;
  return document.body.dataset.gate === "on";
}

export function writeGateOn(on: boolean): void {
  document.body.dataset.gate = on ? "on" : "off";
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { on } }));
}

export function subscribeGate(listener: (on: boolean) => void): () => void {
  const handler = (event: Event) => {
    listener(Boolean((event as CustomEvent<{ on: boolean }>).detail?.on));
  };
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
