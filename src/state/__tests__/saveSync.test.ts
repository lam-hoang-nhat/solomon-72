import { describe, expect, it } from 'vitest';
import { createInitialSaveState, parseImportedSave, serializeSaveState } from '../initialState';

describe('Cross-Platform JSON Save Export / Import', () => {
  it('round-trips enveloped save JSON cleanly', () => {
    const initial = createInitialSaveState();
    initial.campaignCleared = 7;
    initial.currencies.bloodSeals = 12345;
    initial.pityQ3 = 42;

    const json = serializeSaveState(initial);
    const restored = parseImportedSave(json);

    expect(restored.campaignCleared).toBe(7);
    expect(restored.currencies.bloodSeals).toBe(12345);
    expect(restored.pityQ3).toBe(42);
    expect(restored.ownedHeroes[1]?.heroId).toBe(1);
    expect(restored.teamSlots).toHaveLength(6);
  });

  it('supports raw GameSaveState JSON and fills missing default keys', () => {
    const initial = createInitialSaveState();
    const partial = {
      currencies: initial.currencies,
      ownedHeroes: initial.ownedHeroes,
      teamSlots: initial.teamSlots,
      campaignCleared: 3,
    };
    const restored = parseImportedSave(JSON.stringify(partial));
    expect(restored.campaignCleared).toBe(3);
    expect(restored.settings.resolution).toBe('FHD+');
  });

  it('rejects malformed or incomplete save JSON', () => {
    expect(() => parseImportedSave('{not-json')).toThrow();
    expect(() => parseImportedSave('{"hello":"world"}')).toThrow();
    expect(() => parseImportedSave('null')).toThrow();
  });
});
