import { describe, expect, it } from 'vitest';
import { sfx } from '../../sakuga/audio';
import { createInitialSaveState, parseImportedSave, serializeSaveState } from '../initialState';

describe('Cross-Platform JSON Save Export / Import & Hybrid Audio Settings', () => {
  it('round-trips enveloped save JSON including 3-channel audio volumes cleanly', () => {
    const initial = createInitialSaveState();
    initial.campaignCleared = 7;
    initial.currencies.bloodSeals = 12345;
    initial.pityQ3 = 42;
    initial.settings.masterVolume = 0.62;
    initial.settings.bgmVolume = 0.28;
    initial.settings.sfxVolume = 0.91;
    initial.settings.soundEnabled = false;

    const json = serializeSaveState(initial);
    const restored = parseImportedSave(json);

    expect(restored.campaignCleared).toBe(7);
    expect(restored.currencies.bloodSeals).toBe(12345);
    expect(restored.pityQ3).toBe(42);
    expect(restored.ownedHeroes[1]?.heroId).toBe(1);
    expect(restored.teamSlots).toHaveLength(6);
    expect(restored.settings.masterVolume).toBeCloseTo(0.62, 2);
    expect(restored.settings.bgmVolume).toBeCloseTo(0.28, 2);
    expect(restored.settings.sfxVolume).toBeCloseTo(0.91, 2);
    expect(restored.settings.soundEnabled).toBe(false);

    // Syncing into SakugaAudioEngine applies all 3 channels + mute flag cleanly in Node/SSR
    sfx.syncSettings(restored.settings);
    expect(sfx.enabled).toBe(false);
    expect(sfx.masterVolume).toBeCloseTo(0.62, 2);
    expect(sfx.bgmVolume).toBeCloseTo(0.28, 2);
    expect(sfx.sfxVolume).toBeCloseTo(0.91, 2);
  });

  it('supports legacy raw GameSaveState JSON and fills default audio & graphics keys', () => {
    const initial = createInitialSaveState();
    const partial = {
      currencies: initial.currencies,
      ownedHeroes: initial.ownedHeroes,
      teamSlots: initial.teamSlots,
      campaignCleared: 3,
      settings: { resolution: '2K' },
    };
    const restored = parseImportedSave(JSON.stringify(partial));
    expect(restored.campaignCleared).toBe(3);
    expect(restored.settings.resolution).toBe('2K');
    expect(restored.settings.masterVolume).toBeCloseTo(0.85, 2);
    expect(restored.settings.bgmVolume).toBeCloseTo(0.45, 2);
    expect(restored.settings.sfxVolume).toBeCloseTo(0.8, 2);
    expect(restored.settings.soundEnabled).toBe(true);
  });

  it('rejects malformed or incomplete save JSON', () => {
    expect(() => parseImportedSave('{not-json')).toThrow();
    expect(() => parseImportedSave('{"hello":"world"}')).toThrow();
    expect(() => parseImportedSave('null')).toThrow();
  });
});
