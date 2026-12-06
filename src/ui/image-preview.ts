import { h } from './dom.ts';

const ROOT_ID = 'image-preview-root';

function root(): HTMLElement {
  let el = document.getElementById(ROOT_ID);
  if (!el) {
    el = h('div');
    el.id = ROOT_ID;
    document.body.appendChild(el);
  }
  return el;
}

/**
 * Grossansicht eines bereits gerenderten Bildes (z. B. der exportierten Karte): kein Download-Knopf,
 * sondern ein Hinweis, das Bild per Rechtsklick/langem Antippen zu sichern - dieselbe Idee wie die
 * Foto-Grossansicht einer Person, nur mit eigenem, von den Karten unabhaengigem Overlay.
 */
export function showImagePreview(src: string, alt: string, onClose: () => void): void {
  const box = h('div', 'photo-lightbox');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', alt);
  const backdrop = h('div', 'photo-lightbox-backdrop');
  const img = document.createElement('img');
  img.className = 'photo-lightbox-img';
  img.src = src;
  img.alt = alt;
  const hint = h('p', 'photo-lightbox-credit', 'Zum Sichern: Rechtsklick → „Bild speichern unter …“ (am Smartphone: lange antippen).');
  const closeBtn = h('button', 'photo-lightbox-close', '×');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Bildvorschau schließen');

  const close = () => {
    box.remove();
    document.removeEventListener('keydown', onKey);
    onClose();
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
  backdrop.addEventListener('click', close);
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', onKey);

  box.append(backdrop, img, hint, closeBtn);
  root().replaceChildren(box);
  closeBtn.focus({ preventScroll: true });
}
