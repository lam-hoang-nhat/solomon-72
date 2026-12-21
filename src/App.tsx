import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Coins,
  Flame,
  Gift,
  Hammer,
  Home,
  Map,
  RefreshCw,
  Settings,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { CAMPAIGN_STAGES } from './data/campaign';
import { SHARD_EXCHANGE_COSTS, STAR_UPGRADE_COSTS } from './data/constants';
import { ALL_HEROES, getHeroDef } from './data/heroes';
import { simulateBattle, type UnitSpec } from './engine/combat';
import { openGiftBoxes, rollCappedGameplayDrop } from './engine/loot';
import { getEquippedItemsForHero } from './engine/stats';
import { sfx } from './sakuga/audio';
import { SakugaRenderProvider, useRenderMetrics } from './sakuga/RenderManager';
import {
  createInitialSaveState,
  loadSaveState,
  parseImportedSave,
  persistSaveState,
  serializeSaveState,
} from './state/initialState';
import { BattleArenaView, type BattleLaunchMeta } from './components/BattleArenaView';
import { ExchangeView, GiftBoxView } from './components/BoxesAndExchangeView';
import { ForgeView } from './components/ForgeView';
import { FormationView } from './components/FormationView';
import { GrimoireView } from './components/GrimoireView';
import { HubView } from './components/HubView';
import { ModesView } from './components/ModesView';
import { SettingsView } from './components/SettingsView';
import type {
  ActiveTab,
  BattleResult,
  EquipSlot,
  FormationId,
  GameModeId,
  GameSaveState,
  GiftBoxReward,
  GraphicsSettings,
} from './types/game';

const FpsHudBadge: React.FC<{ show: boolean }> = ({ show }) => {
  const { actualFps, loadLevel, isIdlePowerSaver } = useRenderMetrics();
  if (!show) return null;
  return (
    <span
      className="currency-chip"
      style={{
        color: isIdlePowerSaver ? '#FFD000' : loadLevel === 'Overload' ? '#E62020' : '#00E5FF',
      }}
    >
      {actualFps} FPS {isIdlePowerSaver ? 'IDLE' : ''}
    </span>
  );
};

