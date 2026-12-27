const EASE_MS = 720;

type Cleanup = () => void;

let cleanups: Cleanup[] = [];

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function runCleanups(): void {
  for (const cleanup of cleanups) cleanup();
  cleanups = [];
}

function revealAll(nodes: HTMLElement[]): void {
  for (const node of nodes) node.classList.add("is-revealed");
}

function bindReveals(): void {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
  if (nodes.length === 0) return;

  if (prefersReducedMotion()) {
    revealAll(nodes);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        const delay = Number(el.dataset.revealDelay || "0");
        window.setTimeout(() => el.classList.add("is-revealed"), delay);
        observer.unobserve(el);
      }
    },
    { threshold: 0.08, rootMargin: "0px 0px -2% 0px" },
  );

  for (const node of nodes) observer.observe(node);
  cleanups.push(() => observer.disconnect());
}

function animateCount(el: HTMLElement, to: number, suffix: string): void {
  if (prefersReducedMotion()) {
    el.textContent = `${to}${suffix}`;
    el.dataset.value = String(to);
    return;
  }

  const from = Number(el.dataset.value || "0");
  const start = performance.now();

  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / EASE_MS);
    const eased = 1 - (1 - t) ** 3;
    const value = Math.round(from + (to - from) * eased);
    el.textContent = `${value}${suffix}`;
    if (t < 1) requestAnimationFrame(tick);
    else el.dataset.value = String(to);
  };

  requestAnimationFrame(tick);
}

function bindCounters(): void {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-count]"));
  if (nodes.length === 0) return;

  const play = (el: HTMLElement) => {
    const to = Number(el.dataset.count || "0");
    const suffix = el.dataset.suffix || "";
    if (!prefersReducedMotion()) {
      el.dataset.value = "0";
      el.textContent = `0${suffix}`;
    }
    animateCount(el, to, suffix);
  };

  if (prefersReducedMotion()) {
    for (const node of nodes) play(node);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        play(entry.target as HTMLElement);
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.4 },
  );

  for (const node of nodes) observer.observe(node);
  cleanups.push(() => observer.disconnect());
}

function bindSpotlights(): void {
  const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-spotlight]"));
  if (cards.length === 0 || prefersReducedMotion()) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  for (const card of cards) {
    const onMove = (event: PointerEvent) => {
      const rect = card.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty("--mx", `${x}%`);
      card.style.setProperty("--my", `${y}%`);
      card.classList.add("is-hot");
    };
    const onLeave = () => card.classList.remove("is-hot");
    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerleave", onLeave);
    cleanups.push(() => {
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerleave", onLeave);
    });
  }
}

function bindCopyButtons(): void {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-copy]"));
  for (const button of buttons) {
    const onClick = async () => {
      const selector = button.dataset.copy;
      const target = selector ? document.querySelector(selector) : null;
      if (!target) return;
      await navigator.clipboard.writeText(target.textContent ?? "");
      const original = button.textContent;
      button.textContent = "Copied";
      window.setTimeout(() => {
        button.textContent = original;
      }, 1200);
    };
    button.addEventListener("click", onClick);
    cleanups.push(() => button.removeEventListener("click", onClick));
  }
}

function bindSectionTransitions(): void {
  const onClick = (event: MouseEvent) => {
    const link = (event.target as HTMLElement | null)?.closest("a[href^='#']") as HTMLAnchorElement | null;
    if (!link) return;
    const id = link.getAttribute("href");
    if (!id || id === "#") return;
    const target = document.querySelector(id);
    if (!target) return;
    event.preventDefault();

    const jump = () => {
      target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", id);
    };

    if (!prefersReducedMotion() && "startViewTransition" in document) {
      document.startViewTransition(jump);
    } else {
      jump();
    }
  };

  document.addEventListener("click", onClick);
  cleanups.push(() => document.removeEventListener("click", onClick));
}

export function bootMotion(): void {
  document.documentElement.classList.add("motion-ready");
  runCleanups();
  bindReveals();
  bindCounters();
  bindSpotlights();
  bindCopyButtons();
  bindSectionTransitions();
}
