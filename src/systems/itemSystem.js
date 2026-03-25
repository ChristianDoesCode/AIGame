/* ═══════════════════════════════════════════════════════════ */
/* ITEM & EQUIPMENT SYSTEM — Generation, modification, sets  */
/* ═══════════════════════════════════════════════════════════ */

import { geminiJsonCall, selectModel } from '../services/geminiService.js';
import { rollRarity, shouldGenerateNew } from './generationSystem.js';

// ─── ITEM TYPES ───
const ITEM_CATEGORIES = {
  Weapon:     ['Sword', 'Axe', 'Mace', 'Staff', 'Dagger', 'Bow', 'Spear', 'Scythe', 'SoulBlade', 'Ethereal Whip'],
  Armor:      ['Helmet', 'Chest', 'Legs', 'Boots', 'Gloves', 'Cloak'],
  Accessory:  ['Ring', 'Amulet', 'Bracelet', 'Earring', 'Anklet', 'Crown'],
  SoulGem:    ['Offensive', 'Defensive', 'Utility', 'Corrupted', 'Divine'],
  Consumable: ['Potion', 'Food', 'Scroll', 'Elixir', 'Essence', 'Tincture'],
  Material:   ['Ore', 'Herb', 'Crystal', 'Fabric', 'Bone', 'Essence', 'Rune Fragment'],
  Quest:      ['Key Item', 'Clue', 'Token', 'Map Fragment'],
  Lore:       ['Journal Page', 'Tablet', 'Memory Crystal', 'Engraved Stone'],
};

// ─── MATERIALS + RARITY BONUSES ───
const MATERIAL_TIERS = {
  Common:    { materials: ['Iron', 'Linen', 'Leather', 'Wood'],         statMult: 1.0 },
  Uncommon:  { materials: ['Silver', 'Woven Silk', 'Shadowhide'],       statMult: 1.3 },
  Rare:      { materials: ['Celestial Steel', 'Spiritweave', 'Soulwood'],statMult: 1.7 },
  Epic:      { materials: ['Voidsteel', 'Astralweave', 'Starlight Crystal'], statMult: 2.2 },
  Legendary: { materials: ['Divine Adamantine', 'Phoenix Down', 'Moonstone'], statMult: 3.0 },
  Mythic:    { materials: ['Primordial Essence', 'Tears of Creation'],   statMult: 4.0 },
  Divine:    { materials: ['God-Fragment'],                               statMult: 6.0 },
};

// ─── STAT RANGES BY SLOT ───
const SLOT_BASE_STATS = {
  Weapon:  { damage: [5, 15], stat: ['strength', 'spirit'] },
  Helmet:  { defense: [2, 6], stat: ['wisdom', 'willpower'] },
  Chest:   { defense: [4, 10], stat: ['vitality', 'willpower'] },
  Legs:    { defense: [3, 8], stat: ['agility', 'vitality'] },
  Boots:   { defense: [1, 4], stat: ['agility', 'luck'] },
  Gloves:  { defense: [1, 3], stat: ['strength', 'agility'] },
  Cloak:   { defense: [2, 5], stat: ['spirit', 'charisma'] },
  Ring:    { stat: ['any'], bonus: [1, 5] },
  Amulet:  { stat: ['spirit', 'charisma'], bonus: [2, 6] },
  SoulGem: { stat: ['spirit', 'willpower'], bonus: [3, 8] },
};

/**
 * Generate an item via AI
 */
