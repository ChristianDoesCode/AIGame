/* ═══════════════════════════════════════════════════════════ */
/* GENERATION SYSTEM — Probability Engine (Part 3)           */
/* ═══════════════════════════════════════════════════════════ */

// ─── DECAY RATE CONFIGURATION ───
const GENERATION_CONFIG = {
  dimensions:       { startP: 100, decay: 15, floor: 15 },
  worlds:           { startP: 100, decay: 10, floor: 20 },
  continents:       { startP: 100, decay: 8,  floor: 20 },
  regions:          { startP: 100, decay: 5,  floor: 25 },
  locations:        { startP: 100, decay: 3,  floor: 30 },
  subLocations:     { startP: 100, decay: 2,  floor: 35 },
  npcs:             { startP: 100, decay: 2,  floor: 25 },
  npcDialogue:      { startP: 100, decay: 0,  floor: 100 },
  enemies:          { startP: 100, decay: 4,  floor: 20 },
  enemyVariants:    { startP: 80,  decay: 2,  floor: 30 },
  items:            { startP: 100, decay: 1,  floor: 30 },
  itemTypes:        { startP: 100, decay: 8,  floor: 15 },
  itemRarities:     { startP: 100, decay: 20, floor: 10 },
  itemProperties:   { startP: 100, decay: 3,  floor: 25 },
  itemMaterials:    { startP: 100, decay: 5,  floor: 20 },
  itemSetBonuses:   { startP: 100, decay: 10, floor: 15 },
  weaponTypes:      { startP: 100, decay: 10, floor: 15 },
  armorTypes:       { startP: 100, decay: 10, floor: 15 },
  spells:           { startP: 100, decay: 3,  floor: 20 },
  spellSchools:     { startP: 100, decay: 12, floor: 15 },
  statusEffects:    { startP: 100, decay: 5,  floor: 20 },
  craftingRecipes:  { startP: 100, decay: 2,  floor: 30 },
  craftingMaterials:{ startP: 100, decay: 4,  floor: 25 },
  quests:           { startP: 100, decay: 1,  floor: 40 },
  questTypes:       { startP: 100, decay: 12, floor: 20 },
  factions:         { startP: 100, decay: 15, floor: 15 },
  lore:             { startP: 100, decay: 0.5,floor: 50 },
  hazards:          { startP: 100, decay: 5,  floor: 25 },
  weatherTypes:     { startP: 100, decay: 3,  floor: 30 },
  puzzleTypes:      { startP: 100, decay: 8,  floor: 20 },
  trapTypes:        { startP: 100, decay: 6,  floor: 20 },
  currencyTypes:    { startP: 100, decay: 20, floor: 10 },
  languages:        { startP: 100, decay: 15, floor: 10 },
  religions:        { startP: 100, decay: 15, floor: 10 },
  architecturalStyles: { startP: 100, decay: 8, floor: 20 },
  flora:            { startP: 100, decay: 3,  floor: 25 },
  fauna:            { startP: 100, decay: 3,  floor: 25 },
  portalTypes:      { startP: 100, decay: 10, floor: 15 },
  titles:           { startP: 100, decay: 5,  floor: 20 },
  festivals:        { startP: 100, decay: 10, floor: 15 },
  musicThemes:      { startP: 100, decay: 5,  floor: 25 },
  artStyles:        { startP: 100, decay: 8,  floor: 20 },
  colorPalettes:    { startP: 100, decay: 6,  floor: 25 },
  emotionAuras:     { startP: 100, decay: 10, floor: 15 },
};

// Generation trackers
const generationCounts = {};
const turnsSinceLastNew = {};

/**
 * Calculate probability of generating new content vs reusing existing
 * P(new) = max(FLOOR, 100% - (count × DECAY)) × NOVELTY × CONTEXT × STORY_NEED
 */
export function getGenerationProbability(category, contextType = 'partial', storyNeed = 1.0) {
  const config = GENERATION_CONFIG[category];
  if (!config) return 0.5;

  const count = generationCounts[category] || 0;
  const turnsSince = turnsSinceLastNew[category] || 0;

  // Base probability with decay
  const baseP = Math.max(config.floor, config.startP - (count * config.decay));

  // Novelty multiplier: increases when nothing new has been generated recently
  const novelty = Math.min(1.5, 1.0 + (turnsSince * 0.05));

  // Context multiplier
  const contextMults = { uncharted: 1.3, partial: 1.0, familiar: 0.7 };
  const context = contextMults[contextType] || 1.0;

  // Story need: 0 = force reuse, 1.0 = normal, 2.0 = force new
  const need = Math.max(0, Math.min(2.0, storyNeed));

  return Math.min(100, (baseP / 100) * novelty * context * need * 100);
}

/**
 * Roll to determine if we should generate new content
 */
