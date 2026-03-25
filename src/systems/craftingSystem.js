/* ═══════════════════════════════════════════════════════════ */
/* CRAFTING SYSTEM — Recipes, materials, crafting bench       */
/* ═══════════════════════════════════════════════════════════ */

import { geminiJsonCall, selectModel } from '../services/geminiService.js';
import { rollRarity, shouldGenerateNew } from './generationSystem.js';

// ─── CRAFTING STATIONS ───
const STATION_TYPES = {
  anvil:      { name: 'Soul Anvil',        categories: ['Weapon', 'Armor'] },
  alchemy:    { name: 'Alchemical Basin',  categories: ['Consumable', 'Material'] },
  enchanting: { name: 'Enchanting Circle', categories: ['Accessory', 'SoulGem'] },
  weaving:    { name: 'Spirit Loom',       categories: ['Cloak', 'Fabric armor'] },
  cooking:    { name: 'Ethereal Hearth',   categories: ['Food', 'Elixir'] },
};

// ─── BASE RECIPES ───
const DEFAULT_RECIPES = [
  {
    id: 'recipe_health_potion',
    name: 'Healing Essence',
    station: 'alchemy',
    materials: [
      { name: 'Ethereal Herb', quantity: 2 },
      { name: 'Crystal Vial', quantity: 1 },
    ],
    result: {
      name: 'Healing Essence',
      category: 'Consumable',
      slot: 'Potion',
      rarity: 'Common',
      description: 'A shimmering potion that restores vitality.',
      stats: {},
      effect: { type: 'heal', amount: 30 },
    },
    difficulty: 1,
    xpReward: 10,
  },
  {
    id: 'recipe_se_potion',
    name: 'Soul Tincture',
    station: 'alchemy',
    materials: [
      { name: 'Spirit Moss', quantity: 2 },
      { name: 'Crystal Vial', quantity: 1 },
    ],
    result: {
      name: 'Soul Tincture',
      category: 'Consumable',
      slot: 'Potion',
      rarity: 'Common',
      description: 'A glowing tincture that restores soul energy.',
      stats: {},
      effect: { type: 'restore_se', amount: 20 },
    },
    difficulty: 1,
    xpReward: 10,
  },
  {
    id: 'recipe_purification_salt',
    name: 'Purification Salt',
    station: 'alchemy',
    materials: [
      { name: 'Sacred Crystal', quantity: 1 },
      { name: 'Celestial Dust', quantity: 3 },
    ],
    result: {
      name: 'Purification Salt',
      category: 'Consumable',
      slot: 'Essence',
      rarity: 'Uncommon',
      description: 'Scatter to purify a corrupted area or cleanse corruption from the soul.',
      stats: {},
      effect: { type: 'purify', amount: 10 },
    },
    difficulty: 3,
    xpReward: 25,
  },
];

/**
 * Check if player has materials for a recipe
 */
export function canCraft(recipe, inventory) {
  return recipe.materials.every(mat => {
    const inInventory = inventory.filter(i =>
      i.name.toLowerCase().includes(mat.name.toLowerCase()) ||
      i.category === 'Material'
    );
    const totalQuantity = inInventory.reduce((sum, i) => sum + (i.quantity || 1), 0);
    return totalQuantity >= mat.quantity;
  });
}

/**
 * Execute crafting — consume materials and produce item
 */
