import type { AppData } from '../data.ts';
import { applyPartyEdge, partyColor, partyLabel } from '../parties.ts';
import type { PartyId, PartyResult } from '../types.ts';
import { sortResults } from './bars.ts';
import type { CardContext } from './clickables.ts';
import { partyName } from './clickables.ts';
import { h } from './dom.ts';
import { fmtPct } from './format.ts';
import { renderTable } from './table.ts';
import { partyDot } from './tiles.ts';

interface Area { value: string; label: string; second: PartyResult[] }

/** Alle vergleichbaren Gebiete: Bund, jedes Bundesland, jeder Wahlkreis (Zweitstimmen Bundestagswahl). */
function areas(data: AppData): Area[] {
  const out: Area[] = [{ value: 'de', label: 'Deutschland', second: data.bund.second }];
  for (const land of [...data.laender].sort((a, b) => a.name.localeCompare(b.name, 'de'))) {
    out.push({ value: `land:${land.id}`, label: land.name, second: land.bundestag.second });
  }
  for (const wk of [...data.wahlkreise].sort((a, b) => a.id - b.id)) {
    out.push({ value: `wk:${wk.id}`, label: `${wk.name} (${wk.landId})`, second: wk.second });
  }
  return out;
}

function select(areaList: Area[], picked: string, onChange: (value: string) => void): HTMLSelectElement {
  const sel = h('select', 'compare-select');
  for (const a of areaList) {
    const opt = h('option', undefined, a.label);
    opt.value = a.value;
    opt.selected = a.value === picked;
    sel.append(opt);
  }
  sel.addEventListener('change', () => onChange(sel.value));
  return sel;
}

function bar(label: string, results: PartyResult[], ctx?: CardContext): HTMLElement {
  const row = h('div', 'stack-row');
  const sorted = sortResults(results);
  const track = h('div', 'stack');
  track.setAttribute('role', 'img');
  track.setAttribute('aria-label', `${label}: ${sorted.map((r) => `${partyLabel(r.party)} ${fmtPct(r.share)}`).join(', ')}`);
  for (const r of sorted) {
    const seg = h('span', 'stack-seg');
    seg.style.width = `${+Math.max(0, Math.min(100, r.share)).toFixed(2)}%`;
    seg.style.backgroundColor = partyColor(r.party);
    applyPartyEdge(seg, r.party);
    seg.title = `${partyLabel(r.party)} ${fmtPct(r.share)}`;
    track.append(seg);
  }
  row.append(h('span', 'stack-label', label), track);
  return row;
}

/**
 * Vergleichsmodus: zwei frei waehlbare Gebiete (Bund, Land oder Wahlkreis) nebeneinander, als
 * gestapelte Balken (Zweitstimmen) plus Tabelle. Rein clientseitig, keine Navigation/URL-Aenderung.
 */
export function renderCompare(data: AppData, ctx?: CardContext): HTMLElement {
  const list = areas(data);
  const wrap = h('div', 'compare');
  const picksRow = h('div', 'compare-picks');
  const bars = h('div', 'compare-bars');
  const tableBox = h('div');

  let left = list[1]?.value ?? list[0].value;
  let right = list[2]?.value ?? list[0].value;
  const find = (v: string) => list.find((a) => a.value === v) ?? list[0];

  function update() {
    const l = find(left);
    const r = find(right);
    bars.replaceChildren(bar(l.label, l.second, ctx), bar(r.label, r.second, ctx));
    const parties = sortResults([...l.second, ...r.second.filter((rr) => !l.second.some((ll) => ll.party === rr.party))])
      .map((row) => row.party);
    const { table, body } = renderTable(
      [{ label: 'Partei' }, { label: l.label, num: true }, { label: r.label, num: true }], 'dash-table compact');
    const shareOf = (area: Area, p: PartyId) => area.second.find((row) => row.party === p)?.share;
    for (const p of parties) {
      const tr = h('tr');
      const name = h('td', 'party-cell');
      name.append(partyDot(p), partyName(p, partyLabel(p), ctx));
      tr.append(name, h('td', 'num', fmtPct(shareOf(l, p))), h('td', 'num', fmtPct(shareOf(r, p))));
      body.append(tr);
    }
    tableBox.replaceChildren(table);
  }

  const leftSelect = select(list, left, (v) => { left = v; update(); });
  const rightSelect = select(list, right, (v) => { right = v; update(); });
  const leftLabel = h('label', 'compare-label', 'Erstes Gebiet');
  leftLabel.append(leftSelect);
  const rightLabel = h('label', 'compare-label', 'Zweites Gebiet');
  rightLabel.append(rightSelect);
  picksRow.append(leftLabel, rightLabel);

  update();
  wrap.append(picksRow, bars, tableBox);
  return wrap;
}
