import { ELEMENT_COLORS } from './constants';
import { ALL_HEROES } from './heroes';
import type { ElementType, RoleType, TierType } from '../types/game';

export type BuildStyle = 'knight' | 'giant' | 'sage' | 'lithe' | 'winged';

export type MaskKind =
  | 'king'
  | 'human'
  | 'helm'
  | 'owl'
  | 'phoenix'
  | 'raven'
  | 'lion'
  | 'wolf'
  | 'leopard'
  | 'stag'
  | 'bull'
  | 'fiend'
  | 'serpent'
  | 'horse'
  | 'star';

export type WeaponKind =
  | 'sword'
  | 'spear'
  | 'bow'
  | 'brush'
  | 'mirror'
  | 'horn'
  | 'book'
  | 'staff'
  | 'shield'
  | 'bolt'
  | 'axe'
  | 'torch'
  | 'trident';

export type MountKind =
  | 'none'
  | 'camel'
  | 'dragon'
  | 'twin'
  | 'hydra'
  | 'crocodile'
  | 'bear'
  | 'horse'
  | 'pegasus'
  | 'lion'
  | 'bull'
  | 'wolf'
  | 'serpent'
  | 'fish'
  | 'bird';

export type HeadgearKind =
  | 'grand_crown'
  | 'curved_horns'
  | 'stag_antlers'
  | 'ram_horns'
  | 'halo_crest'
  | 'feathered_cowl'
  | 'knight_crest'
  | 'viper_hood'
  | 'flame_diadem'
  | 'tri_horns';

export type HairKind =
  | 'wild_spikes'
  | 'royal_long'
  | 'lion_mane'
  | 'flame_plume'
  | 'hooded_locks'
  | 'twin_braids';

export type ArmorKind =
  | 'plate_sovereign'
  | 'colossus_mail'
  | 'arcane_robe'
  | 'assassin_coat'
  | 'seraph_cuirass'
  | 'beast_harness';

export type OffhandKind =
  | 'buckler'
  | 'grimoire'
  | 'orb'
  | 'claw_gauntlet'
  | 'censer_chain'
  | 'bow_limb'
  | 'seal_talisman';

export type BackAccessoryKind =
  | 'spider_legs'
  | 'tattered_cloak'
  | 'demon_wings'
  | 'seraph_wings'
  | 'phoenix_wings'
  | 'buer_wheel'
  | 'hydra_heads'
  | 'serpent_tail'
  | 'banner_cape';

// Legacy aliases kept for compatibility with older scripts
export type Mask = MaskKind;
export type Weapon = WeaponKind;
export type Familiar = Exclude<MountKind, 'none'> | 'wings' | 'spider' | 'wheel';

type RawDesignRow = readonly [
  BuildStyle,
  MaskKind,
  WeaponKind,
  MountKind,
  BackAccessoryKind,
  HeadgearKind,
  ArmorKind,
  OffhandKind,
];

/**
 * Curated Ars Goetia visual blueprint for each of the 72 Demons of Solomon (#1..#72).
 * Every demon combines unique headgear, mask/face, armor silhouette, primary weapon,
 * secondary offhand, back accessory, and optional ridden mount rig.
 */
