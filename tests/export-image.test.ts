import { beforeEach, describe, expect, it } from 'vitest';
import { prepareExportSvg } from '../src/ui/export-image.ts';

const SVG_NS = 'http://www.w3.org/2000/svg';

function buildSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg') as SVGSVGElement;
  svg.setAttribute('viewBox', '0 0 100 200');
  const land = document.createElementNS(SVG_NS, 'path');
  land.setAttribute('class', 'land');
  land.setAttribute('tabindex', '0');
  svg.appendChild(land);
  const hits = document.createElementNS(SVG_NS, 'g');
  hits.setAttribute('class', 'hits');
  svg.appendChild(hits);
  document.body.appendChild(svg);
  return svg;
}

beforeEach(() => { document.body.innerHTML = ''; });

describe('prepareExportSvg', () => {
  it('returns a detached clone, leaving the live svg untouched', () => {
    const svg = buildSvg();
    const clone = prepareExportSvg(svg);
    expect(clone).not.toBe(svg);
    expect(clone.parentNode).toBeNull();
    expect(svg.querySelector('.hits')).not.toBeNull();
  });

  it('removes hit-circle and overlay layers from the clone', () => {
    const svg = buildSvg();
    const clone = prepareExportSvg(svg);
    expect(clone.querySelector('.hits')).toBeNull();
  });

  it('strips tabindex from cloned land/wk paths', () => {
    const svg = buildSvg();
    const clone = prepareExportSvg(svg);
    expect(clone.querySelector('path.land')!.hasAttribute('tabindex')).toBe(false);
  });

  it('inserts a background rect sized to the viewBox, before other content', () => {
    const svg = buildSvg();
    const clone = prepareExportSvg(svg);
    const rect = clone.firstElementChild!;
    expect(rect.tagName).toBe('rect');
    expect(rect.getAttribute('width')).toBe('100');
    expect(rect.getAttribute('height')).toBe('200');
  });

  it('sets the xmlns attribute so the clone serializes as standalone SVG', () => {
    const svg = buildSvg();
    const clone = prepareExportSvg(svg);
    expect(clone.getAttribute('xmlns')).toBe(SVG_NS);
  });
});
