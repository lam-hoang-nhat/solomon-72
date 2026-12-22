export type ElementType = 'Fire' | 'Wind' | 'Lightning' | 'Water' | 'Light' | 'Dark';
export type RoleType = 'Tanker' | 'DPS' | 'Control' | 'Support' | 'Bruiser';
export type TierType = 'SSS' | 'SSS+' | 'UR' | 'SP';

export type EquipSlot = 'weapon' | 'armor' | 'helm' | 'boots';
export type EquipQuality = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type EquipQualityName =
  | 'Mortal'
  | 'Spirit'
  | 'Treasure'
  | 'Earth'
  | 'Heaven'
  | 'Saint'
  | 'Mythic';

export type AccessoryQuality = 1 | 2 | 3 | 4;
export type AccessoryQualityName = 'Common' | 'Elite' | 'Epic' | 'Legendary';

export type FormationId =
  | 'ars_goetia'
  | 'ars_theurgia'
  | 'ars_paulina'
  | 'ars_almadel'
  | 'ars_notoria';

export type GameModeId =
  | 'campaign'
  | 'grimoire_realms'
  | 'lemegeton_tower'
  | 'world_boss'
  | 'guild_boss'
  | 'sigil_arena'
  | 'cross_server';

export type StatusEffectId =
  | 'burn'
  | 'poison'
  | 'bleed'
  | 'infection'
  | 'ghostfire'
  | 'stun'
  | 'silence'
  | 'charm'
  | 'panic'
  | 'blind'
  | 'paralyze'
  | 'freeze'
  | 'polymorph'
  | 'taunt'
  | 'stealth'
  | 'invincible'
  | 'shield'
  | 'hot'
  | 'atk_up'
  | 'atk_down'
  | 'def_up'
  | 'def_down'
  | 'spd_up'
  | 'spd_down'
  | 'crit_up'
  | 'crit_dmg_up'
  | 'dodge_up'
  | 'eff_res_up'
  | 'eff_res_down'
  | 'acc_down'
  | 'dmg_red'
  | 'reflect'
  | 'armor_pen_up'
  | 'heal_block'
  | 'disease'
  | 'wound'
  | 'rage_block'
  | 'cc_immune'
  | 'buff_block'
  | 'fate'
  | 'betrayal'
  | 'gem_shield'
  | 'sword_intent'
  | 'dmg_taken_up';

export type TargetPattern =
  | 'single'
  | 'single_lowest_hp'
  | 'single_highest_atk'
  | 'single_back_lowest_hp'
  | 'single_back_random'
  | 'two_random'
  | 'two_back'
  | 'two_strongest'
  | 'two_highest_rage'
  | 'three_lowest_hp'
  | 'three_highest_atk'
  | 'three_random'
  | 'front_row'
  | 'back_row'
  | 'column'
  | 'all_enemies'
  | 'self'
  | 'all_allies';

export interface SkillEffect {
  type:
    | 'status'
    | 'heal_self_pct'
    | 'heal_ally_lowest'
    | 'heal_team'
    | 'heal_dmg_pct'
    | 'shield_self_pct'
    | 'shield_team_pct'
    | 'shield_front_pct'
    | 'rage_add_self'
    | 'rage_add_allies'
    | 'rage_add_carry'
    | 'rage_drain'
    | 'rage_steal'
    | 'dispel_buff'
    | 'steal_buff'
    | 'cleanse'
    | 'cleanse_team'
    | 'strip_shield'
    | 'convert_shield_true'
    | 'convert_shield_heal'
    | 'detonate_burn'
    | 'extend_dots'
    | 'revive_ally'
    | 'invert_buffs'
    | 'swap_rows'
    | 'summon_spirit'
    | 'copy_buff'
    | 'transfer_debuff'
    | 'true_dmg_max_hp'
    | 'return_stolen'
    | 'convert_debuff_atk';
  statusId?: StatusEffectId;
  value?: number;
  chance?: number;
  duration?: number;
  count?: number;
  target?: 'target' | 'self' | 'all_allies' | 'front_allies' | 'back_allies' | 'carry' | 'lowest_ally' | 'random_allies' | 'all_enemies' | 'front_enemies' | 'back_enemies';
  uncleansable?: boolean;
}

export interface HeroSkillDef {
  name: string;
  description: string;
  pattern: TargetPattern;
  multiplier: number;
  hits?: number;
  ignoreDefPct?: number;
  ignoreShield?: boolean;
  bonusDmgVsStatus?: { status: StatusEffectId | 'debuffed' | 'shielded' | 'tanker'; pct: number };
  effects?: SkillEffect[];
}

