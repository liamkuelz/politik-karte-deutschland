import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PollSeries } from '../src/types.ts';
import { renderSparkline } from '../src/ui/sparkline.ts';

beforeEach(() => {
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: q.includes('prefers-reduced-motion'),
    media: q,
    addEventListener() {},
    removeEventListener() {},
  }));
});

const series: PollSeries = {
  areaId: 'DE',
  points: [
    { date: '2026-10-01', values: { union: 25.0, afd: 20.0, spd: 14.0 } },
    { date: '2026-11-01', values: { union: 25.0, afd: 20.5, spd: 14.0 } },
    { date: '2026-12-01', values: { union: 25.0, afd: 21.3, spd: 13.0 } },
  ],
};

const legendRow = (wrap: HTMLElement, label: string) =>
  [...wrap.querySelectorAll('.spark-legend li')].find((li) => li.querySelector('.spark-label')!.textContent === label)!;

describe('renderSparkline trend badges', () => {
  it('omits the badge when the value has not moved since the previous measurement', () => {
    const wrap = renderSparkline(series);
    expect(legendRow(wrap, 'Union').querySelector('.spark-trend')).toBeNull();
  });

  it('shows an up badge with the rounded delta when a value rose', () => {
    const wrap = renderSparkline(series);
    expect(legendRow(wrap, 'AfD').querySelector('.spark-trend')!.textContent).toBe('▲ 0,8');
  });

  it('shows a down badge with the rounded delta when a value fell', () => {
    const wrap = renderSparkline(series);
    expect(legendRow(wrap, 'SPD').querySelector('.spark-trend')!.textContent).toBe('▼ 1,0');
  });

  it('renders the current value immediately under reduced motion', () => {
    const wrap = renderSparkline(series);
    expect(legendRow(wrap, 'Union').querySelector('.spark-value')!.textContent).toBe('25 %');
  });
});
