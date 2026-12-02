import { ButtonLink } from '../components/ui/Button';
import { ROUTES } from '../content/site';

export default function NotFound() {
  return (
    <section
      aria-labelledby="nf-title"
      className="mx-auto flex min-h-[70svh] max-w-content flex-col items-start justify-center gap-6 px-margin"
    >
      <p className="font-mono text-mono-s tracking-mono text-dust uppercase">404</p>
      <h1 id="nf-title" className="max-w-[16ch] font-display text-display-l font-light">
        Nothing out here.
      </h1>
      <ButtonLink to={ROUTES.landing} variant="ghost">
        Back to the station
      </ButtonLink>
    </section>
  );
}
