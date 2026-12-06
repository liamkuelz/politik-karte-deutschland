import { describe, expect, it } from 'vitest';
import { renderCompare } from '../src/ui/compare.ts';
import { fixtureData } from './fixtures.ts';

const optionLabels = (sel: HTMLSelectElement) => [...sel.options].map((o) => o.textContent);

describe('renderCompare', () => {
  it('lists Deutschland, every Land and every Wahlkreis as options in both selects', () => {
    const el = renderCompare(fixtureData);
    const selects = [...el.querySelectorAll<HTMLSelectElement>('.compare-select')];
    expect(selects).toHaveLength(2);
    const labels = optionLabels(selects[0]);
    expect(labels).toContain('Deutschland');
    expect(labels).toContain('Baden-Württemberg');
    expect(labels).toContain('Bayern');
    expect(labels).toContain('München-West (BY)');
    expect(labels).toContain('Stuttgart I (BW)');
  });

  it('defaults to two different areas and renders a bar plus table row per party for each', () => {
    const el = renderCompare(fixtureData);
    expect(el.querySelectorAll('.stack-row')).toHaveLength(2);
    expect(el.querySelector('table')).not.toBeNull();
    expect(el.querySelectorAll('tbody tr').length).toBeGreaterThan(0);
  });

  it('switching the first select updates its bar and the table header', () => {
    const el = renderCompare(fixtureData);
    const [first] = [...el.querySelectorAll<HTMLSelectElement>('.compare-select')];
    first.value = 'land:BY';
    first.dispatchEvent(new Event('change', { bubbles: true }));
    expect(el.querySelector('.stack-row .stack-label')!.textContent).toBe('Bayern');
    expect(el.querySelector('th')!.textContent).toBe('Partei');
    const headers = [...el.querySelectorAll('th')].map((th) => th.textContent);
    expect(headers).toContain('Bayern');
  });
});