export function craftItem(recipe, inventory, playerLevel, luck, craftingSkill = 0) {
  if (!canCraft(recipe, inventory)) return { success: false, error: 'Missing materials' };

  // Remove materials
  const updatedInventory = [...inventory];
  recipe.materials.forEach(mat => {
    let remaining = mat.quantity;
    for (let i = updatedInventory.length - 1; i >= 0 && remaining > 0; i--) {
      if (updatedInventory[i].name.toLowerCase().includes(mat.name.toLowerCase())) {
        const qty = updatedInventory[i].quantity || 1;
        if (qty <= remaining) {
          remaining -= qty;
          updatedInventory.splice(i, 1);
        } else {
          updatedInventory[i] = { ...updatedInventory[i], quantity: qty - remaining };
          remaining = 0;
        }
      }
    }
  });

  // Quality roll — crafting skill + luck influence quality
  const qualityRoll = Math.random() * 100 + craftingSkill * 2 + luck;
  let qualityMult = 1.0;
  let qualityLabel = 'Standard';

  if (qualityRoll > 95) { qualityMult = 1.5; qualityLabel = 'Masterwork'; }
  else if (qualityRoll > 80) { qualityMult = 1.3; qualityLabel = 'Superior'; }
  else if (qualityRoll > 60) { qualityMult = 1.1; qualityLabel = 'Fine'; }
  else if (qualityRoll < 10) { qualityMult = 0.7; qualityLabel = 'Flawed'; }

  // Create result item
  const item = {
    ...recipe.result,
    id: `item_crafted_${Date.now()}`,
    quality: qualityLabel,
    level: playerLevel,
    quantity: 1,
  };

  // Scale stats by quality
  if (item.stats) {
    Object.keys(item.stats).forEach(k => {
      item.stats[k] = Math.round(item.stats[k] * qualityMult);
    });
  }
  if (item.effect?.amount) {
    item.effect.amount = Math.round(item.effect.amount * qualityMult);
  }

  // Update name for special quality
  if (qualityLabel !== 'Standard') {
    item.name = `${qualityLabel} ${item.name}`;
  }

  return {
    success: true,
    item,
    updatedInventory,
    quality: qualityLabel,
    xpGained: recipe.xpReward || 10,
  };
}

/**
 * Generate a new recipe via AI
 */
export async function generateRecipe(apiKey, options = {}) {
  const { station = null, playerLevel = 1, knownRecipes = [], context = '' } = options;
  const { isNew } = shouldGenerateNew('craftingRecipes', 'partial');
  if (!isNew && knownRecipes.length > 10) return null;

  try {
    const result = await geminiJsonCall({
      apiKey,
      model: selectModel('standard'),
      systemPrompt: 'You are creating crafting recipes for a spiritual realm fantasy RPG. Recipes should be thematic, balanced, and worth the effort.',
      userPrompt: `Generate a crafting recipe. Player level: ${playerLevel}. ${station ? `Station: ${station}` : ''} ${context}
Known recipes: ${knownRecipes.map(r => r.name).join(', ') || 'none'}.

Return JSON:
{
  "id": "recipe_[unique]",
  "name": "Recipe name",
  "station": "${station || 'anvil|alchemy|enchanting|weaving|cooking'}",
  "materials": [{"name": "Material", "quantity": 1}],
  "result": {"name": "Item name", "category": "category", "slot": "slot", "rarity": "rarity", "description": "description", "stats": {}, "effect": null},
  "difficulty": 1-10,
  "xpReward": 10-100,
  "discoveryHint": "How player might discover this recipe"
}`,
      temperature: 0.9,
      maxTokens: 600,
    });

    return { ...result, id: result.id || `recipe_${Date.now()}` };
  } catch (err) {
    console.warn('Recipe generation failed:', err);
    return null;
  }
}

/**
 * Discover recipes through experimentation
 */
export function experimentCraft(materials, knownRecipes = []) {
  // Check if material combination matches any known recipe
  const materialNames = materials.map(m => m.name.toLowerCase()).sort();

  for (const recipe of knownRecipes) {
    const recipeNames = recipe.materials.map(m => m.name.toLowerCase()).sort();
    if (JSON.stringify(materialNames) === JSON.stringify(recipeNames)) {
      return { discovered: true, recipe, isKnown: true };
    }
  }

  return { discovered: false, recipe: null, chance: Math.random() < 0.2 };
}

/**
 * Get all known recipes for a crafting station
 */
export function getRecipesForStation(stationType, knownRecipes = []) {
  return [...DEFAULT_RECIPES, ...knownRecipes].filter(r => r.station === stationType);
}

export { STATION_TYPES, DEFAULT_RECIPES };
