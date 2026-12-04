import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';

describe('app shell and routes', () => {
  beforeEach(() => {
    // jsdom has no Web Animations; the fx flood teardown calls getAnimations().
    Element.prototype.getAnimations ??= () => [];
    document.body.innerHTML = '<div id="hero-static"><h1>Seven days above everything.</h1></div>';
  });
  afterEach(() => window.history.replaceState({}, '', '/'));

  it('renders the skip link on the landing route and keeps the static hero visible', async () => {
    window.history.replaceState({}, '', '/');
    render(<App />);
    expect(await screen.findByRole('link', { name: /skip to content/i })).toBeInTheDocument();
    expect(document.getElementById('hero-static')).not.toHaveAttribute('hidden');
  });

  it('lazy-loads /reserve and removes the static hero from the document there', async () => {
    window.history.replaceState({}, '', '/reserve');
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: /mission date/i }, { timeout: 8000 }),
    ).toBeInTheDocument();
    expect(document.getElementById('hero-static')).toBeNull();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  }, 15_000);

  it('shows a 404 page for unknown paths', async () => {
    window.history.replaceState({}, '', '/nowhere');
    render(<App />);
    expect(await screen.findByRole('heading', { name: /nothing out here/i })).toBeInTheDocument();
  });
});