const GOETIA_DESIGNS_72: readonly RawDesignRow[] = [
  // #1 Baal — King of East: Spider iron legs, Sovereign Crown, Greatsword, Triad True Form
  ['knight', 'king', 'sword', 'none', 'spider_legs', 'grand_crown', 'plate_sovereign', 'claw_gauntlet'],
  // #2 Agares — Duke on Crocodile with Goshawk & Staff
  ['sage', 'human', 'staff', 'crocodile', 'tattered_cloak', 'feathered_cowl', 'arcane_robe', 'seal_talisman'],
  // #3 Vassago — Prince of Prophecy: Mirror of Fate & Raven
  ['lithe', 'human', 'mirror', 'bird', 'banner_cape', 'halo_crest', 'arcane_robe', 'orb'],
  // #4 Samigina — Great Marquis: Spectral Horse & Necro Grimoire
  ['sage', 'horse', 'book', 'horse', 'tattered_cloak', 'curved_horns', 'arcane_robe', 'grimoire'],
  // #5 Marbas — Great President: Mechanical Lion & Healing Staff
  ['giant', 'lion', 'staff', 'none', 'banner_cape', 'knight_crest', 'colossus_mail', 'censer_chain'],
  // #6 Valefor — Thief Duke: Lion-Headed Assassin & Serpent Coil
  ['lithe', 'lion', 'sword', 'none', 'serpent_tail', 'ram_horns', 'assassin_coat', 'claw_gauntlet'],
  // #7 Amon — Marquis of Hellfire: Wolf-Serpent Hybrid & Hell Torch
  ['knight', 'wolf', 'torch', 'serpent', 'tattered_cloak', 'curved_horns', 'beast_harness', 'claw_gauntlet'],
  // #8 Barbatos — Woodland Hunter Duke: Sylvan Greatbow & Falcon
  ['lithe', 'human', 'bow', 'bird', 'tattered_cloak', 'feathered_cowl', 'assassin_coat', 'bow_limb'],
  // #9 Paimon — Loyal King of West: Royal Dromedary Camel & Golden Horn
  ['sage', 'king', 'horn', 'camel', 'banner_cape', 'grand_crown', 'seraph_cuirass', 'orb'],
  // #10 Buer — Five-Pointed Wheel Philosopher: Lion Sage & Herb Staff
  ['sage', 'lion', 'staff', 'none', 'buer_wheel', 'halo_crest', 'arcane_robe', 'grimoire'],
  // #11 Gusion — Memory Duke: Obsidian Tome & Violet Cloak
  ['sage', 'fiend', 'book', 'none', 'tattered_cloak', 'viper_hood', 'arcane_robe', 'orb'],
  // #12 Sitri — Leopard-Gryphon Prince: Winged Charm Mirror
  ['winged', 'leopard', 'mirror', 'none', 'seraph_wings', 'flame_diadem', 'assassin_coat', 'seal_talisman'],
  // #13 Beleth — Dread King of Trumpets: Pale Warhorse & Storm Horn
  ['knight', 'king', 'horn', 'horse', 'banner_cape', 'grand_crown', 'plate_sovereign', 'seal_talisman'],
  // #14 Leraje — Marquise Archer in Green: Venom Longbow
  ['lithe', 'human', 'bow', 'none', 'banner_cape', 'feathered_cowl', 'assassin_coat', 'bow_limb'],
  // #15 Eligos — Grand Knight: War Steed, Lance & Serpent Pennant
  ['knight', 'helm', 'spear', 'horse', 'banner_cape', 'knight_crest', 'plate_sovereign', 'buckler'],
  // #16 Zepar — Crimson Armored Duke: Scarlet Wings & Broadsword
  ['knight', 'helm', 'sword', 'none', 'demon_wings', 'curved_horns', 'plate_sovereign', 'buckler'],
  // #17 Botis — Viper President: Horned Serpent & Twin Fang Sword
  ['giant', 'serpent', 'sword', 'serpent', 'serpent_tail', 'viper_hood', 'colossus_mail', 'buckler'],
  // #18 Bathin — Pale Horseman Duke: Astral Steed & Portal Scimitar
  ['knight', 'human', 'sword', 'horse', 'tattered_cloak', 'knight_crest', 'plate_sovereign', 'orb'],
  // #19 Sallos — Pacifist War Duke: Armored Crocodile & Tower Shield
  ['knight', 'king', 'shield', 'crocodile', 'banner_cape', 'grand_crown', 'colossus_mail', 'buckler'],
  // #20 Purson — Great King on Bear: Lion Face, War Bear & Viper Blade
  ['giant', 'lion', 'sword', 'bear', 'banner_cape', 'grand_crown', 'beast_harness', 'censer_chain'],
  // #21 Morax — Great Earl: Minotaur War-Bull & Astrological Mirror
  ['giant', 'bull', 'mirror', 'bull', 'tattered_cloak', 'ram_horns', 'colossus_mail', 'orb'],
  // #22 Ipos — Lion-Goose-Hare Prince: Angelic Wings & Courage Horn
  ['winged', 'lion', 'horn', 'none', 'seraph_wings', 'halo_crest', 'seraph_cuirass', 'buckler'],
  // #23 Aim — Pyromancer Duke: Three-Crested Fiend on Fire Dragon
  ['knight', 'fiend', 'torch', 'dragon', 'tattered_cloak', 'tri_horns', 'beast_harness', 'orb'],
  // #24 Naberius — Cerberus Crow Marquis: Raven Wings & Rhetoric Book
  ['winged', 'raven', 'book', 'bird', 'demon_wings', 'feathered_cowl', 'arcane_robe', 'grimoire'],
  // #25 Glasya-Labolas — Blood Gryphon President: Wolf-Winged Executioner
  ['winged', 'wolf', 'axe', 'none', 'demon_wings', 'curved_horns', 'beast_harness', 'claw_gauntlet'],
  // #26 Bune — Necropolis Duke: Three-Headed Hydra & Soul Staff
  ['sage', 'serpent', 'staff', 'hydra', 'hydra_heads', 'viper_hood', 'arcane_robe', 'censer_chain'],
  // #27 Ronove — Rhetoric Earl: Abyssal Fish & Harvester Tome
  ['sage', 'fiend', 'book', 'none', 'tattered_cloak', 'curved_horns', 'arcane_robe', 'seal_talisman'],
  // #28 Berith — Golden Alchemist Duke: Red Warhorse & Gilded Lance
  ['knight', 'king', 'spear', 'horse', 'banner_cape', 'grand_crown', 'plate_sovereign', 'buckler'],
  // #29 Astaroth — Grand Duke of Terror: Venom Dragon, Seraph Wings & Viper Staff
  ['winged', 'fiend', 'staff', 'dragon', 'demon_wings', 'grand_crown', 'seraph_cuirass', 'seal_talisman'],
  // #30 Forneus — Sea Marquis: Leviathan Fish & Ocean Trident
  ['giant', 'serpent', 'trident', 'fish', 'banner_cape', 'viper_hood', 'colossus_mail', 'buckler'],
  // #31 Foras — Logic President: Titan Monk & Earth Cleaver Axe
  ['giant', 'human', 'axe', 'none', 'banner_cape', 'halo_crest', 'colossus_mail', 'orb'],
  // #32 Asmodeus — King of Nine Hells: Triple-Horned Fiend, Hydra & Inferno Spear
  ['giant', 'fiend', 'spear', 'hydra', 'hydra_heads', 'tri_horns', 'plate_sovereign', 'claw_gauntlet'],
  // #33 Gaap — Southern Guide Prince: Bat-Winged Portal Mirror
  ['sage', 'human', 'mirror', 'none', 'demon_wings', 'curved_horns', 'arcane_robe', 'orb'],
  // #34 Furfur — Storm Stag Earl: Antlered Skull, Blazing Wings & Thunder Bolt
  ['winged', 'stag', 'bolt', 'none', 'phoenix_wings', 'stag_antlers', 'beast_harness', 'claw_gauntlet'],
  // #35 Marchosias — Winged Dire-Wolf Marquise: Serpent Tail & Fang Greatsword
  ['winged', 'wolf', 'sword', 'none', 'demon_wings', 'curved_horns', 'plate_sovereign', 'claw_gauntlet'],
  // #36 Stolas — Starry Owl Prince: Astral Wings, Crown & Celestial Grimoire
  ['sage', 'owl', 'book', 'none', 'seraph_wings', 'grand_crown', 'arcane_robe', 'grimoire'],
  // #37 Phenex — Immortal Phoenix Marquis: Crimson Plume Wings & Songflame Brush
  ['winged', 'phoenix', 'brush', 'none', 'phoenix_wings', 'flame_diadem', 'seraph_cuirass', 'seal_talisman'],
  // #38 Halphas — War-Stork Earl: Iron Feather Cloak & Siege Spear
  ['winged', 'raven', 'spear', 'none', 'demon_wings', 'feathered_cowl', 'plate_sovereign', 'buckler'],
  // #39 Malphas — Black Crow Builder: Fortress Shield & Dark Pinions
  ['knight', 'raven', 'shield', 'none', 'demon_wings', 'knight_crest', 'colossus_mail', 'buckler'],
  // #40 Raum — Crow Thief Earl: Aristocrat Coat, Crow Familiar & Rapier
  ['lithe', 'raven', 'sword', 'bird', 'tattered_cloak', 'feathered_cowl', 'assassin_coat', 'claw_gauntlet'],
  // #41 Focalor — Drowning Gryphon Duke: Tempest Wings & Maelstrom Spear
  ['winged', 'human', 'trident', 'none', 'seraph_wings', 'viper_hood', 'seraph_cuirass', 'orb'],
  // #42 Vepar — Armored Mermaid Duchess: Abyssal Leviathan & Coral Trident
  ['lithe', 'human', 'trident', 'fish', 'serpent_tail', 'halo_crest', 'seraph_cuirass', 'seal_talisman'],
  // #43 Sabnock — Pale Horseman Marquis: Lion Bastion & Spiked Shield
  ['giant', 'lion', 'shield', 'horse', 'banner_cape', 'knight_crest', 'colossus_mail', 'buckler'],
  // #44 Shax — Stork Sight-Thief Marquis: Swift Raven Mask & Illusion Staff
  ['winged', 'raven', 'staff', 'bird', 'tattered_cloak', 'feathered_cowl', 'assassin_coat', 'censer_chain'],
  // #45 Vine — Lion King & Architect: Black Warhorse, Storm Mace-Shield
  ['giant', 'lion', 'shield', 'horse', 'serpent_tail', 'grand_crown', 'colossus_mail', 'censer_chain'],
  // #46 Bifrons — Tomb-Candle Earl: Ghostfire Torch & Bone Serpent
  ['sage', 'fiend', 'torch', 'none', 'tattered_cloak', 'ram_horns', 'arcane_robe', 'censer_chain'],
  // #47 Vual — Desert Dromedary Duke: Sands of Time Mirror & Camel
  ['sage', 'human', 'mirror', 'camel', 'banner_cape', 'viper_hood', 'arcane_robe', 'seal_talisman'],
  // #48 Haagenti — Winged Bull Alchemist: Gold-Transmuting Greataxe
  ['giant', 'bull', 'axe', 'none', 'demon_wings', 'ram_horns', 'colossus_mail', 'buckler'],
  // #49 Crocell — Whirlpool Angel Duke: Geometrist Staff & Seraph Wings
  ['winged', 'human', 'staff', 'none', 'seraph_wings', 'halo_crest', 'seraph_cuirass', 'grimoire'],
  // #50 Furcas — White-Bearded Knight: Pale Steed & Philosophic Spear
  ['knight', 'human', 'spear', 'horse', 'banner_cape', 'knight_crest', 'plate_sovereign', 'buckler'],
  // #51 Balam — Three-Headed Shadow King: Giant War Bear & Gaze Mirror
  ['sage', 'king', 'mirror', 'bear', 'tattered_cloak', 'tri_horns', 'beast_harness', 'claw_gauntlet'],
  // #52 Alloces — Burning Lion Knight: Massive Red Warhorse & Solar Halberd
  ['knight', 'lion', 'axe', 'horse', 'flame_diadem' === 'flame_diadem' ? 'banner_cape' : 'banner_cape', 'flame_diadem', 'plate_sovereign', 'buckler'],
  // #53 Caim — Thrush Swordmaster President: Plumed Mask & Cinder Blade
  ['lithe', 'raven', 'sword', 'none', 'phoenix_wings', 'feathered_cowl', 'assassin_coat', 'seal_talisman'],
  // #54 Murmur — Gryphon Trumpet Duke: Crowned Necro-Musician & Soul Horn
  ['knight', 'king', 'horn', 'bird', 'demon_wings', 'grand_crown', 'seraph_cuirass', 'grimoire'],
  // #55 Orobas — Faithful Oracle Prince: Sacred Stallion & Truth Aegis Shield
  ['giant', 'horse', 'shield', 'horse', 'banner_cape', 'halo_crest', 'seraph_cuirass', 'buckler'],
  // #56 Gremory — Desert Jewel Duchess: Royal Camel, Crown & Charm Mirror
  ['lithe', 'king', 'mirror', 'camel', 'banner_cape', 'grand_crown', 'arcane_robe', 'orb'],
  // #57 Ose — Madness Leopard President: Crowned Panther & Frenzy Fang-Sword
  ['lithe', 'leopard', 'sword', 'lion', 'tattered_cloak', 'grand_crown', 'assassin_coat', 'claw_gauntlet'],
  // #58 Amy — Astrologer Flame President: Living Pyre Torch & Star Robe
  ['sage', 'star', 'torch', 'none', 'phoenix_wings', 'flame_diadem', 'arcane_robe', 'grimoire'],
  // #59 Oriax — Star-Lion Marquis: Twin-Serpent Staff & Astral Horse
  ['knight', 'lion', 'staff', 'horse', 'serpent_tail', 'halo_crest', 'seraph_cuirass', 'seal_talisman'],
  // #60 Vapula — Winged Lion Craftsman: Griffon Pinions & Masterwork Axe
  ['giant', 'lion', 'axe', 'none', 'seraph_wings', 'knight_crest', 'colossus_mail', 'buckler'],
  // #61 Zagan — Gryphon-Winged Bull King: Alchemy Horn & Broad Wings
  ['giant', 'bull', 'horn', 'none', 'demon_wings', 'grand_crown', 'colossus_mail', 'orb'],
  // #62 Valac — Cherub President on Two-Headed Dragon: Twin Wyrm & Serpent Spear
  ['winged', 'human', 'spear', 'twin', 'seraph_wings', 'halo_crest', 'assassin_coat', 'seal_talisman'],
  // #63 Andras — Discord Owl Marquis: Black Dire-Wolf & Executioner Longsword
  ['winged', 'owl', 'sword', 'wolf', 'demon_wings', 'stag_antlers', 'assassin_coat', 'claw_gauntlet'],
  // #64 Haures — Inferno Leopard Duke: Flaming Lion & Wildfire Brand
  ['giant', 'leopard', 'torch', 'none', 'phoenix_wings', 'flame_diadem', 'beast_harness', 'claw_gauntlet'],
  // #65 Andrealphus — Celestial Peacock Marquis: Starlight Feather Wings & Prism Mirror
  ['winged', 'raven', 'mirror', 'none', 'seraph_wings', 'halo_crest', 'arcane_robe', 'orb'],
  // #66 Cimejes — African War-Marquis: Black Charger & Conquerer Spear
  ['knight', 'helm', 'spear', 'horse', 'banner_cape', 'knight_crest', 'plate_sovereign', 'buckler'],
  // #67 Amdusias — Unicorn Thunder Duke: Storm Horn & Lightning Hooves
  ['lithe', 'horse', 'horn', 'none', 'tattered_cloak', 'stag_antlers', 'seraph_cuirass', 'seal_talisman'],
  // #68 Belial — Lawless Flame King: Burning Chariot Wheel, Dual Wings & Tyrant Greatsword
  ['winged', 'king', 'sword', 'none', 'buer_wheel', 'flame_diadem', 'plate_sovereign', 'claw_gauntlet'],
  // #69 Decarabia — Pentagram Star Marquis: Astral Sigil Face & Crystal Staff
  ['lithe', 'star', 'brush', 'bird', 'seraph_wings', 'halo_crest', 'arcane_robe', 'orb'],
  // #70 Seere — Swift Pegasus Prince: Winged Stallion & Silver Rapier
  ['lithe', 'human', 'sword', 'pegasus', 'banner_cape', 'halo_crest', 'seraph_cuirass', 'seal_talisman'],
  // #71 Dantalion — Thousand-Mask Duke: Myriad Visage & Mind-Inversion Book
  ['sage', 'human', 'book', 'none', 'tattered_cloak', 'viper_hood', 'arcane_robe', 'grimoire'],
  // #72 Andromalius — Serpent Justice Earl: Coiled Lightning Viper & Judgment Bolt
  ['knight', 'serpent', 'bolt', 'serpent', 'serpent_tail', 'knight_crest', 'plate_sovereign', 'censer_chain'],
];