export interface HeroDefinition {
  id: number;
  name: string;
  title: string;
  tier: TierType;
  role: RoleType;
  element: ElementType;
  baseSpd: number;
  accentColor: string;
  secondaryColor: string;
  silhouetteStyle:
    | 'winged'
    | 'horned'
    | 'armored'
    | 'serpent'
    | 'beast'
    | 'crowned'
    | 'avian'
    | 'spectral'
    | 'spider'
    | 'colossus';
  sigilSides: number;
  sigilRings: number;
  normal: HeroSkillDef;
  rage: HeroSkillDef;
  passiveDesc: string;
  passiveTags: string[];
  legionPassiveDesc: string;
  domainName?: string;
}

export interface ComputedStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  critDmg: number;
  critDmgRes: number;
  effectHit: number;
  effectRes: number;
  dodge: number;
  acc: number;
  armorPen: number;
  flatArmorPen: number;
  dmgUp: number;
  dmgRed: number;
  lifesteal: number;
  healingBoost: number;
  reflect: number;
  startRage: number;
  rageCap: number;
  aoeDmgRed: number;
  cp: number;
  totalSubstatPct: number;
}

export interface EquipmentSetDef {
  id: string;
  name: string;
  mythology: string;
  color: string;
  pc2Desc: string;
  pc4Desc: string;
  aura10Desc: string;
  pc2Stat: Partial<Record<'spd' | 'atk' | 'hp' | 'critRate' | 'dodge' | 'healingBoost' | 'effectRes' | 'def' | 'effectHit' | 'critDmg', number>>;
}

export interface MythicSubEffectDef {
  id: number;
  code: string;
  name: string;
  category: 'Offense' | 'Defense' | 'Speed & Control' | 'Rage & Support';
  singleDesc: string;
  auraDesc: string;
  statBonus?: Partial<Record<'dmgUp' | 'armorPen' | 'critDmg' | 'lifesteal' | 'dmgRed' | 'reflect' | 'critDmgRes' | 'aoeDmgRed' | 'spd' | 'effectHit' | 'effectRes' | 'dodge' | 'acc' | 'startRage' | 'healingBoost', number>>;
}

export interface EquipmentInstance {
  uid: string;
  setId: string;
  slot: EquipSlot;
  quality: EquipQuality;
  star: number; // 0..10
  mythicSubId?: number; // 1..32 for quality 7
  substatBonusPct: number;
}

export interface AccessoryDef {
  id: number;
  name: string;
  quality: AccessoryQuality;
  stats: Partial<Record<'hp' | 'atk' | 'def' | 'spd' | 'critRate' | 'critDmg' | 'dodge' | 'healingBoost' | 'effectRes' | 'effectHit' | 'armorPen' | 'startRage' | 'dmgRed' | 'reflect' | 'dmgUp' | 'acc' | 'critDmgRes' | 'lifesteal', number>>;
  effectDesc: string;
  synergyTag?: string;
}

export interface FormationDef {
  id: FormationId;
  name: string;
  subtitle: string;
  color: string;
  skillName: string;
  skillDesc: string;
}

export interface OwnedHero {
  heroId: number;
  level: number;
  star: number; // 0..10
  shards: number;
  awakening: 0 | 1 | 2 | 3;
  equipment: Partial<Record<EquipSlot, string>>; // equipment uid
  accessories: number[]; // up to 3 unique accessory IDs
}

export interface TeamSlot {
  slotIndex: number; // 0..2 front, 3..5 back
  heroId: number | null;
}

export interface StatusInstance {
  id: StatusEffectId;
  label: string;
  duration: number;
  value: number;
  stacks: number;
  sourceId?: string;
  isBuff: boolean;
  isCC: boolean;
  isDoT: boolean;
  uncleansable?: boolean;
}

export interface BattleUnit {
  uid: string;
  side: 'ally' | 'enemy';
  slotIndex: number; // 0..2 front, 3..5 back
  heroId: number;
  name: string;
  tier: TierType;
  role: RoleType;
  element: ElementType;
  level: number;
  star: number;
  awakening: 0 | 1 | 2 | 3;
  maxHp: number;
  hp: number;
  shield: number;
  rage: number;
  rageCap: number;
  stats: ComputedStats;
  alive: boolean;
  isSpirit?: boolean;
  statuses: StatusInstance[];
  rageCastsThisTurn: number;
  hitRageThisTurn: number;
  baalATKStacks: number;
  asmodeusCritStacks: number;
  valeforDodgeStacks: number;
  glasyaStacks: number;
  ragnarokStacks: number;
  berserkStacks: number;
  swordIntentStacks: number;
  acc75Stacks: number;
  extraRageKillUsedThisTurn: boolean;
  belialSurviveUsed: boolean;
  phenexReviveUsed: boolean;
  phenexPendingRevive: boolean;
  immortalHeartUsed: boolean;
  mythicImmortalUsed: boolean;
  valhallaUsed: boolean;
  diceOfFateCd: number;
  edenBlockCd: number;
  lastActionWasRage: boolean;
  absorbAtkBonus: number;
  activeSetIds: string[];
  has4PcSetId: string | null;
  has10StarSetId: string | null;
  has10StarMythicSet: boolean;
  mythicSubIds: number[];
  mythicSyncAuraId: number | null;
  accessories: number[];
  turn1Applied: boolean;
  skillOverride?: HeroDefinition;
}

