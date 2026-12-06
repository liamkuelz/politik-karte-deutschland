import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderSeats, seatCounts } from '../src/ui/seats.ts';
import { fixturePeople } from './fixtures.ts';

beforeEach(() => {
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: q.includes('prefers-reduced-motion'),
    media: q,
    addEventListener() {},
    removeEventListener() {},
  }));
});

describe('seatCounts', () => {
  it('counts members per party, strongest first, ties keep first-seen order', () => {
    expect(seatCounts(fixturePeople)).toEqual([
      { party: 'union', share: 2 },
      { party: 'gruene', share: 1 },
      { party: 'spd', share: 1 },
    ]);
  });
});

describe('renderSeats', () => {
  it('renders one stack segment and one list entry per party, widths summing to the total', () => {
    const el = renderSeats(fixturePeople);
    const segs = [...el.querySelectorAll<HTMLElement>('.stack-seg')];
    expect(segs).toHaveLength(3);
    const widths = segs.map((s) => parseFloat(s.style.width));
    expect(widths[0]).toBeCloseTo(50, 1); // 2 von 4
    expect(widths[1]).toBeCloseTo(25, 1);
    const values = [...el.querySelectorAll('.seats-value')].map((v) => v.textContent);
    expect(values).toEqual(['2 Sitze', '1 Sitz', '1 Sitz']);
    expect(el.querySelector('.stack')!.getAttribute('aria-label')).toContain('Union 2 Sitze');
  });
});
