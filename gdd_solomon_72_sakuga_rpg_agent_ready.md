# GAME DESIGN DOCUMENT (GDD) — AGENT-READY SPECIFICATION
**Project Name (Working):** Solomon 72: Lemegeton Chronicles  
**Genre:** 2D/2.5D Turn-Based Tactical Card RPG (6v6, Sunny Pirate Private-style pacing)  
**Theme:** 72 Demons of Solomon (*Ars Goetia*) — Original IP, copyright-free  
**Art Style:** Modern 2D Sakuga Ink & Cel-Shading (high-contrast hand-drawn ink lines, hatching, flat cel-shading, black-and-white Impact Frames)  
**Target Platforms:** Mobile (Android/iOS), PC / Emulator (16:9 Landscape)  
**Recommended Engines:** Unity (URP + Spine 2D) or Godot 4 (2D + Spine/Custom Shaders)

---

## 1. ART DIRECTION, ANIMATION & TECHNICAL SETTINGS

### 1.1. Visual Identity (Sakuga Ink Style)
- **Linework:** Rough hand-drawn ink outlines with dynamic thickness; dense hatching during power-ups or transformations.
- **Silhouettes:** Sharp contrast between slender/stylish humanoid base forms and grotesque/colossal demonic True Forms.
- **Color Palette:**
  - Background / UI Paper Base: `#F2EFE9` (Bright stone/parchment)
  - Primary Ink / Shadow: `#0E0E11` (Pure pitch black)
  - Accent Colors: Crimson Red (`#E62020` - Rage/Alerts), Electric Cyan (`#00E5FF` - True Damage/Rage Overflow), Imperial Gold (`#FFD000` - SP/Mythic/Solomon's Ring).
- **UI Shader Features:** 9-slice rough ink borders, `Line Boil` (6–8 FPS subtle border jitter), `Halftone Overlay`, `Ink Dissolve` transitions.

### 1.2. Rage Skill Animation Pipeline (2.2s – 2.8s at 1x)
1. **Cut-in (`0.0s – 0.5s`):** Dim screen 70%, spin demon's Sigil, slanted ink close-up. Hide combat HUD (`Clean Sakuga Mode`).
2. **Wind-up (`0.5s – 1.2s`):** Character lunges or shifts mesh to demonic form; camera zooms in.
3. **Impact Frame (`1.2s – 1.5s`):** Full-screen post-processing Threshold Shader (binary Black & White + 1 accent color) for `0.15s – 0.25s`, `0.1s` Hit-stop, heavy screen shake.
4. **Resolution (`1.5s – 2.5s`):** Color burst, multi-hit damage pop-ups, return to position.
- **Tiered Budget:** SP (Full 4 phases + custom hand-drawn Impact Frames + Domain BG swap); UR (Cut-in + Auto B&W Shader + unique VFX); SSS/SSS+ (On-field zoom + Sigil flash + fast VFX).

### 1.3. Graphics & Performance Settings
- **Resolution Scaling:**
  - `FHD+` (Default, `1.0x` Render Scale, ASTC 2K Atlas, FXAA)
  - `2K` (`1.33x` Render Scale, MSAA 2x)
  - `4K` (`2.0x` Render Scale, HD/4K Sprite & Sigil Pack, MSAA 4x)
  - *Rule:* Ink outline thickness must scale proportionally to Normalized Screen Height so lines never thin out at 2K/4K.
- **FPS Targets:** `60` (Default), `90`, `120`, `144`.
  - Check `Screen.currentResolution.refreshRate`; lock unsupported tiers with hardware notice.
  - **Animation Decoupling (CRITICAL):** Camera, particles, UI, and Spine bone interpolation run at target FPS (`60–144`). `Line Boil` stays stepped at `6–8 FPS`. `Impact Frames` and `Hit-stop` MUST use `Time.deltaTime` (real-time seconds), NEVER frame counts.
- **Additional Toggles:** Device Load Meter (Smooth/Heavy/Overload), VFX Quality (Low/Med/High), Eye-Care Mode (reduce Impact Frame flash), Line Boil (On/Off), Real-time FPS Counter, Auto-Idle Power Saver (drops to 30 FPS after 3 mins idle).

---

## 2. CORE COMBAT SYSTEM & MATHEMATICAL FORMULAS

### 2.1. Battle Structure
- **Formation:** 6v6 Grid (3 Front Row, 3 Back Row) + 1 Invulnerable **Lemegeton Formation** (Slot 7).
- **Turn Order:** Determined by `SPD` (Speed) stat. Max 15 turns per battle.
- **Elemental Counter System (4-Cycle + 2-Special):**
  - Cycle: `Fire > Wind > Lightning > Water > Fire` (`+20%` Damage, `+15%` Effect Hit; resisted: `-15%` Damage).
  - Special: `Light <-> Dark` (counter each other, neutral to the 4 base elements).

### 2.2. Rage & Overflow System
- **Base Rage:** `0` to `100` (triggers Rage Skill at `>= 100`).
- **Rage Overflow:** Max cap `200` (expandable to `250` via Legendary Accessory `#86`). Every `25` Rage above `100` grants `+10%` Rage Skill Damage (max `+40%` at 200 Rage).
- **Rage Generation:** Normal Attack `+50`, Taking Damage `+15` (max `+30`/turn), Kill `+25`.

### 2.3. Combat Math Formulas
- **Standard Damage:**
  $$Damage = ATK \times M_{skill} \times \left(1 - \frac{DEF_{eff}}{DEF_{eff} + K}\right) \times M_{crit} \times M_{elem} \times M_{rage} \times M_{bonus} \times Rand$$
  - $DEF_{eff} = \max(0, DEF \times (1 - \%\text{ArmorPen}) - \text{FlatArmorPen})$
  - $K = 200 + 25 \times Level_{target}$
  - $M_{crit} = 1.0$ (non-crit) or $\max(1.25, 1.5 + \text{CritDmg} - \text{CritDmgRes})$
  - $M_{bonus} = \max(0.2, 1 + \%\text{DmgUp} - \%\text{DmgRed})$
  - $Rand \in [0.95, 1.05]$
  - **True Damage:** Bypasses $\left(1 - \frac{DEF_{eff}}{DEF_{eff} + K}\right)$.
- **Status Effect Hit Rate:**
  $$P_{hit} = \text{clamp}\left(P_{base} \times \frac{1 + \text{EffectHit}}{1 + \text{EffectRes}}, 0.10, 0.95\right)$$

### 2.4. Stat Balancing & Hard Caps
- **Base Level 1 Budget:** `HP = 2000`, `ATK = 200`, `DEF = 120`.
- **Role Weights:**
  - `Tanker`: HP `1.35`, ATK `0.75`, DEF `1.30`, SPD `95–102`
  - `DPS`: HP `0.85`, ATK `1.35`, DEF `0.80`, SPD `105–115`
  - `Control`: HP `0.95`, ATK `0.95`, DEF `0.95`, SPD `112–122`
  - `Support`: HP `1.10`, ATK `0.85`, DEF `1.05`, SPD `108–118`
  - `Bruiser`: HP `1.15`, ATK `1.10`, DEF `1.00`, SPD `100–108`
- **Tier Multipliers:** `SSS` (`1.00x`, `+0` SPD), `SSS+` (`1.15x`, `+3` SPD), `UR` (`1.32x`, `+6` SPD), `SP` (`1.50x`, `+10` SPD).
- **Level Growth Curve:**
  $$Stat(Lv) = Stat_{base} \times \left(1 + 0.12 \times (Lv - 1) + 0.008 \times (Lv - 1)^{1.8}\right)$$
- **Combat Power (CP):**
  $$CP = (HP \times 0.2) + (ATK \times 2.5) + (DEF \times 1.8) + (SPD \times 15) + (\text{Total \%Substats} \times 120)$$
- **Hard Caps (Mandatory Engine Rules):**
  - Max Rage Skill casts per hero per turn: **2**.
  - Max Total Damage Reduction: **75%**.
  - Max Total Dodge Rate: **65%**.

---

## 3. COMPLETE ROSTER: 72 DEMONS OF SOLOMON

*Legend: `N` = Normal Attack (+50 Rage unless noted), `R` = Rage Skill (100 Rage), `P` = Passive.*

### 3.1. Tier SP — Mythic (8 Heroes)
1. **#1 Baal** (Bruiser / Dark): `N` 1-target, random 1 of 3 heads (Cat +15% SPD, Toad Poison, King +25 Rage). `R` Heavy row dmg + Stealth 1 turn (+50% Dodge, untargetable by single-target). `P` On ally death, gain +15% ATK & Lifesteal stack.
2. **#8 Barbatos** (DPS / Wind): `N` Column pierce, -20% DEF (2t). `R` Massive dmg to 3 lowest-HP enemies; kill restores 75 Rage. `P` Cleanse 1 debuff at turn start, +20% Crit Rate.
3. **#9 Paimon** (Support / Light): `N` 1-target, +25 Rage to highest-ATK ally. `R` AoE dmg, team +30% ATK & +50 Rage. `P` While alive, lower-tier enemies suffer -10% ATK & SPD.
4. **#29 Astaroth** (Control / Dark): `N` 2-target Poison (8% max HP/t). `R` AoE dmg, 65% Stun front row, -50 Rage back row. `P` Immune to Poison/Burn; attackers have 40% chance of -25% ATK.
5. **#32 Asmodeus** (DPS / Fire): `N` 2-target + Burn. `R` Massive AoE; 50% gamble for +15% max HP True Dmg & +50 Rage refund. `P` Burned enemies lose 35% healing; each burn tick grants Asmodeus +5% Crit Dmg.
6. **#36 Stolas** (Support / Light): `N` 1-target + heal lowest-HP ally. `R` +50 Rage to 2 highest-ATK allies, -25% SPD & dispel 2 buffs on all enemies. `P` Battle start: Gem Shield blocks 1st CC for same-row allies.
7. **#62 Valac** (DPS / Dark): `N` 1-target, ignore 30% DEF. `R` 2-hit AoE; 2nd hit auto-crits if target `< 50%` HP. `P` +25% dmg vs shielded targets or targets with `> 2` buffs.
8. **#68 Belial** (Bruiser / Fire): `N` Front row + self Shield (15% max HP). `R` Heavy column dmg, strip all Shields and convert to self heal. `P` Immune to Rage reduction; on lethal hit, survive at 1 HP for 1 turn & gain 100 Rage (1/battle).

### 3.2. Tier UR — Overlord (16 Heroes)
- **#2 Agares** (Control / Wind): `N` 1-target, -15% SPD. `R` AoE, 50% Stun + block Rage gain 1t. `P` Hits through Dodge/Stealth for +30% dmg.
- **#3 Vassago** (Control / Light): `N` 1-target, steal 1 buff. `R` Mark 2 highest-Rage enemies (*Fate*: their Rage Skill deals -40% dmg & reflects 30%). `P` Battle start: team +15% Acc & EffRes (2t).
- **#7 Amon** (DPS / Fire): `N` Front row, 50% Burn. `R` Row dmg; detonates all Burn stacks immediately. `P` +20% ATK if adjacent to Fire/Dark ally.
- **#10 Buer** (Support / Wind): `N` 1-target, cleanse 1 debuff on lowest-HP ally. `R` Heavy team heal, full cleanse + HoT (2t). `P` Auto-heal lowest-HP ally 8% HP each turn.
- **#13 Beleth** (Control / Lightning): `N` 2 random targets, -15% ATK. `R` AoE, 60% Panic (attack ally/skip). `P` Battle start: -20 Rage to enemy front row.
- **#20 Purson** (Bruiser / Light): `N` 1-target, self +15% DEF. `R` Row dmg, 40% ArmorPen, team +20% Crit Rate (2t). `P` -30% Crit Dmg taken.
- **#26 Bune** (Support / Dark): `N` 1-target, drain 15% HP. `R` 3-target dmg + Revive 1 dead ally (45% HP, 50 Rage). `P` Any unit death grants Bune +35 Rage & +10% max HP.
- **#35 Marchosias** (DPS / Fire): `N` 1-target + Bleed (2t). `R` Massive single-target dmg, ignore 50% DEF vs Tankers. `P` Immune to Charm/Taunt; up to +45% ATK as HP drops.
- **#37 Phenex** (DPS / Fire): `N` 2-target + Burn. `R` AoE + heavy Burn, heal self for 30% dmg dealt. `P` On 1st death, revive next turn at 70% HP & auto-cast Rage Skill (1/battle).
- **#45 Vine** (Tanker / Lightning): `N` 1-target, 40% Stun. `R` Front row dmg, break Shields, team Shield 25% max HP. `P` Front row: reduces AoE dmg taken by team by 20%.
- **#51 Balam** (Control / Dark): `N` 1-target, -25 Rage. `R` 3-target dmg + Silence (1t) + self Stealth (1t). `P` On successful Dodge, counter with free Normal Attack.
- **#55 Orobas** (Tanker / Light): `N` 1-target, heal self 10% max HP. `R` Front row dmg + Taunt (2t) + Back row CC Immunity (1t). `P` Immune to Charm/Panic; +25% Crit Dmg Res.
- **#56 Gremory** (Control / Water): `N` 2-target, 35% Charm. `R` 3 highest-ATK enemies, 65% Charm + -20% DEF. `P` Charmed enemies take +25% dmg.
- **#63 Andras** (DPS / Dark): `N` Lowest-HP target, +20% Crit Rate. `R` Massive back-row single-target + *Betrayal* (heals/buffs deal dmg instead). `P` On Rage kill, cast extra Rage Skill at 70% dmg (1/turn).
- **#71 Dantalion** (Support / Water): `N` 1-target, copy 1 buff to ally. `R` Invert all buffs on 2 strongest enemies into debuffs. `P` Turn start: transfer 25 Rage from highest-Rage enemy to ally.
- **#72 Andromalius** (Bruiser / Lightning): `N` 1-target, Paralyze (-15% SPD). `R` Heavy dmg to highest-ATK enemy + Stun (1t) + return stolen Rage/Buffs. `P` Counter-attack (120% dmg) when enemy steals ally Rage/Buff.

### 3.3. Tier SSS+ — Archdemon (24 Heroes)
- **#5 Marbas** (Support / Wind): `N` 1-target, 50% Disease (-15% ATK). `R` Heal 3 allies + AoE Disease (-40% heal). `P` `<50%` HP: +15% DEF & EffRes.
- **#6 Valefor** (Control / Dark): `N` 1-target, steal 20 Rage. `R` 2 back-row targets, steal Shields & 30 Rage. `P` +20% Dodge; on dodge +10% ATK (max 3).
- **#12 Sitri** (Control / Fire): `N` 1-target, -20% DEF. `R` 3-target, strip Shields, -40% DEF, 45% Charm. `P` +15% dmg vs unshielded/DEF-broken targets.
- **#14 Leraje** (DPS / Wind): `N` 1-target, Grievous Wound. `R` Back-row AoE + uncleansable Bleed (3t). `P` +25% Crit Dmg vs Bleeding targets.
- **#15 Eligos** (Bruiser / Lightning): `N` Column pierce, +15% Crit Rate. `R` Heavy column dmg, front-row +20% ATK (2t). `P` Turn 1: +30 SPD & +25 Rage.
- **#16 Zepar** (Control / Fire): `N` 1-target, -30% healing received. `R` Row dmg, block all Healing & Revive (2t). `P` Heal 10% max HP when enemy heal is blocked.
- **#19 Sallos** (Support / Water): `N` 1-target + minor heal. `R` Team Shield (20% Sallos HP) + cleanse 1 CC on 2 allies. `P` Back row takes -15% dmg for 2 turns.
- **#21 Morax** (Support / Light): `N` 1-target, +15% Acc to carry. `R` Team +25% Crit Rate, +20% Crit Dmg (2t) + minor heal. `P` Battle start: +15% ATK Gem to carry.
- **#22 Ipos** (Support / Wind): `N` 1-target, self +10% SPD. `R` Cleanse Stun/Panic teamwide, +25% ATK & +20% EffRes (2t). `P` 30% chance to grant +15 Rage when ally casts Rage Skill.
- **#23 Aim** (DPS / Fire): `N` Front row + Burn. `R` AoE + 2 Burn stacks (2t). `P` Aim's Burn can Crit (at 50% of Aim's Crit Rate).
- **#24 Naberius** (Support / Dark): `N` 1-target, -15% ATK. `R` Full team cleanse; +5% ATK per debuff removed (max 25%). `P` Self-cleanse stat debuffs & gain +15 Rage.
- **#25 Glasya-Labolas** (DPS / Dark): `N` 1-target + Bleed. `R` Heavy 1-target (+40% dmg vs Bleed) + Stealth (1t). `P` Enemy death: heal 20% HP & +10% ATK permanently.
- **#28 Berith** (Bruiser / Fire): `N` 1-target, 50% -20% SPD. `R` Row dmg, convert enemy Shields into True Dmg. `P` 25% chance to force enemy Normal Attacks to Miss.
- **#30 Forneus** (Tanker / Water): `N` Front row, -15% ATK. `R` Front row dmg + big self Shield + 2 highest-ATK enemies deal -30% dmg (2t). `P` +25% EffRes; 30% chance to drain 15 Rage when hit.
- **#33 Gaap** (Control / Water): `N` 1-target, -20% Acc. `R` Back-row dmg, swap enemy front/back rows, -30 Rage. `P` Immune to Stun; +20% dmg vs Fire.
- **#34 Furfur** (DPS / Lightning): `N` 2-target, 30% Paralyze. `R` AoE, 40% Stun vs Paralyzed/Water. `P` Follow-up lightning (80% ATK) whenever any enemy is Stunned.
- **#39 Malphas** (Tanker / Wind): `N` 1-target + small Shield. `R` Heavy front-row Shield + 25% Reflect (2t). `P` Shield break explodes for 15% max HP dmg to enemy front row.
- **#41 Focalor** (DPS / Water): `N` Column dmg, -15% DEF. `R` Heavy row dmg (+35% vs Shields/Tankers). `P` Attackers lose 20% SPD (1t).
- **#42 Vepar** (Control / Water): `N` 2-target + Infection (DoT). `R` AoE + extend all DoTs on field by 1 turn. `P` Infected target spreads Infection to 2 allies on death.
- **#43 Sabnock** (Tanker / Lightning): `N` 1-target, -25% heal. `R` Self +40% DEF, Taunt front row, apply Wound to attackers (2t). `P` Reflect 6% current HP to attackers.
- **#54 Murmur** (Support / Dark): `N` 1-target + minor True Dmg. `R` 3-target dmg + summon 1 Spirit Warrior in empty dead-ally slot (2t). `P` Each dead ally grants team +15% ATK & DEF.
- **#61 Zagan** (Bruiser / Light): `N` 1-target, convert 1 enemy buff to self heal. `R` Row dmg, convert 1 team debuff to +15% ATK, -20% enemy DEF. `P` Immune to Panic/Silence.
- **#64 Flauros** (DPS / Fire): `N` 1-target + Burn. `R` Heavy 1-target (+45% dmg if target has any debuff). `P` -25% dmg taken from Dark & Control heroes.
- **#67 Amdusias** (Control / Wind): `N` 2-target, -10% SPD. `R` AoE, 50% Silence (1t) + team +20% SPD. `P` Turn 1: team +10% SPD.

### 3.4. Tier SSS — Demon (24 Heroes)
- **#4 Samigina** (Sup/Dark): `N` 1t -10% ATK. `R` 2t dmg, +20 Rage to 2 allies. `P` On death, team +25 Rage.
- **#11 Gusion** (Sup/Light): `N` 1t, +10% DEF to lowest-HP ally. `R` Front row +20% ATK & DEF (2t). `P` Team +15% EffRes (2t).
- **#17 Botis** (Bru/Dark): `N` 1t + Poison. `R` 1t heavy dmg + 2 Poison + self heal 15%. `P` +20% dmg vs Poisoned.
- **#18 Bathin** (DPS/Wind): `N` 1t, self +15% SPD. `R` Back-row lowest-HP snipe. `P` Turn 1: +15 SPD.
- **#27 Ronove** (Sup/Water): `N` 1t, self-cleanse 1. `R` Heal 2 allies + 15% SPD (2t). `P` +15% Healing Effect.
- **#31 Foras** (Bru/Wind): `N` 1t, +10% Dodge. `R` 1t dmg, self heal 25% + Stealth (1t). `P` +15% max HP.
- **#38 Halphas** (Sup/Lightning): `N` 1t, +10% ATK to carry. `R` 2 back-row allies +25% ATK & +15% ArmorPen (2t). `P` Back-row 10% HP Shield at start.
- **#40 Raum** (Ctrl/Dark): `N` 1t, steal 15% DEF. `R` 2t dmg, strip all buffs, -20 Rage. `P` +20% dmg vs UR/SP heroes.
- **#44 Shax** (Ctrl/Wind): `N` 1t, -20% Acc. `R` 2 back-row targets, Blind (50% miss) + Silence (1t). `P` +15% Dodge.
- **#46 Bifrons** (DPS/Dark): `N` 1t + Ghostfire DoT. `R` 3t dmg (+30% if any unit is dead). `P` Any death grants +20 Rage.
- **#47 Vual** (Sup/Fire): `N` 1t, +10% Crit Rate to 1 ally. `R` Heal 3 allies + team +15% ATK (2t). `P` Team -10% dmg taken vs Control.
- **#48 Haagenti** (Bru/Light): `N` 1t, transfer 1 self debuff to enemy. `R` Row dmg, self +25% ATK & DEF (2t). `P` +15% permanent DEF.
- **#49 Crocell** (Sup/Water): `N` 1t + minor self heal. `R` Team HoT (2t) + enemy front row -15% SPD. `P` Team +15% Burn Res.
- **#50 Furcas** (Bru/Fire): `N` 1t, 25% ArmorPen. `R` Column dmg + Burn (2t). `P` +20% Crit Rate vs front row.
- **#52 Alloces** (DPS/Fire): `N` 1t + Burn. `R` Row dmg, 40% Blind (2t). `P` +15% dmg vs Blind/Burn.
- **#53 Caim** (Ctrl/Wind): `N` 1t, -15 Rage. `R` 2t dmg + Burn + -20% Crit Dmg (2t). `P` +20% Dodge vs Normal Attacks.
- **#57 Ose** (Ctrl/Water): `N` 1t, 30% Panic. `R` Highest-ATK enemy, 65% Panic (1t). `P` +15% Effect Hit.
- **#58 Amy** (DPS/Fire): `N` 2t minor dmg. `R` AoE, ignore 20% DEF. `P` `>70%` HP: +15% ATK.
- **#59 Orias** (Sup/Wind): `N` 1t + Poison. `R` 2 front-row allies +20% Crit Rate & +15% Dodge (2t). `P` 40% chance to cleanse 1 Poison/turn.
- **#60 Vapula** (Tank/Lightning): `N` 1t + 10% HP Shield. `R` Front row dmg + team +30% DEF (2t). `P` -15% dmg from Normal Attacks.
- **#65 Andrealphus** (Ctrl/Wind): `N` 1t, -15% SPD. `R` Row dmg + Polymorph fastest enemy into Bird (no skills, -30% DEF, 1t). `P` +15% SPD.
- **#66 Kimaris** (Tank/Dark): `N` 1t, self heal 8%. `R` Row dmg + Taunt (1t) + self 25% DmgRed (2t). `P` `<50%` HP: +20% ATK.
- **#69 Decarabia** (DPS/Light): `N` 2t dmg. `R` 3 random targets + Blind (2t). `P` Back row: +15% Crit Rate.
- **#70 Seere** (DPS/Light): `N` 1t (+65 Rage). `R` 2 back-row targets + team +25% SPD (2t). `P` Turn 1: +30 SPD (Lv.2: +40 SPD & +25 Rage).

---

## 4. EQUIPMENT SYSTEM (10 SETS | 7 QUALITIES | 10 STARS | 32 MYTHIC AURAS)

### 4.1. Slots, Qualities & Star Upgrade
- **4 Slots per Hero:** Weapon (ATK), Armor (HP), Crown/Helm (DEF & EffRes), Boots (SPD).
- **7 Qualities:**
  1. `Mortal` (White, `1.0x`) — No piece passive.
  2. `Spirit` (Green, `1.3x`) — +1 minor substat.
  3. `Treasure` (Blue, `1.7x`) — Piece passive Lv.1 (40%).
  4. `Earth` (Purple, `2.2x`) — Piece passive Lv.2 (60%).
  5. `Heaven` (Orange, `2.9x`) — Piece passive Lv.3 (80%).
  6. `Saint` (Red, `3.8x`) — Piece passive Lv.4 (100%).
  7. `Mythic` (Black-Gold, `5.0x`) — Piece passive Max (125%) + **Unlocks 1 of 32 Mythic Sub-Effects**.
- **Star Upgrade (0 → 10★):** $Stat_{final} = Stat_{quality} \times (1 + 0.08 \times Star + MilestoneBonus)$ where `5★ = +15%`, `10★ = +35%`.
- **10★ Set Aura:** Wearing 4/4 pieces of the same set at `10★` activates the Set's unique visual & combat Aura (+25% stronger if all 4 are Mythic).

### 4.2. The 10 Mythological Equipment Sets
1. **Olympus Thunder** (Greek): 2pc `+15% SPD` | 4pc `25–55%` chance bonus Lightning (`30–65% ATK`) | 10★ Aura: Turn start zap 2 enemies (`-15% SPD, -10 Rage`).
2. **Valhalla War-Soul** (Norse): 2pc `+18% ATK` | 4pc Lower HP = up to `+20–50% ATK & Lifesteal` | 10★ Aura: Survive 1st lethal hit at 1 HP, immune rest of turn + strong counter.
3. **Golden Duat** (Egyptian): 2pc `+20% HP` | 4pc Start Shield `15–35%` HP (+30% EffRes while shielded) | 10★ Aura: Every 2 turns regenerate 50% Shield & cleanse 1 debuff.
4. **Tartarus Inferno** (Underworld): 2pc `+18% Crit Rate` | 4pc Crits deal `15–40%` missing-HP True Dmg | 10★ Aura: Rage Skill inflicts uncleansable Burn (`8% max HP/t`, 2t) to enemy front row.
5. **Yamata Dance** (Japanese): 2pc `+20% Dodge` | 4pc Dodge/Normal Attack stacks *Sword Intent* (`+5% ATK, +4% Crit`, max 5) | 10★ Aura: At 5 stacks, next hit auto-crits & ignores 50% DEF.
6. **Abyssal Atlantis** (Oceanic): 2pc `+20% Healing` | 4pc Heal/Shield grants ally `+10–25% DEF` (2t) | 10★ Aura: Turn start heal team 6% HP; overheal converts to Shield (1t).
7. **Eden Radiance** (Celestial): 2pc `+20% EffRes` | 4pc Block 1st CC every `3–2` turns & gain +25 Rage | 10★ Aura: Rage Skill cleanses 1 debuff on all allies.
8. **Nine-Provinces Shennong** (Eastern): 2pc `+18% DEF` | 4pc Reflect `12–30%` dmg & 30% chance `-15% ATK` | 10★ Aura: `-25%` AoE dmg taken & absorb 15% dmg for lowest-HP ally.
9. **Chaos of Babel** (Mesopotamian): 2pc `+25% Effect Hit` | 4pc `+10–25%` CC/Debuff hit; CC'd targets take `+15%` dmg | 10★ Aura: Inflicting CC drains 20 Rage & blocks buffs (1t).
10. **Ragnarök Apocalypse** (Norse End): 2pc `+25% Crit Dmg` | 4pc Kill restores `30–60` Rage & `+15%` next hit dmg | 10★ Aura: From Turn 3+, gain `+12%` permanent dmg/turn (max 5).

### 4.3. 32 Mythic Sub-Effects & 4/4 Sync Auras (Quality 7 Only)
*Wearing 4/4 Mythic pieces with the SAME sub-effect activates its Sync Aura (stacks with 10★ Set Aura).*
- **Offense (01–08):** `01 Berserk` (+6% dmg | Aura: +10% dmg/t, max 50%), `02 Sunder` (+6% Pen | Aura: 35% Pen, 2x Shield break), `03 Execute` (+8% dmg `<40%` HP | Aura: Execute `<20%` HP), `04 Tyrant` (+8% CritDmg | Aura: Crit splashes 20% to 2 enemies), `05 Bloodfeast` (+5% Lifesteal | Aura: Overheal -> Shield), `06 Smite` (15% +20% True Dmg on Normal | Aura: 10% max HP True Dmg bolt/action), `07 Hellfire` (+10% vs Debuffed | Aura: Auto-Burn front row/t), `08 Twin-Strike` (8% extra 30% hit | Aura: Rage Skill triggers 35% follow-up).
- **Defense (09–16):** `09 Unyielding` (+6% DmgRed | Aura: Single hit capped at 35% max HP), `10 Thorns` (+6% Reflect | Aura: 30% True Dmg Reflect), `11 Aegis` (5% start Shield | Aura: 15% Shield/t, break stuns attacker), `12 Regen` (3% HP/t | Aura: 12% HP/t + cleanse 1 DoT), `13 Crit-Guard` (+10% CritRes | Aura: Immune to Crits for 2t), `14 Bulwark` (+5% AoE Red | Aura: Same-row -25% AoE dmg), `15 Absorb` (15% -10% attacker ATK | Aura: Convert 15% dmg taken to next ATK), `16 Immortal` (`<30%` HP +12% DEF | Aura: Revive once at 50% HP + cleanse).
- **Speed & Control (17–24):** `17 Swift` (+6 SPD | Aura: +35 SPD, immune to Slow), `18 Oppress` (+6% EffHit | Aura: Enemies -20% EffRes), `19 Steadfast` (+6% EffRes | Aura: Immune Stun/Silence/Charm 2t), `20 Mirage` (+5% Dodge | Aura: +25% Dodge, dodge grants +20 Rage & +10% ATK), `21 Frost` (10% -10% SPD | Aura: 40% Freeze attackers 1t), `22 Plague` (+10% DoT dmg | Aura: All enemy DoTs +1t duration), `23 Soul-Lock` (15% -15% enemy heal | Aura: Enemies -35% Healing), `24 True-Sight` (+6% Acc | Aura: Undodgeable, +25% vs Stealth).
- **Rage & Support (25–32):** `25 Fury` (+10 start Rage | Aura: Start with **+100 Rage**), `26 Cycle` (Keep 8 Rage after cast | Aura: Refund 35 Rage after cast), `27 Drain` (20% -10 Rage on Normal | Aura: All skills -20 Rage & block hit-Rage), `28 Blessing` (+6% Healing | Aura: Rage Skill heals team 15% + cleanse 1), `29 Resonance` (+5% row ATK | Aura: Team +15% ATK & DEF), `30 Purify` (15% self-cleanse/t | Aura: Full self-cleanse/t, +15 Rage per debuff), `31 Formation` (+5% Ring charge | Aura: -1t Ring cycle, +30% Ring power), `32 Chaos` (Random +8% buff/t | Aura: Steal strongest enemy buff/t).

---

## 5. ACCESSORY SYSTEM (96 NON-UPGRADEABLE ITEMS)

- **Rules:** Max **3 unique-name accessories** per hero. Fixed stats by quality. Cannot be upgraded.
- **Common (Blue — 32 items | `#01–#32`):** Single/split basic stats (`+8–11%` ATK/HP/DEF/Crit/Dodge/Heal/Res/Pen, `+8–9` SPD, `+10` start Rage, `+6–8%` DmgRed/Reflect/Normal/Rage dmg).
- **Elite (Purple — 28 items | `#33–#60`):** 2 medium stats (`10–14%`) + minor action trigger (e.g., `#33` Normal heals 4%, `#35` 8% start Shield, `#36` +10 SPD Turn 1, `#43` +15 Rage on ally death, `#60` +25 start Rage).
- **Epic (Orange — 24 items | `#61–#84`):** 2 high stats (`16–22%`) + **Skill-Category Synergy**:
  - `#61` Single-target Rage +25% dmg & ignore Shield; `#62` AoE Rage (`>=3` targets) +20% Crit Dmg; `#63` Failed CC still drains 20 Rage & -15% SPD; `#64` Stealth/Revive grants 25% HP Shield; `#65` Burn targets -15% DEF; `#66` Bleed targets take +6% current HP on Normal; `#67` Poison explodes on expire/cleanse; `#68` Heal cleanses 1 debuff; `#69` Taunt grants +20% DmgRed; `#70` Counter/Reflect +30% dmg & +10 Rage; `#71` Absorb 50% of drained Rage; `#72` Dispel/Steal buff deals 8% max HP True Dmg; `#73` Death/Summon grants team 10% Shield; `#74` Ally ATK/DEF buffs +1t; `#75` Rage kill +15% permanent ATK (max 3); `#76` Auto-crit vs Stun/Paralyze; `#77` Shields +25% thicker; `#78` Cleanse heals 8% & +10 Rage; `#79` Back-row skills ignore 25% DEF & undodgeable; `#80` Row/Column skills +15% dmg per target hit; `#81` SPD buff adds +10% Crit Rate; `#82` Charmed/Panicked enemies deal +35% dmg; `#83` ATK/DEF debuff adds -15% Healing; `#84` Normal Attack after Rage deals 2x dmg.
- **Legendary (Red — 12 items | `#85–#96`):** 3 top stats (`20–28%`) + **Game-Changing Synergy**:
  - `#85 Broken Hourglass`: AoE Rage (`>=4` targets) refunds **35 Rage** & -10% enemy SPD.
  - `#86 Overflow Seal`: Raises Rage cap to **250**; every 25 overflow = **+15% dmg**.
  - `#87 Immortal Ash`: Burn/Poison/Bleed 50% chance to double-stack & **uncleansable**.
  - `#88 Twin-Shadow Gauntlet`: Normal Attack 35% chance to **double-cast** (triggers all side-effects, no extra Rage).
  - `#89 Blood-Tear Chalice`: Healing an ally grants **+15% ATK & +15 Rage** (1t).
  - `#90 Solomon's Mirror`: Buffing/Rage-boosting allies mirrors **100% effect to self**.
  - `#91 Immortal Heart`: Lethal hit triggers **Invincible** rest of turn + full cleanse (1/battle).
  - `#92 Dice of Fate`: Turn start gamble — 50% `+30% dmg`, 30% `+50 Rage`, 20% **Extra Turn** (3t CD).
  - `#93 Fate-Severing Blade`: Single-target Rage ignores **Immortality, Revive & Dmg Share**.
  - `#94 Usurper Crown`: Successful CC **inverts all target buffs to debuffs** (1t).
  - `#95 Ring of 72 Seals`: Boosts all percentage values in Hero's **Passive by +25%**.
  - `#96 Abyssal Pact`: Sacrifice 15% current HP on Rage Skill to convert **40% total dmg to True Dmg**.

---

## 6. LEMEGETON FORMATION & HERO PROGRESSION

### 6.1. Lemegeton Formation (5 Formations — Slot 7)
- **Energy Charge (100 pts):** Ally Normal `+8`, Ally Rage `+18`, Ally Death `+25`. Triggers **Solomon's Ring Skill** at 100 pts.
- **5 Formations:** `Ars Goetia` (18% team ATK True Dmg AoE + 20% ArmorPen), `Ars Theurgia` (+35 Rage to 3 carries, +20% team SPD, -20 enemy front Rage), `Ars Paulina` (Team 22% HP heal, cleanse 2, 12% Shield), `Ars Almadel` (3 enemies -25% DEF, -50% Heal, 45% Silence), `Ars Notoria` (Team +25% Crit Rate, +30% Crit Dmg, re-trigger 1 random ally's battle-start passive).
- **Upgrades:** Circle Level (`1–100`, Gold + Grimoire Shards) & Ring Engraving (`Tier 1–5`, Engraving Stones).

### 6.2. Hero Stars (0★ → 10★) & 3-Tier Awakening
- **Summon (0★):** 100 Shards -> Base 3 skills + Accessory Slot 1.
- **Gold Stars (1★–5★):** `50/50/80/80/100` Shards + Blood Seals. Unlocks: `2★` Acc Slot 2, `3★` Normal Lv.2, `5★` Rage Lv.2 + Acc Slot 3 + **Awakening Tier 1** (Enhanced Rage Overflow at `>=150` Rage + floating Sigil).
- **Red Stars (6★–10★):** `100/100/120/120/150` Shards + Same-Element SSS/SSS+ Fodder + Ancient Souls. Unlocks: `7★` Passive Lv.2, `8★` **Awakening Tier 2** (4th Skill — Legion Passive), `10★` **Awakening Tier 3 — True Form** (+20 Max Level, +20% EffHit/Res, True Form Sakuga Skin, upgraded Impact Frame, and **Battlefield Domain** for UR/SP).

---

## 7. GAME MODES, ECONOMY & EVENT MONETIZATION

### 7.1. Modes & Drop Cap Rule
- **Hard Drop Cap:** Normal gameplay NEVER drops Equipment above Quality 4 (`Earth`) or Accessories above Quality 2 (`Elite`).
- **7 Modes:**
  1. `72 Demon Islands` (Campaign/Sweep): Eq Q1–3, Acc Q1, **Blood Seals**, Gold, EXP.
  2. `Grimoire Realms` (Daily Resource Dungeons): Eq Q2–4, Star Stones, Refine Stones, **Blood Seals**.
  3. `Lemegeton Tower` (Endless + 6-Element Towers): Acc Q1–2, **Gift Box Q1–2**, Grimoire Shards.
  4. `Demon King World Boss` (Timed): Ranking rewards **Gift Box Q2–4**, **Blood Seals**, Star Stones.
  5. `Guild Boss`: Eq Q4 Selector, **Ancient Souls**, **Gift Box Q2**.
  6. `Sigil Arena` (Server 6v6): Acc Q2, **Blood Seals**, **Gift Box Q1–2**.
  7. `72 Legions Cross-Server` (14-day Bo3 Seasons): **Gift Box Q3–4**, Titles, Wildcard Shards.

### 7.2. Event Gift Boxes (4 Qualities — Exclusive VIP Gear Source)
*Every box guarantees base upgrade resources (EXP, Gold, Star/Refine Stones) + 1 roll for VIP Gear.*
- **Box Q1 (Bronze Seal - Blue):** Eq Q4 `15%`, Acc Q2 `10%`, **Eq Q5 `1.5%`**, Resources `73.5%`.
- **Box Q2 (Cursed Silver - Purple):** Eq Q5 `6%`, **Acc Q3 `1.8%`**, **Eq Q6 `0.8%`**, Resources `91.4%`.
- **Box Q3 (Demon King Gold - Orange):** Eq Q6 `3.5%`, Acc Q3 `2.5%`, **Eq Q7 Mythic `0.35%`**, **Acc Q4 Legendary `0.25%`**, Resources `93.4%`. *(Pity: 200 boxes -> Random Mythic/Legendary).*
- **Box Q4 (Solomon Obsidian - Red/Black):** Eq Q6 `12%`, Acc Q3 `8%`, **Eq Q7 Mythic `1.2%`**, **Acc Q4 Legendary `0.8%`**, 10★ Breakthrough Resources `78%`. *(Pity: 80 boxes -> Random Mythic/Legendary).*

### 7.3. Time-Limited Hero Shard Exchange (7-Day Rotating Banners)
- **Farmable Currencies (Carry-over enabled):** `Blood Seal` (~350–500/day F2P) & `Ancient Soul` (~40–60/day F2P).
- **Exchange Cost (for 100 Shards = 1 Hero):**
  - `SSS`: `1,500` Blood Seals (~3–4 days)
  - `SSS+`: `4,000` Blood Seals (~8–10 days)
  - `UR`: `12,000` Blood Seals + `1,500` Ancient Souls (~25–30 days)
  - `SP`: `30,000` Blood Seals + `4,500` Ancient Souls (~2–3 months)

---

## 8. AGENT IMPLEMENTATION ROADMAP (MVP FIRST)
1. **Data Layer:** Serialize the 72 Heroes, 10 Equipment Sets, 32 Mythic Auras, 96 Accessories, and 5 Formations into JSON/ScriptableObjects.
2. **Combat Engine (Headless):** Implement the 6v6 Turn Manager, `SPD` queue, Damage/Mitigation/Rage Overflow formulas, Status Effect system, and Hard Caps. Unit-test with the 4 vertical-slice heroes (`#1 Baal SP`, `#37 Phenex UR`, `#34 Furfur SSS+`, `#70 Seere SSS`).
3. **Rendering & Shaders:** Build the Sakuga UI 9-slice system, `Line Boil` shader, Normalized `Ink Outline`, and `Time.deltaTime`-based Black & White `Impact Frame` post-processing pass.
4. **Settings & Core Loop:** Wire up `FHD+/2K/4K` Render Scaling + `60/90/120/144` FPS manager, Campaign 10-stage loop, Gift Box opening ritual (x1/x10/x50), and Time-Limited Shard Exchange UI.