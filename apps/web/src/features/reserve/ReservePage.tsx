import { SITE } from '../../content/site';

/** Placeholder for the reserve flow (WEB-3 replaces this file). Lazy-loaded by the router. */
export default function ReservePage() {
  return (
    <section aria-labelledby="reserve-title" className="mx-auto max-w-content px-margin py-section">
      <h1 id="reserve-title" className="font-display text-display-l font-light">
        Reserve a seat
      </h1>
      <p className="mt-6 max-w-[48ch] text-body-l text-mist">
        First flights {SITE.launchDate.slice(0, 4)}. The booking flow arrives here.
      </p>
    </section>
  );
}
