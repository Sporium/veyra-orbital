import { NAV } from '../../content/copy';

/** First focusable element on every page. Jumps over the nav to <main id="main">. */
export function SkipLink({ targetId = 'main' }: { targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className="fixed top-3 left-3 z-[100] -translate-y-[200%] rounded-pill bg-terminator px-5 py-3 font-sans text-small font-medium text-void focus:translate-y-0 motion-safe:transition-transform motion-safe:duration-(--dur-ui)"
    >
      {NAV.skip}
    </a>
  );
}
