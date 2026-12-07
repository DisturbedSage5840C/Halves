// @vitest-environment node
// jsdom's Blob structured-clones to {}, so IndexedDB round-trips need Node's Blob.
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, test } from 'vitest';
import {
  clearDraft,
  loadDraft,
  moveDraft,
  saveDraft,
  type Draft,
} from '@/booth/draft-storage';

const details = { name: 'Ana', city: 'Pune', song: 'Our song' };

function blob(text: string): Blob {
  return new Blob([text], { type: 'image/jpeg' });
}

function draft(overrides: Partial<Draft> = {}): Draft {
  return {
    frames: [blob('a'), blob('b'), null, null],
    details,
    ...overrides,
  };
}

beforeEach(async () => {
  await clearDraft('new');
  await clearDraft('AbCd1234');
});

describe('draft storage', () => {
  test('returns null when nothing was saved', async () => {
    expect(await loadDraft('new')).toBeNull();
  });

  test('restores frames and details after a save', async () => {
    await saveDraft('new', draft());

    const restored = await loadDraft('new');

    expect(restored?.details).toEqual(details);
    expect(restored?.frames).toHaveLength(4);
    expect(restored?.frames[0]?.size).toBe(1);
    expect(restored?.frames[0]?.type).toBe('image/jpeg');
    expect(restored?.frames[2]).toBeNull();
  });

  test('keeps drafts for different session codes apart', async () => {
    await saveDraft('new', draft());
    await saveDraft(
      'AbCd1234',
      draft({ details: { ...details, name: 'Ben' } }),
    );

    expect((await loadDraft('AbCd1234'))?.details.name).toBe('Ben');
    expect((await loadDraft('new'))?.details.name).toBe('Ana');
  });

  test('clears a draft once it has been sent', async () => {
    await saveDraft('new', draft());

    await clearDraft('new');

    expect(await loadDraft('new')).toBeNull();
  });

  test('clearing a missing draft is not an error', async () => {
    await expect(clearDraft('new')).resolves.toBeUndefined();
  });

  test('ignores a stored record with the wrong shape', async () => {
    await saveDraft('new', { frames: [], details } as unknown as Draft);

    expect(await loadDraft('new')).toBeNull();
  });

  test('moveDraft re-keys a draft and removes the original', async () => {
    await saveDraft('AbCd1234', draft());

    await moveDraft('AbCd1234', 'new');

    expect(await loadDraft('AbCd1234')).toBeNull();
    expect((await loadDraft('new'))?.details).toEqual(details);
  });

  test('moveDraft does nothing when there is no draft', async () => {
    await moveDraft('AbCd1234', 'new');

    expect(await loadDraft('new')).toBeNull();
  });
});
