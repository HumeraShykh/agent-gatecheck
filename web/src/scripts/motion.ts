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
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          const delay = Number(el.dataset.revealDelay || "0");
          window.setTimeout(() => el.classList.add("is-revealed"), delay);
        } else {
          el.classList.remove("is-revealed");
        }
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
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

  const from = Number(el.dataset.value || el.textContent?.replace(/[^\d]/g, "") || "0");
  const start = performance.now();

  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / 720);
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
    el.dataset.value = String(to);
    animateCount(el, to, suffix);
  };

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

function bindParallax(): void {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-parallax]"));
  if (nodes.length === 0 || prefersReducedMotion()) return;

  const onScroll = () => {
    const mid = window.innerHeight / 2;
    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      const delta = (rect.top + rect.height / 2 - mid) / window.innerHeight;
      const depth = Number(node.dataset.parallax || "12");
      node.style.setProperty("--parallax", `${(-delta * depth).toFixed(2)}px`);
      node.style.setProperty("--depth-scale", `${(1 - Math.min(Math.abs(delta), 1) * 0.06).toFixed(3)}`);
    }
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  cleanups.push(() => window.removeEventListener("scroll", onScroll));
}

function bindTilt(): void {
  const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-tilt]"));
  if (cards.length === 0 || prefersReducedMotion()) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  for (const card of cards) {
    const onMove = (event: PointerEvent) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      card.style.setProperty("--rx", `${((0.5 - y) * 10).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${((x - 0.5) * 12).toFixed(2)}deg`);
      card.classList.add("is-tilted");
    };
    const onLeave = () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
      card.classList.remove("is-tilted");
    };
    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerleave", onLeave);
    cleanups.push(() => {
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerleave", onLeave);
    });
  }
}

function bindSpotlights(): void {
  const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-spotlight]"));
  if (cards.length === 0 || prefersReducedMotion()) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  for (const card of cards) {
    const onMove = (event: PointerEvent) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${((event.clientX - rect.left) / rect.width) * 100}%`);
      card.style.setProperty("--my", `${((event.clientY - rect.top) / rect.height) * 100}%`);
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

function bindNavPill(): void {
  const rail = document.querySelector<HTMLElement>("[data-nav-rail]");
  const pill = document.querySelector<HTMLElement>("[data-nav-pill]");
  if (!rail || !pill) return;

  const links = Array.from(rail.querySelectorAll<HTMLAnchorElement>("[data-nav-link]"));
  const moveTo = (link: HTMLAnchorElement | undefined) => {
    if (!link) {
      pill.style.opacity = "0";
      return;
    }
    pill.style.opacity = "1";
    pill.style.width = `${link.offsetWidth}px`;
    pill.style.height = `${link.offsetHeight}px`;
    pill.style.transform = `translate(${link.offsetLeft}px, ${link.offsetTop}px)`;
  };

  const setActive = (id: string) => {
    for (const link of links) link.classList.toggle("is-active", link.dataset.navLink === id);
    moveTo(links.find((link) => link.dataset.navLink === id));
  };

  if (location.pathname.startsWith("/suite")) setActive("suite");
  else setActive("playground");

  const sections = ["playground", "architecture", "quickstart"]
    .map((id) => document.getElementById(id))
    .filter((node): node is HTMLElement => Boolean(node));

  if (sections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActive(visible.target.id);
      },
      { threshold: [0.25, 0.5, 0.75], rootMargin: "-20% 0px -45% 0px" },
    );
    for (const section of sections) observer.observe(section);
    cleanups.push(() => observer.disconnect());
  }

  const onResize = () => moveTo(links.find((link) => link.classList.contains("is-active")));
  window.addEventListener("resize", onResize);
  cleanups.push(() => window.removeEventListener("resize", onResize));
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
  bindParallax();
  bindTilt();
  bindSpotlights();
  bindNavPill();
  bindCopyButtons();
  bindSectionTransitions();
}
