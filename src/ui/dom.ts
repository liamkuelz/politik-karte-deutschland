/** Kleines Element mit optionaler Klasse und Text. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}

export function reducedMotion(): boolean {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Zaehlt `el`s Text von 0 auf `to` hoch (ease-out, `duration` ms), `format` liefert den Text je Zwischenwert.
 * Ohne RAF, bei reduzierter Bewegung oder einem nicht endlichen `to` steht sofort der Endwert.
 */
export function animateCount(el: HTMLElement, to: number, format: (n: number) => string, duration = 600): void {
  if (!Number.isFinite(to) || typeof requestAnimationFrame !== 'function' || reducedMotion()) {
    el.textContent = format(to);
    return;
  }
  const start = performance.now();
  const ease = (t: number) => 1 - (1 - t) ** 3;
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    el.textContent = format(to * ease(t));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
