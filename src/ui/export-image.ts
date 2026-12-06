const SVG_NS = 'http://www.w3.org/2000/svg';

function resolvedVar(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/**
 * Eigenstaendige Kopie der Karte zum Export: Rand/Deckkraft der Flaechen kommen normalerweise aus
 * `styles.css` (inkl. `var(--bg)`), die ein freistehendes SVG (ohne das Dokument) nicht aufloesen
 * kann - deshalb werden sie hier je Element als tatsaechlich berechneter Wert fest eingetragen.
 * Hover-/Fokus-Overlay und die unsichtbaren Trefferkreise gehoeren nicht in einen Schnappschuss.
 */
export function prepareExportSvg(svg: SVGSVGElement): SVGSVGElement {
  const bg = resolvedVar('--bg', '#07080a');
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const live = svg.querySelectorAll<SVGPathElement>('path.land, path.wk');
  const cloned = clone.querySelectorAll<SVGPathElement>('path.land, path.wk');
  live.forEach((el, i) => {
    const cs = getComputedStyle(el);
    const target = cloned[i];
    target.setAttribute('stroke', cs.stroke);
    target.setAttribute('stroke-width', cs.strokeWidth);
    target.setAttribute('fill-opacity', cs.fillOpacity);
    target.setAttribute('opacity', cs.opacity);
    target.removeAttribute('tabindex');
  });
  clone.querySelectorAll('.hits, .overlay').forEach((n) => n.remove());
  const vb = svg.viewBox.baseVal;
  const w = vb && vb.width ? vb.width : svg.clientWidth || 800;
  const h = vb && vb.height ? vb.height : svg.clientHeight || 1000;
  const rect = document.createElementNS(SVG_NS, 'rect');
  rect.setAttribute('width', String(w));
  rect.setAttribute('height', String(h));
  rect.setAttribute('fill', bg);
  clone.insertBefore(rect, clone.firstChild);
  clone.setAttribute('xmlns', SVG_NS);
  return clone;
}

/**
 * Aktuelle Kartenansicht als PNG rendern. Liefert nur den Blob zurueck (keinen Download-Trigger: die
 * Seite erzeugt keinen Download-Link oder Popup - stattdessen zeigt der Aufrufer das Bild gross an,
 * damit es per Rechtsklick/langes Antippen gespeichert werden kann, wie bei der Foto-Grossansicht).
 */
export async function renderMapImage(svg: SVGSVGElement, scale = 2): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  if (typeof canvas.getContext !== 'function' || typeof canvas.toBlob !== 'function') return null;
  const clone = prepareExportSvg(svg);
  const vb = svg.viewBox.baseVal;
  const w = vb && vb.width ? vb.width : svg.clientWidth || 800;
  const h = vb && vb.height ? vb.height : svg.clientHeight || 1000;
  const svgText = new XMLSerializer().serializeToString(clone);
  const img = new Image();
  const loaded = new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error('Bild konnte nicht geladen werden'));
  });
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
  await loaded;
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
}