export type BattleEventType =
  | 'turn_start'
  | 'action'
  | 'damage'
  | 'heal'
  | 'shield'
  | 'status_add'
  | 'status_remove'
  | 'dot_tick'
  | 'rage_change'
  | 'death'
  | 'revive'
  | 'dodge'
  | 'counter'
  | 'formation_cast'
  | 'battle_end';

export interface BattleEvent {
  type: BattleEventType;
  turn: number;
  actorUid?: string;
  actorName?: string;
  targetUid?: string;
  targetName?: string;
  skillType?: 'normal' | 'rage' | 'formation' | 'follow_up' | 'passive' | 'dot';
  skillName?: string;
  tier?: TierType;
  heroId?: number;
  element?: ElementType;
  amount?: number;
  isCrit?: boolean;
  isTrueDmg?: boolean;
  isOverflow?: boolean;
  overflowBonusPct?: number;
  statusId?: StatusEffectId;
  text: string;
}

export interface BattleActionFrame {
  turn: number;
  actorUid: string;
  skillType: 'normal' | 'rage' | 'formation' | 'revive_auto';
  skillName: string;
  events: BattleEvent[];
  snapshot: BattleUnit[];
  allyRingEnergy: number;
  enemyRingEnergy: number;
}

export interface BattleResult {
  winner: 'ally' | 'enemy' | 'draw';
  turns: number;
  frames: BattleActionFrame[];
  log: BattleEvent[];
  finalAllies: BattleUnit[];
  finalEnemies: BattleUnit[];
  totalAllyDamage: number;
  totalEnemyDamage: number;
}

export interface GraphicsSettings {
  resolution: 'FHD+' | '2K' | '4K';
  targetFps: 60 | 90 | 120 | 144;
  vfxQuality: 'Low' | 'Med' | 'High';
  eyeCareMode: boolean;
  lineBoil: boolean;
  showFps: boolean;
  autoIdleSaver: boolean;
  soundEnabled: boolean;
  masterVolume: number;
  bgmVolume: number;
  sfxVolume: number;
}

export interface CurrencyState {
  gold: number;
  exp: number;
  bloodSeals: number;
  ancientSouls: number;
  starStones: number;
  refineStones: number;
  grimoireShards: number;
  engravingStones: number;
}

export interface GiftBoxCounts {
  q1: number;
  q2: number;
  q3: number;
  q4: number;
}

export interface GiftBoxReward {
  kind: 'equipment' | 'accessory' | 'resource';
  label: string;
  quality: number;
  isVip: boolean;
  isPity?: boolean;
  equipment?: EquipmentInstance;
  accessoryId?: number;
  resources?: Partial<CurrencyState>;
}

export interface CampaignStageDef {
  stage: number;
  islandName: string;
  subtitle: string;
  recommendedCp: number;
  enemies: Array<{ heroId: number; level: number; star: number; slot: number }>;
  rewards: Partial<CurrencyState> & { eqQualityMax: EquipQuality; accQualityMax: AccessoryQuality };
  firstClearBoxes?: Partial<GiftBoxCounts>;
}

export interface GameSaveState {
  currencies: CurrencyState;
  ownedHeroes: Record<number, OwnedHero>;
  equipmentInventory: EquipmentInstance[];
  accessoryInventory: Record<number, number>; // id -> count
  teamSlots: TeamSlot[];
  formationId: FormationId;
  formationLevel: number;
  formationEngraving: number; // 1..5
  campaignCleared: number; // highest stage cleared 0..10
  towerFloor: number;
  arenaWins: number;
  worldBossBestDamage: number;
  guildBossBestDamage: number;
  boxes: GiftBoxCounts;
  pityQ3: number;
  pityQ4: number;
  exchangeBannerDay: number;
  settings: GraphicsSettings;
}

export type ActiveTab =
  | 'hub'
  | 'battle'
  | 'grimoire'
  | 'formation'
  | 'forge'
  | 'modes'
  | 'boxes'
  | 'exchange'
  | 'settings';
