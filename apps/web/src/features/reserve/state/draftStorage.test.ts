import { describe, expect, it } from 'vitest';
import { clearDraft, DRAFT_KEY, emptyDraft, loadDraft, saveDraft } from './draftStorage';

describe('draftStorage', () => {
  it('returns null when nothing is stored', () => {
    expect(loadDraft()).toBeNull();
  });

  it('round-trips values, step and the idempotency state', () => {
    const draft = emptyDraft();
    draft.step = 4;
    draft.values.cabin = 'meridian';
    draft.values.lead.firstName = 'Ada';
    draft.key = { idempotencyKey: 'k', bodyHash: 'h', lastOutcome: 'unknown' };
    saveDraft(draft);
    expect(loadDraft()).toEqual(draft);
  });

  it('survives corrupt or foreign data', () => {
    window.sessionStorage.setItem(DRAFT_KEY, '{not json');
    expect(loadDraft()).toBeNull();
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ v: 99 }));
    expect(loadDraft()).toBeNull();
  });

  it('fills missing fields from the empty shape and ignores wrongly typed ones', () => {
    window.sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        v: 1,
        step: 9,
        values: { cabin: 'zenith', guests: 2, lead: { firstName: 42, lastName: 'Lind' } },
        key: { lastOutcome: 'bogus' },
      }),
    );
    const draft = loadDraft();
    expect(draft?.step).toBe(1);
    expect(draft?.values.cabin).toBe('zenith');
    expect(draft?.values.guests).toBe(2);
    expect(draft?.values.lead.firstName).toBe('');
    expect(draft?.values.lead.lastName).toBe('Lind');
    expect(draft?.values.companion.firstName).toBe('');
    expect(draft?.key.lastOutcome).toBe('none');
  });

  it('clears', () => {
    saveDraft(emptyDraft());
    clearDraft();
    expect(loadDraft()).toBeNull();
  });
});