export async function generateItem(apiKey, options = {}) {
  const {
    category = null, slot = null, rarity = null, playerLevel = 1,
    luck = 0, corruption = 0, theme = null, context = null,
  } = options;

  const finalRarity = rarity || rollRarity(playerLevel, luck, corruption);
  const materialTier = MATERIAL_TIERS[finalRarity] || MATERIAL_TIERS.Common;

  const { isNew } = shouldGenerateNew('items', context || 'partial');
  if (!isNew) return generateProceduralItem({ category, slot, rarity: finalRarity, playerLevel, materialTier });

  try {
    const result = await geminiJsonCall({
      apiKey,
      model: selectModel('standard'),
      systemPrompt: 'You are generating unique items for a spiritual realm fantasy RPG. Items should be evocative, lore-rich, and mechanically interesting.',
      userPrompt: `Generate a ${finalRarity} ${category || 'any type'} item for a level ${playerLevel} player.
${theme ? `Theme: ${theme}` : ''}${corruption > 30 ? ` The area is corrupted (${corruption}%).` : ''}

Return JSON:
{
  "name": "Creative, evocative name",
  "category": "${category || 'Weapon|Armor|Accessory|SoulGem|Consumable'}",
  "slot": "${slot || 'auto'}",
  "rarity": "${finalRarity}",
  "material": "one of: ${materialTier.materials.join(', ')}",
  "description": "Rich 2-sentence description with history/lore",
  "stats": {"damage": 0, "defense": 0, "vitality": 0, "strength": 0, "agility": 0, "spirit": 0, "willpower": 0, "charisma": 0, "wisdom": 0, "luck": 0},
  "specialEffect": {"name": "effect name", "description": "what it does", "trigger": "passive|on_hit|on_kill|on_low_hp|active"} or null,
  "setName": null or "Set name if part of a set",
  "setBonus": null or {"2pc": "bonus", "4pc": "bonus"},
  "isCorrupted": false,
  "corruptionEffect": null,
  "level": ${playerLevel},
  "value": estimated value in soul fragments,
  "visualPrompt": "Description for generating an item icon image"
}`,
      temperature: 0.9,
      maxTokens: 800,
    });

    return { ...result, id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
  } catch (err) {
    return generateProceduralItem({ category, slot, rarity: finalRarity, playerLevel, materialTier });
  }
}

/**
 * Procedural item generation (fallback, no AI call)
 */
export function generateProceduralItem({ category, slot, rarity, playerLevel, materialTier }) {
  const cat = category || Object.keys(ITEM_CATEGORIES)[Math.floor(Math.random() * 5)];
  const subTypes = ITEM_CATEGORIES[cat] || ['Unknown'];
  const subType = subTypes[Math.floor(Math.random() * subTypes.length)];
  const material = materialTier?.materials?.[Math.floor(Math.random() * materialTier.materials.length)] || 'Iron';
  const mult = materialTier?.statMult || 1.0;

  const baseStats = SLOT_BASE_STATS[subType] || SLOT_BASE_STATS.Ring || { bonus: [1, 3] };
  const stats = {};

  if (baseStats.damage) {
    stats.damage = Math.round((baseStats.damage[0] + Math.random() * (baseStats.damage[1] - baseStats.damage[0])) * mult);
  }
  if (baseStats.defense) {
    stats.defense = Math.round((baseStats.defense[0] + Math.random() * (baseStats.defense[1] - baseStats.defense[0])) * mult);
  }
  if (baseStats.stat) {
    const statName = baseStats.stat[0] === 'any'
      ? ['vitality', 'strength', 'agility', 'spirit'][Math.floor(Math.random() * 4)]
      : baseStats.stat[Math.floor(Math.random() * baseStats.stat.length)];
    const bonus = baseStats.bonus || baseStats.damage || [1, 3];
    stats[statName] = Math.round((bonus[0] + Math.random() * (bonus[1] - bonus[0])) * mult);
  }

  const prefixes = {
    Common: ['Simple', 'Plain', 'Basic'], Uncommon: ['Fine', 'Sturdy', 'Keen'],
    Rare: ['Noble', 'Ancient', 'Blessed'], Epic: ['Ethereal', 'Radiant', 'Wrathful'],
    Legendary: ['Celestial', 'Divine', 'Mythic'], Mythic: ['Primordial', 'Abyssal'],
    Divine: ['God-forged'],
  };
  const prefix = (prefixes[rarity] || prefixes.Common)[Math.floor(Math.random() * (prefixes[rarity] || prefixes.Common).length)];

  return {
    id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: `${prefix} ${material} ${subType}`,
    category: cat,
    slot: slot || subType,
    rarity: rarity || 'Common',
    material,
    description: `A ${rarity?.toLowerCase()} ${subType.toLowerCase()} forged from ${material.toLowerCase()}.`,
    stats,
    specialEffect: null,
    setName: null,
    isCorrupted: false,
    level: playerLevel || 1,
    value: Math.round(10 * (materialTier?.statMult || 1) * (playerLevel || 1)),
  };
}

/**
 * Compare two items and return the better one + comparison summary
 */
export function compareItems(itemA, itemB) {
  if (!itemA && !itemB) return null;
  if (!itemA) return { better: 'B', item: itemB, comparison: 'New item' };
  if (!itemB) return { better: 'A', item: itemA, comparison: 'Current item' };

  const aScore = Object.values(itemA.stats || {}).reduce((s, v) => s + v, 0);
  const bScore = Object.values(itemB.stats || {}).reduce((s, v) => s + v, 0);

  const diffs = {};
  const allStats = new Set([...Object.keys(itemA.stats || {}), ...Object.keys(itemB.stats || {})]);
  allStats.forEach(stat => {
    const a = (itemA.stats || {})[stat] || 0;
    const b = (itemB.stats || {})[stat] || 0;
    if (a !== b) diffs[stat] = b - a;
  });

  return {
    better: bScore > aScore ? 'B' : 'A',
    item: bScore > aScore ? itemB : itemA,
    diffs,
    totalDiff: bScore - aScore,
    comparison: `${bScore > aScore ? 'Upgrade' : 'Downgrade'}: ${bScore - aScore > 0 ? '+' : ''}${bScore - aScore} total stats`,
  };
}

/**
 * Equip an item (returns updated player + unequipped item if any)
 */
export function equipItem(player, item) {
  const slotMap = {
    Sword: 'weapon', Axe: 'weapon', Mace: 'weapon', Staff: 'weapon', Dagger: 'weapon',
    Bow: 'weapon', Spear: 'weapon', Scythe: 'weapon', SoulBlade: 'weapon', 'Ethereal Whip': 'weapon',
    Helmet: 'helmet', Chest: 'chest', Legs: 'legs', Boots: 'boots', Gloves: 'gloves', Cloak: 'cloak',
    Ring: 'accessory1', Amulet: 'accessory1', Bracelet: 'accessory2',
    Offensive: 'soulGem', Defensive: 'soulGem', Utility: 'soulGem',
  };

  let slot = slotMap[item.slot] || slotMap[item.category] || item.slot;

  // Auto-select accessory slot
  if (slot === 'accessory1' && player.accessory1 && !player.accessory2) {
    slot = 'accessory2';
  }

  const unequipped = player[slot] || null;
  const updated = { ...player, [slot]: item };

  // Remove from inventory
  updated.inventory = (player.inventory || []).filter(i => i.id !== item.id);
  if (unequipped) updated.inventory = [...updated.inventory, unequipped];

  return { player: updated, unequipped };
}

export { ITEM_CATEGORIES, MATERIAL_TIERS, SLOT_BASE_STATS };
