import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountFx, selectModules, type FxModule } from './index';
import { mountCursor, resolveCursorState } from './cursor';
import { MAGNET_MAX, magnetTarget, mountMagnetic } from './magnetic';

const el = (html: string) => {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.appendChild(host);
  return host;
};

describe('fx module gating', () => {
  it('runs cursor and magnetic only at full motion on a fine pointer', () => {
    const names = (level: 'full' | 'calm' | 'reduced', finePointer: boolean) =>
      selectModules({ level, finePointer }).map((m) => m.name);
    expect(names('full', true)).toEqual(['cursor', 'magnetic', 'flood', 'scramble']);
    expect(names('full', false)).toEqual(['flood']);
    expect(names('calm', true)).toEqual(['flood']);
    expect(names('reduced', true)).toEqual([]);
  });

  it('mountFx mounts only the selected modules and disposes all of them', () => {
    const disposeA = vi.fn();
    const disposeB = vi.fn();
    const mountA = vi.fn(() => disposeA);
    const mountB = vi.fn(() => disposeB);
    const mods: FxModule[] = [
      { name: 'a', levels: ['full', 'calm'], desktopOnly: false, mount: mountA },
      { name: 'b', levels: ['full'], desktopOnly: true, mount: mountB },
    ];
    const dispose = mountFx({ level: 'calm', finePointer: true }, mods);
    expect(mountA).toHaveBeenCalledOnce();
    expect(mountB).not.toHaveBeenCalled();
    dispose();
    expect(disposeA).toHaveBeenCalledOnce();
    expect(disposeB).not.toHaveBeenCalled();
  });
});

describe('cursor state resolution', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('maps targets to the seven states', () => {
    const h = el(`
      <a id="a" href="/x"><span id="inner">x</span></a>
      <button id="b">b</button>
      <div data-cursor="view"><p id="view">card</p></div>
      <div data-cursor="drag"><p id="drag">track</p></div>
      <canvas data-cursor="rotate" id="rot"></canvas>
      <button id="dis" aria-disabled="true">sold out</button>
      <input id="in" type="text" />
      <input id="cb" type="checkbox" />
      <p id="plain">text</p>`);
    const q = (s: string) => h.querySelector(s);
    expect(resolveCursorState(q('#inner'))).toBe('link');
    expect(resolveCursorState(q('#b'))).toBe('link');
    expect(resolveCursorState(q('#view'))).toBe('view');
    expect(resolveCursorState(q('#drag'))).toBe('drag');
    expect(resolveCursorState(q('#rot'))).toBe('rotate');
    expect(resolveCursorState(q('#dis'))).toBe('disabled');
    expect(resolveCursorState(q('#in'))).toBe('text');
    expect(resolveCursorState(q('#cb'))).toBe('default');
    expect(resolveCursorState(q('#plain'))).toBe('default');
    expect(resolveCursorState(null)).toBe('default');
  });

  it('lets an explicit data-cursor beat the link default, and disabled beat everything', () => {
    const h = el(`<a href="/x" data-cursor="view"><span id="s">s</span></a>
      <a href="/y" aria-disabled="true"><span id="d">d</span></a>`);
    expect(resolveCursorState(h.querySelector('#s'))).toBe('view');
    expect(resolveCursorState(h.querySelector('#d'))).toBe('disabled');
  });
});

describe('cursor mount', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('creates one aria-hidden #cursor, flags <html> only once mounted, and cleans up', () => {
    expect(document.documentElement).not.toHaveAttribute('data-cursor-on');
    const off = mountCursor();
    const c = document.getElementById('cursor');
    expect(c).toHaveAttribute('aria-hidden', 'true');
    expect(c?.querySelector('.dot')).not.toBeNull();
    expect(c?.querySelector('.halo')).not.toBeNull();
    expect(document.documentElement).toHaveAttribute('data-cursor-on');
    expect(mountCursor()).toBeTypeOf('function'); // second mount is a no-op
    expect(document.querySelectorAll('#cursor')).toHaveLength(1);
    off();
    expect(document.getElementById('cursor')).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-cursor-on');
  });

  it('switches state on pointerover and shows the VIEW label', () => {
    el('<div data-cursor="view"><p id="card">card</p></div>');
    const off = mountCursor();
    document
      .getElementById('card')
      ?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
    const c = document.getElementById('cursor');
    expect(c).toHaveAttribute('data-state', 'view');
    expect(c?.querySelector('.label')).toHaveTextContent('VIEW');
    off();
  });
});

describe('magnetTarget', () => {
  const rect = { left: 100, top: 100, width: 200, height: 48 };
  it('pulls toward the pointer at 0.25x, capped at 10 px', () => {
    expect(magnetTarget(rect, 240, 124)).toEqual({ x: 10, y: 0 }); // dx 40 * .25 = 10
    expect(magnetTarget(rect, 280, 124).x).toBe(MAGNET_MAX); // dx 80 -> 20, capped
    const t = magnetTarget(rect, 150, 100);
    expect(t.x).toBe(-MAGNET_MAX); // dx -50 -> -12.5, capped
  });
  it('is zero outside the rect plus 24 px halo', () => {
    expect(magnetTarget(rect, 100 - 25, 124)).toEqual({ x: 0, y: 0 });
    expect(magnetTarget(rect, 100 - 23, 124).x).toBeLessThan(0);
  });
  it('mounts and unmounts cleanly', () => {
    const off = mountMagnetic();
    off();
  });
});