const MELEE_WEAPONS = new Set<WeaponKind>(['sword', 'spear', 'axe', 'shield', 'trident']);
const RIDDEN_MOUNTS = new Set<MountKind>([
  'camel',
  'dragon',
  'twin',
  'hydra',
  'crocodile',
  'bear',
  'horse',
  'pegasus',
  'lion',
  'bull',
  'wolf',
  'serpent',
  'fish',
]);

const HAIR_BY_SEED: readonly HairKind[] = [
  'wild_spikes',
  'royal_long',
  'lion_mane',
  'flame_plume',
  'hooded_locks',
  'twin_braids',
];

export interface HeroVisual {
  id: number;
  name: string;
  title: string;
  tier: TierType;
  element: ElementType;
  role: RoleType;
  build: BuildStyle;
  mask: MaskKind;
  weapon: WeaponKind;
  weaponVariant: 0 | 1 | 2;
  offhand: OffhandKind;
  headgear: HeadgearKind;
  hairStyle: HairKind;
  armorStyle: ArmorKind;
  backAccessory: BackAccessoryKind;
  mount: MountKind;
  hasMountRig: boolean;
  isMelee: boolean;
  accent: string;
  secondary: string;
  eyeColor: string;
  armorDark: string;
  skinTone: string;
  sigilSides: number;
  sigilRings: number;
  headScale: number; // Semi-chibi 3.5–4 head proportion tuning
  shoulderScale: number;
}

