import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { showImagePreview } from '../src/ui/image-preview.ts';

beforeEach(() => { document.body.innerHTML = ''; });
afterEach(() => { document.body.innerHTML = ''; });

describe('showImagePreview', () => {
  it('shows the image with alt text and a save-it-yourself hint, no download link', () => {
    showImagePreview('blob:x', 'Karte: Deutschland', vi.fn());
    const box = document.querySelector<HTMLElement>('.photo-lightbox')!;
    expect(box).not.toBeNull();
    const img = box.querySelector('img')!;
    expect(img.src).toBe('blob:x');
    expect(img.alt).toBe('Karte: Deutschland');
    expect(box.textContent).toContain('Rechtsklick');
    expect(box.querySelector('a, a[href]')).toBeNull();
  });

  it('close button closes the preview and calls onClose', () => {
    const onClose = vi.fn();
    showImagePreview('blob:x', 'alt', onClose);
    document.querySelector<HTMLElement>('.photo-lightbox-close')!.click();
    expect(document.querySelector('.photo-lightbox')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('backdrop click closes the preview', () => {
    const onClose = vi.fn();
    showImagePreview('blob:x', 'alt', onClose);
    document.querySelector<HTMLElement>('.photo-lightbox-backdrop')!.click();
    expect(document.querySelector('.photo-lightbox')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Escape key closes the preview', () => {
    const onClose = vi.fn();
    showImagePreview('blob:x', 'alt', onClose);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('.photo-lightbox')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('focuses the close button on open', () => {
    showImagePreview('blob:x', 'alt', vi.fn());
    expect(document.activeElement).toBe(document.querySelector('.photo-lightbox-close'));
  });

  it('opening a second preview replaces the first', () => {
    showImagePreview('blob:a', 'a', vi.fn());
    showImagePreview('blob:b', 'b', vi.fn());
    const boxes = document.querySelectorAll('.photo-lightbox');
    expect(boxes.length).toBe(1);
    expect(boxes[0].querySelector('img')!.src).toBe('blob:b');
  });
});
