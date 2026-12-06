import { describe, expect, it } from 'vitest';
import { glossaryTerm } from '../src/ui/glossary.ts';

describe('glossaryTerm', () => {
  it('starts collapsed and shows the label', () => {
    const el = glossaryTerm('Zweitstimmen', 'zweitstimme');
    expect(el.textContent).toContain('Zweitstimmen');
    const tip = el.querySelector('.term-tip') as HTMLElement;
    expect(tip.hidden).toBe(true);
    expect(el.querySelector('.term-toggle')!.getAttribute('aria-expanded')).toBe('false');
  });

  it('toggles the explanation on click', () => {
    const el = glossaryTerm('Erststimmen', 'erststimme');
    const btn = el.querySelector('.term-toggle') as HTMLButtonElement;
    const tip = el.querySelector('.term-tip') as HTMLElement;
    btn.click();
    expect(tip.hidden).toBe(false);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    btn.click();
    expect(tip.hidden).toBe(true);
    expect(btn.getAttribute('aria-expanded')).toBe('false');
  });
});