export const heroVisualCatalog: HeroVisual[] = ALL_HEROES.map((hero) => {
  const row = GOETIA_DESIGNS_72[hero.id - 1];
  const [build, mask, weapon, mount, backAccessory, headgear, armorStyle, offhand] = row;
  const elemHex = hero.element === 'Lightning' ? '#00BCFF' : ELEMENT_COLORS[hero.element].main;
  const accent = hero.accentColor || elemHex;
  const secondary = hero.secondaryColor || '#FFD000';
  const isMelee = MELEE_WEAPONS.has(weapon) || hero.role === 'Tanker' || hero.role === 'Bruiser';
  const hasMountRig = RIDDEN_MOUNTS.has(mount);
  const hairStyle: HairKind =
    mask === 'lion'
      ? 'lion_mane'
      : hero.element === 'Fire' && (hero.id % 2 === 1)
        ? 'flame_plume'
        : HAIR_BY_SEED[(hero.id * 5 + hero.sigilSides) % HAIR_BY_SEED.length];

  const armorPalette: Record<ElementType, string> = {
    Fire: '#2A1619',
    Wind: '#172620',
    Lightning: '#162030',
    Water: '#142230',
    Light: '#2E2920',
    Dark: '#1E172B',
  };

  const skinPalette = ['#F7EADF', '#EFE0D6', '#E5D9EC', '#F4E5CE', '#DCE6EC'];
  const skinTone = skinPalette[hero.id % skinPalette.length];
  const eyeColor = hero.tier === 'SP' ? '#FFD000' : hero.tier === 'UR' ? '#00E5FF' : elemHex;

  // Semi-chibi 3.5–4 heads proportion (Sunny Pirate style: prominent readable head & weapon)
  const headScale = build === 'giant' ? 0.96 : build === 'lithe' ? 1.06 : 1.02;
  const shoulderScale =
    build === 'giant'
      ? 1.24
      : build === 'knight'
        ? 1.08
        : build === 'lithe'
          ? 0.88
          : build === 'winged'
            ? 0.96
            : 0.94;

  return {
    id: hero.id,
    name: hero.name,
    title: hero.title,
    tier: hero.tier,
    element: hero.element,
    role: hero.role,
    build,
    mask,
    weapon,
    weaponVariant: ((hero.id + hero.sigilRings) % 3) as 0 | 1 | 2,
    offhand,
    headgear,
    hairStyle,
    armorStyle,
    backAccessory,
    mount,
    hasMountRig,
    isMelee,
    accent,
    secondary,
    eyeColor,
    armorDark: armorPalette[hero.element],
    skinTone,
    sigilSides: hero.sigilSides,
    sigilRings: hero.sigilRings,
    headScale,
    shoulderScale,
  };
});

export const visualsById: Record<number, HeroVisual> = Object.fromEntries(
  heroVisualCatalog.map((v) => [v.id, v]),
);

export function getHeroVisual(heroId: number): HeroVisual {
  return visualsById[heroId] ?? heroVisualCatalog[0];
}