export default function App() {
  const [state, setState] = useState<GameSaveState>(() => loadSaveState());
  const [tab, setTab] = useState<ActiveTab>('hub');
  const [battleResult, setBattleResult] = useState<BattleResult | null>(null);
  const [battleMeta, setBattleMeta] = useState<BattleLaunchMeta | null>(null);
  const [lastBoxRewards, setLastBoxRewards] = useState<GiftBoxReward[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [lastLauncher, setLastLauncher] = useState<() => void>(() => () => {});

  useEffect(() => {
    persistSaveState(state);
    sfx.enabled = state.settings.soundEnabled;
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  }, []);

  const buildAllySpecs = useCallback(
    (s: GameSaveState): UnitSpec[] => {
      const specs: UnitSpec[] = [];
      for (const slot of s.teamSlots) {
        if (!slot.heroId) continue;
        const oh = s.ownedHeroes[slot.heroId];
        if (!oh) continue;
        specs.push({
          uid: `ally_${slot.slotIndex}_${oh.heroId}`,
          side: 'ally',
          slotIndex: slot.slotIndex,
          heroId: oh.heroId,
          level: oh.level,
          star: oh.star,
          awakening: oh.awakening,
          equipment: getEquippedItemsForHero(oh, s.equipmentInventory),
          accessories: oh.accessories,
          formationLevel: s.formationLevel,
        });
      }
      if (specs.length === 0) {
        const fallback = [1, 37, 34, 70];
        fallback.forEach((id, idx) => {
          specs.push({ uid: `ally_fb_${id}`, side: 'ally', slotIndex: idx, heroId: id, level: 20, star: 3 });
        });
      }
      return specs;
    },
    [],
  );

  // Vertical-slice exhibition featuring #1 Baal SP, #37 Phenex UR, #34 Furfur SSS+, #70 Seere SSS
  const startVerticalSliceDemo = useCallback(() => {
    sfx.click();
    const res = simulateBattle({
      allies: [
        { uid: 'vs_baal', side: 'ally', slotIndex: 0, heroId: 1, level: 30, star: 5, accessories: [86] },
        { uid: 'vs_phenex', side: 'ally', slotIndex: 3, heroId: 37, level: 30, star: 4 },
        { uid: 'vs_furfur', side: 'ally', slotIndex: 4, heroId: 34, level: 30, star: 4 },
        { uid: 'vs_seere', side: 'ally', slotIndex: 5, heroId: 70, level: 30, star: 4 },
      ],
      enemies: [
        { uid: 'vs_e1', side: 'enemy', slotIndex: 0, heroId: 68, level: 26, star: 3 },
        { uid: 'vs_e2', side: 'enemy', slotIndex: 1, heroId: 45, level: 26, star: 3 },
        { uid: 'vs_e3', side: 'enemy', slotIndex: 3, heroId: 32, level: 26, star: 3 },
        { uid: 'vs_e4', side: 'enemy', slotIndex: 4, heroId: 29, level: 26, star: 3 },
      ],
      allyFormationId: state.formationId,
      enemyFormationId: 'ars_almadel',
      allyFormationLevel: state.formationLevel,
      allyFormationEngraving: state.formationEngraving,
    });
    setBattleResult(res);
    setBattleMeta({
      title: 'Vertical-Slice Exhibition',
      subtitle: '#1 Baal SP · #37 Phenex UR · #34 Furfur SSS+ · #70 Seere SSS',
      mode: 'demo',
      rewardSummary: 'Exhibition Battle — Rage Cut-in, Overflow, Phenex Rebirth & Furfur Follow-up Showcase!',
    });
    setLastLauncher(() => startVerticalSliceDemo);
    setTab('battle');
  }, [state.formationId, state.formationLevel, state.formationEngraving]);

  const startCampaignStage = useCallback(
    (stageNum: number) => {
      const stage = CAMPAIGN_STAGES.find((c) => c.stage === stageNum);
      if (!stage) return;
      sfx.click();
      const enemies: UnitSpec[] = stage.enemies.map((e, i) => ({
        uid: `cmp_${stageNum}_${i}_${e.heroId}`,
        side: 'enemy',
        slotIndex: e.slot,
        heroId: e.heroId,
        level: e.level,
        star: e.star,
      }));
      const res = simulateBattle({
        allies: buildAllySpecs(state),
        enemies,
        allyFormationId: state.formationId,
        allyFormationLevel: state.formationLevel,
        allyFormationEngraving: state.formationEngraving,
      });

      let rewardSummary = 'Defeat — upgrade your Demons, Gear, or Formation and try again!';
      if (res.winner === 'ally') {
        const drop = rollCappedGameplayDrop(stage.rewards.eqQualityMax, stage.rewards.accQualityMax);
        const firstClear = state.campaignCleared < stage.stage;
        setState((prev) => {
          const nextEq = drop.equipment ? [...prev.equipmentInventory, drop.equipment] : prev.equipmentInventory;
          const nextAcc = { ...prev.accessoryInventory };
          if (drop.accessoryId) nextAcc[drop.accessoryId] = (nextAcc[drop.accessoryId] ?? 0) + 1;
          return {
            ...prev,
            campaignCleared: Math.max(prev.campaignCleared, stage.stage),
            currencies: {
              ...prev.currencies,
              gold: prev.currencies.gold + (stage.rewards.gold ?? 0),
              exp: prev.currencies.exp + (stage.rewards.exp ?? 0),
              bloodSeals: prev.currencies.bloodSeals + (stage.rewards.bloodSeals ?? 0),
              ancientSouls: prev.currencies.ancientSouls + (stage.rewards.ancientSouls ?? 0),
              starStones: prev.currencies.starStones + (stage.rewards.starStones ?? 0),
              refineStones: prev.currencies.refineStones + (stage.rewards.refineStones ?? 0),
            },
            boxes: firstClear && stage.firstClearBoxes
              ? {
                  q1: prev.boxes.q1 + (stage.firstClearBoxes.q1 ?? 0),
                  q2: prev.boxes.q2 + (stage.firstClearBoxes.q2 ?? 0),
                  q3: prev.boxes.q3 + (stage.firstClearBoxes.q3 ?? 0),
                  q4: prev.boxes.q4 + (stage.firstClearBoxes.q4 ?? 0),
                }
              : prev.boxes,
            equipmentInventory: nextEq,
            accessoryInventory: nextAcc,
          };
        });
        rewardSummary = `Victory! +${stage.rewards.gold?.toLocaleString()} Gold · +${stage.rewards.bloodSeals} Seals${
          drop.equipment ? ` · Eq Q${drop.equipment.quality}` : ''
        }${drop.accessoryId ? ` · Acc #${drop.accessoryId}` : ''}${
          firstClear ? ' · FIRST CLEAR BOXES!' : ''
        }`;
      }

      setBattleResult(res);
      setBattleMeta({ title: stage.islandName, subtitle: stage.subtitle, mode: 'campaign', rewardSummary });
      setLastLauncher(() => () => startCampaignStage(stageNum));
      setTab('battle');
    },
    [state, buildAllySpecs],
  );

  const sweepCampaignStage = useCallback(
    (stageNum: number) => {
      const stage = CAMPAIGN_STAGES.find((c) => c.stage === stageNum);
      if (!stage) return;
      sfx.boxOpen(false);
      const drop = rollCappedGameplayDrop(stage.rewards.eqQualityMax, stage.rewards.accQualityMax);
      setState((prev) => ({
        ...prev,
        currencies: {
          ...prev.currencies,
          gold: prev.currencies.gold + (stage.rewards.gold ?? 0),
          exp: prev.currencies.exp + (stage.rewards.exp ?? 0),
          bloodSeals: prev.currencies.bloodSeals + (stage.rewards.bloodSeals ?? 0),
          ancientSouls: prev.currencies.ancientSouls + (stage.rewards.ancientSouls ?? 0),
          starStones: prev.currencies.starStones + (stage.rewards.starStones ?? 0),
          refineStones: prev.currencies.refineStones + (stage.rewards.refineStones ?? 0),
        },
        equipmentInventory: drop.equipment ? [...prev.equipmentInventory, drop.equipment] : prev.equipmentInventory,
        accessoryInventory: drop.accessoryId
          ? { ...prev.accessoryInventory, [drop.accessoryId]: (prev.accessoryInventory[drop.accessoryId] ?? 0) + 1 }
          : prev.accessoryInventory,
      }));
      showToast(`Swept ${stage.islandName}: +${stage.rewards.bloodSeals} Seals, +${stage.rewards.gold?.toLocaleString()} Gold`);
    },
    [showToast],
  );

  const startSpecialMode = useCallback(
    (mode: Exclude<GameModeId, 'campaign'>) => {
      sfx.click();
      const baseLv = Math.max(12, 12 + state.campaignCleared * 4);
      let title = 'Mode Clash';
      let enemies: UnitSpec[] = [];

      if (mode === 'grimoire_realms') {
        title = 'Grimoire Realms';
        enemies = [45, 50, 58, 49].map((id, i) => ({
          uid: `gr_${id}`, side: 'enemy', slotIndex: i, heroId: id, level: baseLv, star: 2,
        }));
      } else if (mode === 'lemegeton_tower') {
        title = `Lemegeton Tower — Floor ${state.towerFloor}`;
        const tLv = 10 + state.towerFloor * 3;
        enemies = [60, 17, 34, 70].map((id, i) => ({
          uid: `tw_${id}`, side: 'enemy', slotIndex: i, heroId: id, level: tLv, star: Math.min(8, Math.floor(state.towerFloor / 3)),
        }));
      } else if (mode === 'world_boss') {
        title = 'Demon King World Boss — Baal';
        enemies = [
          { uid: 'wb_baal', side: 'enemy', slotIndex: 1, heroId: 1, level: baseLv + 10, star: 6, bossHpMult: 6.5 },
        ];
      } else if (mode === 'guild_boss') {
        title = 'Guild Boss — Asmodeus';
        enemies = [
          { uid: 'gb_asmo', side: 'enemy', slotIndex: 1, heroId: 32, level: baseLv + 8, star: 5, bossHpMult: 5.5 },
        ];
      } else if (mode === 'sigil_arena') {
        title = 'Sigil Arena 6v6';
        enemies = [68, 20, 35, 37, 9, 56].map((id, i) => ({
          uid: `ar_${id}`, side: 'enemy', slotIndex: i, heroId: id, level: baseLv, star: 3,
        }));
      } else {
        title = '72 Legions Cross-Server';
        enemies = [68, 1, 29, 32, 8, 62].map((id, i) => ({
          uid: `cs_${id}`, side: 'enemy', slotIndex: i, heroId: id, level: baseLv + 6, star: 4,
        }));
      }

      const res = simulateBattle({
        allies: buildAllySpecs(state),
        enemies,
        allyFormationId: state.formationId,
        allyFormationLevel: state.formationLevel,
        allyFormationEngraving: state.formationEngraving,
      });

      let rewardSummary = 'Battle complete!';
      if (mode === 'world_boss' || mode === 'guild_boss') {
        const drop = rollCappedGameplayDrop(4, 2);
        setState((prev) => ({
          ...prev,
          worldBossBestDamage: mode === 'world_boss' ? Math.max(prev.worldBossBestDamage, res.totalAllyDamage) : prev.worldBossBestDamage,
          guildBossBestDamage: mode === 'guild_boss' ? Math.max(prev.guildBossBestDamage, res.totalAllyDamage) : prev.guildBossBestDamage,
          currencies: {
            ...prev.currencies,
            bloodSeals: prev.currencies.bloodSeals + (mode === 'world_boss' ? 280 : 180),
            ancientSouls: prev.currencies.ancientSouls + (mode === 'guild_boss' ? 65 : 30),
            starStones: prev.currencies.starStones + 18,
          },
          boxes: {
            ...prev.boxes,
            q2: prev.boxes.q2 + 1,
            q3: prev.boxes.q3 + (mode === 'world_boss' ? 1 : 0),
          },
          equipmentInventory: drop.equipment ? [...prev.equipmentInventory, drop.equipment] : prev.equipmentInventory,
        }));
        rewardSummary = `Dealt ${res.totalAllyDamage.toLocaleString()} DMG! +Gift Box & Seals earned.`;
      } else if (res.winner === 'ally') {
        const drop = rollCappedGameplayDrop(4, 2);
        setState((prev) => ({
          ...prev,
          towerFloor: mode === 'lemegeton_tower' ? prev.towerFloor + 1 : prev.towerFloor,
          arenaWins: mode === 'sigil_arena' ? prev.arenaWins + 1 : prev.arenaWins,
          currencies: {
            ...prev.currencies,
            gold: prev.currencies.gold + 35000,
            bloodSeals: prev.currencies.bloodSeals + 240,
            ancientSouls: prev.currencies.ancientSouls + 35,
            starStones: prev.currencies.starStones + 20,
            refineStones: prev.currencies.refineStones + 16,
            grimoireShards: prev.currencies.grimoireShards + 18,
          },
          boxes: {
            q1: prev.boxes.q1 + (mode === 'lemegeton_tower' || mode === 'sigil_arena' ? 2 : 1),
            q2: prev.boxes.q2 + 1,
            q3: prev.boxes.q3 + (mode === 'cross_server' ? 1 : 0),
            q4: prev.boxes.q4 + (mode === 'cross_server' ? 1 : 0),
          },
          equipmentInventory: drop.equipment ? [...prev.equipmentInventory, drop.equipment] : prev.equipmentInventory,
          accessoryInventory: drop.accessoryId
            ? { ...prev.accessoryInventory, [drop.accessoryId]: (prev.accessoryInventory[drop.accessoryId] ?? 0) + 1 }
            : prev.accessoryInventory,
        }));
        rewardSummary = `Victory! +240 Blood Seals · +35 Ancient Souls · +Gift Boxes!`;
      } else {
        rewardSummary = 'Defeat — strengthen your lineup to conquer this mode!';
      }

      setBattleResult(res);
      setBattleMeta({ title, subtitle: `Hard drop cap enforced (Eq ≤ Q4, Acc ≤ Q2)`, mode, rewardSummary });
      setLastLauncher(() => () => startSpecialMode(mode));
      setTab('battle');
    },
    [state, buildAllySpecs],
  );

  // Progression actions
  const handleSummonHero = (heroId: number) => {
    const def = getHeroDef(heroId);
    const cost = SHARD_EXCHANGE_COSTS[def.tier];
    if (state.currencies.bloodSeals < cost.bloodSeals || state.currencies.ancientSouls < cost.ancientSouls) {
      showToast(`Need ${cost.bloodSeals.toLocaleString()} Blood Seals${cost.ancientSouls ? ` + ${cost.ancientSouls} Souls` : ''}`);
      return;
    }
    sfx.boxOpen(def.tier === 'SP' || def.tier === 'UR');
    setState((prev) => ({
      ...prev,
      currencies: {
        ...prev.currencies,
        bloodSeals: prev.currencies.bloodSeals - cost.bloodSeals,
        ancientSouls: prev.currencies.ancientSouls - cost.ancientSouls,
      },
      ownedHeroes: {
        ...prev.ownedHeroes,
        [heroId]: { heroId, level: 1, star: 0, shards: 0, awakening: 0, equipment: {}, accessories: [] },
      },
    }));
    showToast(`Summoned #${def.id} ${def.name} (${def.tier})!`);
  };

  const handleLevelUp = (heroId: number, amount: number) => {
    setState((prev) => {
      const oh = prev.ownedHeroes[heroId];
      if (!oh) return prev;
      const maxLv = oh.awakening >= 3 ? 120 : 100;
      const steps = Math.min(amount, maxLv - oh.level);
      if (steps <= 0) return prev;
      const expNeed = steps * 650;
      const goldNeed = steps * 1200;
      if (prev.currencies.exp < expNeed || prev.currencies.gold < goldNeed) {
        showToast(`Need ${goldNeed.toLocaleString()} Gold & ${expNeed.toLocaleString()} EXP`);
        return prev;
      }
      sfx.click();
      return {
        ...prev,
        currencies: { ...prev.currencies, gold: prev.currencies.gold - goldNeed, exp: prev.currencies.exp - expNeed },
        ownedHeroes: { ...prev.ownedHeroes, [heroId]: { ...oh, level: oh.level + steps } },
      };
    });
  };

  const handleStarUp = (heroId: number) => {
    setState((prev) => {
      const oh = prev.ownedHeroes[heroId];
      if (!oh || oh.star >= 10) return prev;
      const c = STAR_UPGRADE_COSTS[oh.star];
      if (oh.shards < c.shards || prev.currencies.bloodSeals < c.bloodSeals || prev.currencies.ancientSouls < c.ancientSouls) {
        showToast(`Need ${c.shards} Shards, ${c.bloodSeals} Seals${c.ancientSouls ? `, ${c.ancientSouls} Souls` : ''}`);
        return prev;
      }
      const nextStar = oh.star + 1;
      const nextAwk = nextStar >= 10 ? 3 : nextStar >= 8 ? 2 : nextStar >= 5 ? 1 : oh.awakening;
      sfx.boxOpen(true);
      showToast(`${getHeroDef(heroId).name} ascended to ${nextStar}★! ${c.milestone}`);
      return {
        ...prev,
        currencies: {
          ...prev.currencies,
          bloodSeals: prev.currencies.bloodSeals - c.bloodSeals,
          ancientSouls: prev.currencies.ancientSouls - c.ancientSouls,
        },
        ownedHeroes: {
          ...prev.ownedHeroes,
          [heroId]: { ...oh, star: nextStar, shards: oh.shards - c.shards, awakening: nextAwk as 0 | 1 | 2 | 3 },
        },
      };
    });
  };

  const handleEquipGear = (heroId: number, slot: EquipSlot, uid: string | undefined) => {
    sfx.click();
    setState((prev) => {
      const oh = prev.ownedHeroes[heroId];
      if (!oh) return prev;
      // Remove uid from any other hero first
      const nextHeroes = { ...prev.ownedHeroes };
      if (uid) {
        for (const h of Object.values(nextHeroes)) {
          if (h.equipment[slot] === uid && h.heroId !== heroId) {
            nextHeroes[h.heroId] = { ...h, equipment: { ...h.equipment, [slot]: undefined } };
          }
        }
      }
      nextHeroes[heroId] = { ...oh, equipment: { ...oh.equipment, [slot]: uid } };
      return { ...prev, ownedHeroes: nextHeroes };
    });
  };

  const handleToggleAccessory = (heroId: number, accId: number) => {
    sfx.click();
    setState((prev) => {
      const oh = prev.ownedHeroes[heroId];
      if (!oh) return prev;
      const maxSlots = oh.star >= 5 ? 3 : oh.star >= 2 ? 2 : 1;
      const has = oh.accessories.includes(accId);
      if (has) {
        return {
          ...prev,
          ownedHeroes: { ...prev.ownedHeroes, [heroId]: { ...oh, accessories: oh.accessories.filter((a) => a !== accId) } },
        };
      }
      if (oh.accessories.length >= maxSlots) {
        showToast(`Accessory slots full (${maxSlots}/${maxSlots}). Ascend star to unlock more!`);
        return prev;
      }
      return {
        ...prev,
        ownedHeroes: { ...prev.ownedHeroes, [heroId]: { ...oh, accessories: [...oh.accessories, accId] } },
      };
    });
  };

  const handleUpgradeEquipStar = (uid: string) => {
    setState((prev) => {
      const eq = prev.equipmentInventory.find((e) => e.uid === uid);
      if (!eq || eq.star >= 10) return prev;
      const cost = 5 + eq.star * 4;
      if (prev.currencies.starStones < cost) return prev;
      sfx.click();
      return {
        ...prev,
        currencies: { ...prev.currencies, starStones: prev.currencies.starStones - cost },
        equipmentInventory: prev.equipmentInventory.map((e) => (e.uid === uid ? { ...e, star: e.star + 1 } : e)),
      };
    });
  };

  const handleOpenBoxes = (tier: 'q1' | 'q2' | 'q3' | 'q4', count: number) => {
    if (state.boxes[tier] < count) return;
    const { rewards, newPityQ3, newPityQ4 } = openGiftBoxes(tier, count, state.pityQ3, state.pityQ4);
    const hasVip = rewards.some((r) => r.isVip);
    sfx.boxOpen(hasVip);
    setLastBoxRewards(rewards);

    setState((prev) => {
      const nextEq = [...prev.equipmentInventory];
      const nextAcc = { ...prev.accessoryInventory };
      const cur = { ...prev.currencies };
      for (const r of rewards) {
        if (r.equipment) nextEq.push(r.equipment);
        if (r.accessoryId) nextAcc[r.accessoryId] = (nextAcc[r.accessoryId] ?? 0) + 1;
        if (r.resources) {
          cur.gold += r.resources.gold ?? 0;
          cur.exp += r.resources.exp ?? 0;
          cur.bloodSeals += r.resources.bloodSeals ?? 0;
          cur.ancientSouls += r.resources.ancientSouls ?? 0;
          cur.starStones += r.resources.starStones ?? 0;
          cur.refineStones += r.resources.refineStones ?? 0;
          cur.grimoireShards += r.resources.grimoireShards ?? 0;
          cur.engravingStones += r.resources.engravingStones ?? 0;
        }
      }
      return {
        ...prev,
        boxes: { ...prev.boxes, [tier]: prev.boxes[tier] - count },
        pityQ3: newPityQ3,
        pityQ4: newPityQ4,
        currencies: cur,
        equipmentInventory: nextEq,
        accessoryInventory: nextAcc,
      };
    });
    showToast(`Opened ${count}× ${tier.toUpperCase()} Box (${rewards.filter((r) => r.isVip).length} VIP drops)!`);
  };

  const handleExchangeHero = (heroId: number) => {
    const def = getHeroDef(heroId);
    const cost = SHARD_EXCHANGE_COSTS[def.tier];
    if (state.currencies.bloodSeals < cost.bloodSeals || state.currencies.ancientSouls < cost.ancientSouls) return;
    sfx.boxOpen(true);
    setState((prev) => {
      const existing = prev.ownedHeroes[heroId];
      return {
        ...prev,
        currencies: {
          ...prev.currencies,
          bloodSeals: prev.currencies.bloodSeals - cost.bloodSeals,
          ancientSouls: prev.currencies.ancientSouls - cost.ancientSouls,
        },
        ownedHeroes: {
          ...prev.ownedHeroes,
          [heroId]: existing
            ? { ...existing, shards: existing.shards + cost.shards }
            : { heroId, level: 1, star: 0, shards: 0, awakening: 0, equipment: {}, accessories: [] },
        },
      };
    });
    showToast(`Exchanged ${cost.shards} Shards for #${def.id} ${def.name}!`);
  };

  const handleAssignSlot = (slotIndex: number, heroId: number | null) => {
    sfx.click();
    setState((prev) => {
      const slots = prev.teamSlots.map((s) => {
        if (heroId && s.heroId === heroId && s.slotIndex !== slotIndex) return { ...s, heroId: null };
        if (s.slotIndex === slotIndex) return { ...s, heroId };
        return s;
      });
      return { ...prev, teamSlots: slots };
    });
  };

  const handleExportSave = useCallback(() => {
    try {
      const json = serializeSaveState(state);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const dateStamp = new Date().toISOString().slice(0, 10);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `solomon72-save-${dateStamp}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      sfx.boxOpen(false);
      showToast('Exported save file (JSON) successfully!');
    } catch {
      showToast('Failed to export save file.');
    }
  }, [state, showToast]);

  const handleImportSave = useCallback(
    (jsonText: string) => {
      try {
        const imported = parseImportedSave(jsonText);
        setState(imported);
        persistSaveState(imported);
        setLastBoxRewards([]);
        sfx.boxOpen(true);
        showToast(
          `Imported save! (${Object.keys(imported.ownedHeroes).length} Demons · Stage ${imported.campaignCleared}/10)`,
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Invalid JSON file.';
        showToast(`Import failed: ${message}`);
      }
    },
    [showToast],
  );

  const handleUpdateSettings = (patch: Partial<GraphicsSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const navItems: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    { id: 'hub', label: 'Hub', icon: <Home size={14} /> },
    { id: 'battle', label: 'Battle', icon: <Swords size={14} /> },
    { id: 'grimoire', label: '72 Demons', icon: <BookOpen size={14} /> },
    { id: 'formation', label: 'Formation', icon: <Shield size={14} /> },
    { id: 'forge', label: 'Forge', icon: <Hammer size={14} /> },
    { id: 'modes', label: 'Modes', icon: <Map size={14} /> },
    { id: 'boxes', label: 'Boxes', icon: <Gift size={14} /> },
    { id: 'exchange', label: 'Exchange', icon: <RefreshCw size={14} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={14} /> },
  ];

  return (
    <SakugaRenderProvider settings={state.settings}>
      <div className="app-shell sakuga-paper">
        {/* Top Currency & Telemetry Bar */}
        <header className="top-bar">
          <div className="flex items-center gap-2">
            <Flame size={20} color="#FFD000" />
            <span className="font-display font-black text-base tracking-wider">SOLOMON 72</span>
            <span className="badge" style={{ background: '#E62020', color: '#fff', borderColor: '#FFD000' }}>
              {ALL_HEROES.length} SEALS
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <span className="currency-chip">
              <Coins size={12} color="#FFD000" /> {state.currencies.gold.toLocaleString()}
            </span>
            <span className="currency-chip">
              <Sparkles size={12} color="#E62020" /> {state.currencies.bloodSeals.toLocaleString()} Seals
            </span>
            <span className="currency-chip">
              <Flame size={12} color="#00E5FF" /> {state.currencies.ancientSouls.toLocaleString()} Souls
            </span>
            <FpsHudBadge show={state.settings.showFps} />
          </div>
        </header>

        {/* Active Screen Viewport */}
        <main className="main-viewport">
          {tab === 'hub' && (
            <HubView
              state={state}
              onNavigate={setTab}
              onStartNextStage={() => startCampaignStage(Math.min(10, state.campaignCleared + 1))}
              onStartDemo={startVerticalSliceDemo}
            />
          )}
          {tab === 'battle' && (
            <BattleArenaView
              result={battleResult}
              meta={battleMeta}
              formationId={state.formationId}
              settings={state.settings}
              onExit={() => setTab('modes')}
              onReplay={() => lastLauncher()}
              onStartDemo={startVerticalSliceDemo}
            />
          )}
          {tab === 'grimoire' && (
            <GrimoireView
              state={state}
              onSummon={handleSummonHero}
              onLevelUp={handleLevelUp}
              onStarUp={handleStarUp}
              onEquipGear={handleEquipGear}
              onToggleAccessory={handleToggleAccessory}
            />
          )}
          {tab === 'formation' && (
            <FormationView
              state={state}
              onAssignSlot={handleAssignSlot}
              onSelectFormation={(id: FormationId) => {
                sfx.click();
                setState((prev) => ({ ...prev, formationId: id }));
              }}
              onUpgradeFormationLevel={() => {
                if (state.currencies.grimoireShards < 10 || state.formationLevel >= 100) return;
                sfx.click();
                setState((prev) => ({
                  ...prev,
                  formationLevel: prev.formationLevel + 1,
                  currencies: { ...prev.currencies, grimoireShards: prev.currencies.grimoireShards - 10 },
                }));
              }}
              onUpgradeFormationEngraving={() => {
                if (state.currencies.engravingStones < 10 || state.formationEngraving >= 5) return;
                sfx.boxOpen(true);
                setState((prev) => ({
                  ...prev,
                  formationEngraving: prev.formationEngraving + 1,
                  currencies: { ...prev.currencies, engravingStones: prev.currencies.engravingStones - 10 },
                }));
              }}
            />
          )}
          {tab === 'forge' && (
            <ForgeView state={state} onUpgradeEquipmentStar={handleUpgradeEquipStar} />
          )}
          {tab === 'modes' && (
            <ModesView
              state={state}
              onStartCampaign={startCampaignStage}
              onSweepCampaign={sweepCampaignStage}
              onStartSpecialMode={startSpecialMode}
            />
          )}
          {tab === 'boxes' && (
            <GiftBoxView state={state} lastRewards={lastBoxRewards} onOpenBox={handleOpenBoxes} />
          )}
          {tab === 'exchange' && (
            <ExchangeView
              state={state}
              onRotateBanner={() => {
                sfx.click();
                setState((prev) => ({ ...prev, exchangeBannerDay: (prev.exchangeBannerDay + 1) % 7 }));
              }}
              onExchangeHero={handleExchangeHero}
            />
          )}
          {tab === 'settings' && (
            <SettingsView
              settings={state.settings}
              onUpdate={handleUpdateSettings}
              onExportSave={handleExportSave}
              onImportSave={handleImportSave}
              onResetSave={() => {
                sfx.click();
                const fresh = createInitialSaveState();
                setState(fresh);
                setLastBoxRewards([]);
                showToast('Save reset to fresh starter roster.');
              }}
            />
          )}
        </main>

        {/* Bottom Sakuga Navigation */}
        <nav className="bottom-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-tab ${tab === item.id ? 'active' : ''}`}
              onClick={() => {
                sfx.click();
                setTab(item.id);
              }}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </nav>

        {/* Toast */}
        {toast && (
          <div
            className="fixed z-50 px-4 py-2 font-bold text-xs uppercase border-2 border-black"
            style={{
              bottom: 62,
              left: '50%',
              transform: 'translateX(-50%)',
              background: '#FFD000',
              color: '#0E0E11',
              boxShadow: '4px 4px 0 #0E0E11',
            }}
          >
            {toast}
          </div>
        )}
      </div>
    </SakugaRenderProvider>
  );
}
