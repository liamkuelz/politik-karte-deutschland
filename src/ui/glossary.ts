import { h } from './dom.ts';

/** Kurzerklaerungen zu Wahlbegriffen, in eigenen Worten, ohne Wertung. */
const GLOSSARY = {
  erststimme: 'Mit der Erststimme wählt man die Kandidatin oder den Kandidaten im eigenen Wahlkreis direkt – wer hier die meisten Stimmen bekommt, zieht ins Parlament ein.',
  zweitstimme: 'Die Zweitstimme geht an eine Partei. Sie bestimmt, wie viele Sitze jede Partei im Parlament bekommt, und ist damit die wahlentscheidende Stimme.',
  direktmandat: 'Ein Direktmandat ist der Sitz, den eine Kandidatin oder ein Kandidat durch den Sieg der Erststimmen im eigenen Wahlkreis gewinnt.',
} as const;

export type GlossaryKey = keyof typeof GLOSSARY;

/**
 * `label` gefolgt von einem kleinen "?"-Knopf, der beim Klick die Kurzerklaerung aus `GLOSSARY` ein-
 * und ausblendet. Button und Erklaerung sind reine Inline-Elemente, das Ergebnis passt also auch in
 * eine Ueberschrift (`<h3>` erlaubt kein `<details>`/`<p>` als Kind).
 */
export function glossaryTerm(label: string, key: GlossaryKey): HTMLElement {
  const wrap = h('span', 'term');
  wrap.append(label);
  const btn = h('button', 'term-toggle', '?');
  btn.type = 'button';
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', `Begriff erklären: ${label}`);
  const tip = h('span', 'term-tip', GLOSSARY[key]);
  tip.hidden = true;
  btn.addEventListener('click', () => {
    tip.hidden = !tip.hidden;
    btn.setAttribute('aria-expanded', String(!tip.hidden));
  });
  wrap.append(btn, tip);
  return wrap;
}