export function shouldGenerateNew(category, contextType, storyNeed) {
  const prob = getGenerationProbability(category, contextType, storyNeed);
  const roll = Math.random() * 100;
  const isNew = roll < prob;

  if (isNew) {
    generationCounts[category] = (generationCounts[category] || 0) + 1;
    turnsSinceLastNew[category] = 0;
  } else {
    // Increment turns since last new for all categories each turn
    Object.keys(GENERATION_CONFIG).forEach(cat => {
      turnsSinceLastNew[cat] = (turnsSinceLastNew[cat] || 0) + 1;
    });
  }

  return { isNew, probability: prob, roll };
}

/**
 * Reset counters (for new game)
 */
export function resetGenerationCounters() {
  Object.keys(generationCounts).forEach(k => delete generationCounts[k]);
  Object.keys(turnsSinceLastNew).forEach(k => delete turnsSinceLastNew[k]);
}

// ─── RARITY ROLL ───
const RARITY_WEIGHTS = {
  Common:    { weight: 40, minLevel: 1 },
  Uncommon:  { weight: 25, minLevel: 1 },
  Rare:      { weight: 18, minLevel: 3 },
  Epic:      { weight: 10, minLevel: 5 },
  Legendary: { weight: 5,  minLevel: 8 },
  Mythic:    { weight: 1.5,minLevel: 12 },
  Divine:    { weight: 0.5,minLevel: 15 },
};

export function rollRarity(playerLevel = 1, luckBonus = 0, locationCorruption = 0) {
  const eligible = Object.entries(RARITY_WEIGHTS)
    .filter(([, v]) => playerLevel >= v.minLevel);

  const totalWeight = eligible.reduce((sum, [, v]) => sum + v.weight, 0);
  let roll = Math.random() * totalWeight;

  // Luck bonus shifts roll toward rarer items
  roll = Math.max(0, roll - (luckBonus * 0.5));

  // Corruption increases chance of corrupted items at higher rarities
  if (locationCorruption > 50) {
    roll = Math.max(0, roll - (locationCorruption * 0.1));
  }

  for (const [rarity, cfg] of eligible) {
    roll -= cfg.weight;
    if (roll <= 0) return rarity;
  }
  return 'Common';
}

// ─── CHEST GENERATION ───
const CHEST_TIERS = {
  Wooden:  { minItems: 1, maxItems: 3, minRarity: 'Common',    maxRarity: 'Uncommon' },
  Iron:    { minItems: 2, maxItems: 4, minRarity: 'Common',    maxRarity: 'Rare' },
  Crystal: { minItems: 2, maxItems: 5, minRarity: 'Uncommon',  maxRarity: 'Epic' },
  Void:    { minItems: 3, maxItems: 6, minRarity: 'Rare',      maxRarity: 'Legendary' },
  Soul:    { minItems: 3, maxItems: 8, minRarity: 'Epic',      maxRarity: 'Mythic' },
};

export function determineChestTier(locationDifficulty = 1, corruption = 0) {
  const score = locationDifficulty + (corruption / 20);
  if (score >= 8) return 'Soul';
  if (score >= 6) return 'Void';
  if (score >= 4) return 'Crystal';
  if (score >= 2) return 'Iron';
  return 'Wooden';
}

export function rollChestContents(tier, playerLevel, luck) {
  const cfg = CHEST_TIERS[tier] || CHEST_TIERS.Wooden;
  const itemCount = cfg.minItems + Math.floor(Math.random() * (cfg.maxItems - cfg.minItems + 1));
  const items = [];

  for (let i = 0; i < itemCount; i++) {
    items.push({
      rarity: rollRarity(playerLevel, luck),
      isNew: shouldGenerateNew('items', 'partial', 1.0).isNew,
    });
  }

  return { tier, items };
}

// ─── PORTAL GENERATION ───
export function rollPortalDestination() {
  const roll = Math.random() * 100;
  if (roll < 40) return 'same_dimension';
  if (roll < 70) return 'new_world';
  if (roll < 90) return 'new_dimension';
  return 'pocket_realm';
}

export function rollPortalType() {
  const types = ['stable', 'unstable', 'corrupted', 'ancient', 'living'];
  return types[Math.floor(Math.random() * types.length)];
}

// ─── INTERCONNECTION HELPERS ───
export function getRequiredGenerations(category) {
  const rules = {
    dimension: ['world', 'lore', 'portalType', 'species', 'artStyle', 'colorPalette'],
    world: ['continent', 'faction', 'material', 'hazard', 'architecturalStyle', 'musicTheme'],
    npc: ['name', 'role', 'personality', 'backstory', 'opinion', 'secret', 'questHook'],
    item: ['name', 'type', 'rarity', 'description', 'properties', 'material', 'lore', 'icon'],
    enemy: ['name', 'species', 'element', 'stats', 'abilities', 'lootTable', 'behavior'],
    location: ['name', 'type', 'atmosphere', 'npcRoster', 'hazards', 'lootDensity', 'corruption', 'pointOfInterest'],
  };
  return rules[category] || [];
}

export { GENERATION_CONFIG, CHEST_TIERS, RARITY_WEIGHTS };
