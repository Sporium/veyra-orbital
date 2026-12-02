import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { NAV } from '../../content/copy';
import { ROUTES, SITE } from '../../content/site';
import { initialNavScroll, nextNavScroll, type NavScroll } from '../../lib/nav-state';
import { getLenis, scrollToTarget } from '../../lib/scroll';
import { ButtonLink } from '../ui/Button';
import './nav.css';

/** In-page anchors scroll with Lenis on the landing; from other routes they go to "/#id". */
function useSectionLink(onNavigate?: () => void) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const onLanding = pathname === ROUTES.landing;
  return (id: string) => ({
    href: onLanding ? `#${id}` : `${ROUTES.landing}#${id}`,
    onClick: (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      onNavigate?.();
      const target = document.getElementById(id);
      if (onLanding && target) {
        scrollToTarget(target);
        window.history.replaceState(null, '', `#${id}`);
      } else {
        void navigate(`${ROUTES.landing}#${id}`);
      }
    },
  });
}

export function Nav() {
  const { pathname } = useLocation();
  const [scroll, setScroll] = useState<NavScroll>(() => initialNavScroll());
  const [noBlur, setNoBlur] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const closing = useRef(0);

  // One passive scroll listener, no rAF: it only writes state when a threshold flips.
  useEffect(() => {
    let state = initialNavScroll(window.scrollY);
    const onScroll = () => {
      const next = nextNavScroll(state, window.scrollY, window.innerHeight);
      const earth = document.getElementById('earth')?.getBoundingClientRect();
      const inEarth = !!earth && earth.top < 56 && earth.bottom > 0;
      const changed = next.solid !== state.solid || next.hidden !== state.hidden;
      state = next;
      setNoBlur((v) => (v === inEarth ? v : inEarth));
      if (changed) setScroll(next);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  const closeMenu = (restoreFocus = true) => {
    const el = sheet.current;
    if (!el?.open) return;
    el.removeAttribute('data-open');
    window.clearTimeout(closing.current);
    closing.current = window.setTimeout(() => {
      el.close();
      setMenuOpen(false);
      document.documentElement.style.overflow = '';
      getLenis()?.start();
      if (restoreFocus) menuBtn.current?.focus();
    }, 380);
  };
  const openMenu = () => {
    const el = sheet.current;
    if (!el || el.open) return;
    window.clearTimeout(closing.current);
    el.showModal();
    setMenuOpen(true);
    document.documentElement.style.overflow = 'hidden';
    getLenis()?.stop();
    requestAnimationFrame(() => el.setAttribute('data-open', ''));
  };
  useEffect(() => () => window.clearTimeout(closing.current), []);

  const link = useSectionLink();
  const sheetLink = useSectionLink(() => closeMenu(false));
  const hidden = scroll.hidden && !menuOpen;

  return (
    <header
      className="nav"
      data-solid={scroll.solid ? '' : undefined}
      data-hidden={hidden ? '' : undefined}
      data-noblur={noBlur ? '' : undefined}
    >
      <div className="nav__bg" aria-hidden="true" />
      <div className="nav__bar">
        <Link
          to={ROUTES.landing}
          className="nav__mark"
          data-scramble
          aria-label={`${SITE.name}, home`}
        >
          {SITE.wordmark}
        </Link>
        <nav aria-label="Primary" className="contents">
          <ul className="nav__links">
            {NAV.links.map((l) => (
              <li key={l.id}>
                <a className="nav__link" data-scramble {...link(l.id)}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="nav__end">
          <ButtonLink to={ROUTES.reserve} magnetic viewTransition className="nav__cta">
            {NAV.cta}
          </ButtonLink>
          <button
            ref={menuBtn}
            type="button"
            className="nav__menu"
            aria-expanded={menuOpen}
            aria-controls="nav-sheet"
            onClick={openMenu}
          >
            <span className="nav__menu-bars" aria-hidden="true" />
            <span className="nav__menu-text">{NAV.menu}</span>
          </button>
        </div>
      </div>

      <dialog
        ref={sheet}
        id="nav-sheet"
        className="nav-sheet"
        aria-label="Menu"
        onCancel={(e) => {
          e.preventDefault();
          closeMenu();
        }}
      >
        <div className="nav-sheet__inner">
          <div className="nav-sheet__top">
            <span className="nav__mark">{SITE.wordmark}</span>
            <button type="button" className="nav__menu" onClick={() => closeMenu()}>
              {NAV.close}
            </button>
          </div>
          <ul className="nav-sheet__list">
            {NAV.links.map((l, i) => (
              <li key={l.id} style={{ '--i': i } as CSSProperties}>
                <a
                  className="nav-sheet__link"
                  style={{ '--i': i } as CSSProperties}
                  {...sheetLink(l.id)}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="nav-sheet__foot">
            <ButtonLink to={ROUTES.reserve} size="lg" onClick={() => closeMenu(false)}>
              {NAV.cta}
            </ButtonLink>
          </div>
        </div>
      </dialog>
    </header>
  );
}
