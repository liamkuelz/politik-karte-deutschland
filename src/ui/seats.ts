import { applyPartyEdge, partyColor, partyLabel } from '../parties.ts';
import type { Person } from '../types.ts';
import { sortResults } from './bars.ts';
import type { CardContext } from './clickables.ts';
import { partyName } from './clickables.ts';
import { animateCount, h } from './dom.ts';

const fmtSeats = (n: number) => `${Math.round(n)} ${Math.round(n) === 1 ? 'Sitz' : 'Sitze'}`;

/** Sitzzahl je Partei, absteigend ("Sonstige"/fraktionslos zuletzt), aus den aktuellen Bundestagsmitgliedern. */
export function seatCounts(people: Person[]) {
  const counts = new Map<Person['party'], number>();
  for (const p of people) counts.set(p.party, (counts.get(p.party) ?? 0) + 1);
  return sortResults([...counts].map(([party, seats]) => ({ party, share: seats })));
}

/**
 * Sitzverteilung des Bundestages: ein 100%-Balken (gleiche Optik wie `renderStackedComparison`) plus
 * Liste der Sitzzahlen je Partei. `people` sind die aktuellen Mitglieder, nicht die Wahlergebnisse.
 */
export function renderSeats(people: Person[], ctx?: CardContext): HTMLElement {
  const rows = seatCounts(people);
  const total = Math.max(1, people.length);

  const bar = h('div', 'stack');
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', `Sitzverteilung Bundestag: ${rows.map((r) => `${partyLabel(r.party)} ${fmtSeats(r.share)}`).join(', ')}`);
  for (const r of rows) {
    const seg = h('span', 'stack-seg');
    seg.style.width = `${+((r.share / total) * 100).toFixed(2)}%`;
    seg.style.backgroundColor = partyColor(r.party);
    applyPartyEdge(seg, r.party);
    seg.title = `${partyLabel(r.party)}: ${fmtSeats(r.share)}`;
    bar.append(seg);
  }

  const list = h('ul', 'seats-list');
  for (const r of rows) {
    const li = h('li', 'seats-item');
    const dot = h('span', 'dot');
    dot.style.backgroundColor = partyColor(r.party);
    applyPartyEdge(dot, r.party);
    const value = h('span', 'seats-value');
    animateCount(value, r.share, fmtSeats);
    li.append(dot, partyName(r.party, partyLabel(r.party), ctx, 'seats-label'), value);
    list.append(li);
  }

  const wrap = h('div', 'seats');
  wrap.append(bar, list);
  return wrap;
}
