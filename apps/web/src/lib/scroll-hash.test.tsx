import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOUNT_SECTIONS_EVENT, seekAnchor } from './scroll-hash';

describe('seekAnchor', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('asks sections to mount, waits for the element, then scrolls to it', async () => {
    const scrollTo = vi.fn();
    window.scrollTo = scrollTo;
    const mounted = vi.fn();
    window.addEventListener(MOUNT_SECTIONS_EVENT, mounted);
    const cancel = seekAnchor('faq');
    expect(mounted).toHaveBeenCalled();
    const el = document.createElement('section');
    el.id = 'faq';
    document.body.append(el);
    await vi.waitFor(() => expect(scrollTo).toHaveBeenCalled());
    cancel();
    window.removeEventListener(MOUNT_SECTIONS_EVENT, mounted);
  });
});
