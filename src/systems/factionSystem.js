/* ═══════════════════════════════════════════════════════════ */
/* FACTION SYSTEM — Reputation, ranks, perks, alignment      */
/* ═══════════════════════════════════════════════════════════ */

import { geminiJsonCall, selectModel } from '../services/geminiService.js';

// ─── REPUTATION TIERS ───
const REP_TIERS = [
  { name: 'Abhorred',     min: -1000, max: -500, perks: [], penalties: ['NPCs attack on sight'] },
  { name: 'Despised',     min: -500,  max: -200, perks: [], penalties: ['Merchants refuse trade', 'Guards are hostile'] },
  { name: 'Hostile',      min: -200,  max: -50,  perks: [], penalties: ['Higher prices', 'Reduced quest access'] },
  { name: 'Unfriendly',   min: -50,   max: -10,  perks: [], penalties: ['Slightly higher prices'] },
  { name: 'Neutral',      min: -10,   max: 10,   perks: [], penalties: [] },
  { name: 'Friendly',     min: 10,    max: 50,   perks: ['Lower prices', 'Basic quest access'] },
  { name: 'Honored',      min: 50,    max: 200,  perks: ['Significant discounts', 'Faction quests', 'Safe houses'] },
  { name: 'Revered',      min: 200,   max: 500,  perks: ['Best prices', 'Faction abilities', 'Political influence'] },
  { name: 'Exalted',      min: 500,   max: 1000, perks: ['Free services', 'Leadership perks', 'Unique items'] },
];

/**
 * Get faction standing info
 */
export function getFactionStanding(reputation) {
  for (const tier of REP_TIERS) {
    if (reputation >= tier.min && reputation <= tier.max) return tier;
  }
  return reputation > 1000 ? REP_TIERS[REP_TIERS.length - 1] : REP_TIERS[0];
}

// ─── DEFAULT FACTIONS ───
const DEFAULT_FACTIONS = [
  {
    id: 'faction_luminaries',
    name: 'The Luminaries',
    type: 'order',
    alignment: 'light',
    description: 'Guardians of the realm\'s sacred light, devoted to combating Lysara\'s corruption.',
    leader: 'Archangel Seraphiel',
    ranks: ['Aspirant', 'Torch-bearer', 'Radiant Knight', 'Luminary', 'Archon'],
    values: ['purity', 'sacrifice', 'order', 'protection'],
    enemies: ['faction_void_court'],
    allies: [],
    reputationEvents: {
      purification: +15, defeating_corruption: +10, helping_civilians: +5,
      corruption_embrace: -30, harming_innocent: -20, dark_pacts: -50,
    },
  },
  {
    id: 'faction_void_court',
    name: 'The Void Court',
    type: 'cult',
    alignment: 'dark',
    description: 'Lysara\'s loyal subjects who believe corruption is the path to true spiritual freedom.',
    leader: 'Lysara, Queen of Lust',
    ranks: ['Initiate', 'Corruptor', 'Void Speaker', 'Dark Emissary', 'Chosen'],
    values: ['freedom', 'power', 'desire', 'transformation'],
    enemies: ['faction_luminaries'],
    allies: [],
    reputationEvents: {
      corruption_embrace: +15, dark_pacts: +20, defeating_luminaries: +10,
      purification: -30, aiding_luminaries: -20,
    },
  },
  {
    id: 'faction_wanderers',
    name: 'The Wandering Souls',
    type: 'guild',
    alignment: 'neutral',
    description: 'Independent spirits who navigate between light and dark, trading knowledge and artifacts.',
    leader: 'The Collector',
    ranks: ['Drifter', 'Seeker', 'Pathfinder', 'Sage', 'Archon of Ways'],
    values: ['knowledge', 'balance', 'trade', 'survival'],
    enemies: [],
    allies: [],
    reputationEvents: {
      lore_discovery: +10, trade_fair: +5, exploration: +8,
      trade_unfair: -10, destroying_knowledge: -25,
    },
  },
  {
    id: 'faction_ashborn',
    name: 'The Ashborn Council',
    type: 'government',
    alignment: 'lawful',
    description: 'The ruling council of the Luminal Expanse, bureaucratic and powerful but riddled with political intrigue.',
    leader: 'High Arbiter Thane',
    ranks: ['Citizen', 'Petitioner', 'Advocate', 'Councilor', 'High Arbiter'],
    values: ['law', 'tradition', 'stability', 'governance'],
    enemies: [],
    allies: [],
    reputationEvents: {
      quest_completed: +5, obeying_law: +3, political_favor: +8,
      lawbreaking: -15, defying_council: -10,
    },
  },
];

/**
 * Initialize faction standings for a new player
 */
export function initializeFactions() {
  return DEFAULT_FACTIONS.map(f => ({
    ...f,
    playerReputation: 0,
    playerRank: 0,
    currentStanding: 'Neutral',
    questsCompleted: 0,
    isDiscovered: f.id === 'faction_luminaries',
  }));
}

/**
 * Update faction reputation based on an event
 */
export function updateFactionReputation(factions, eventType, amount = null) {
  return factions.map(faction => {
    const eventRep = faction.reputationEvents?.[eventType];
    if (!eventRep && !amount) return faction;

    const change = amount || eventRep || 0;
    const newRep = (faction.playerReputation || 0) + change;
    const standing = getFactionStanding(newRep);
    const rank = Math.min(
      (faction.ranks?.length || 1) - 1,
      Math.max(0, Math.floor((newRep + 100) / 150))
    );

    // Cross-faction ripple effects
    const ripple = {};
    if (change > 0 && faction.enemies?.length) {
      ripple.enemyPenalty = Math.round(-change * 0.3);
    }
    if (change > 0 && faction.allies?.length) {
      ripple.allyBonus = Math.round(change * 0.2);
    }

    return {
      ...faction,
      playerReputation: Math.max(-1000, Math.min(1000, newRep)),
      playerRank: rank,
      currentStanding: standing.name,
      _ripple: ripple,
    };
  });
}

/**
 * Check faction consequences (war, exile, etc.)
 */
export function checkFactionConsequences(factions, player) {
  const consequences = [];

  factions.forEach(f => {
    const standing = getFactionStanding(f.playerReputation || 0);

    if (standing.name === 'Abhorred') {
      consequences.push({
        factionId: f.id,
        type: 'bounty',
        description: `${f.name} has placed a bounty on your head.`,
      });
    }

    if (standing.name === 'Exalted' && !f._leadershipOffered) {
      consequences.push({
        factionId: f.id,
        type: 'leadership_offer',
        description: `${f.name} offers you a position of leadership.`,
      });
    }

    // Faction war check
    const enemyFactions = factions.filter(ef =>
      f.enemies?.includes(ef.id) && ef.playerReputation > 200 && f.playerReputation < -100
    );
    if (enemyFactions.length > 0) {
      consequences.push({
        factionId: f.id,
        type: 'faction_conflict',
        description: `Your allegiance has created tension between ${f.name} and ${enemyFactions.map(ef => ef.name).join(', ')}.`,
      });
    }
  });

  return consequences;
}

/**
 * Generate new faction via AI
 */
export async function generateFaction(apiKey, trigger, worldContext) {
  try {
    const result = await geminiJsonCall({
      apiKey,
      model: selectModel('standard'),
      systemPrompt: 'You are designing factions for a spiritual realm RPG. Create morally complex organizations with genuine philosophies.',
      userPrompt: `Generate a new faction for the spiritual realm. Trigger: ${trigger}.
World context: ${worldContext || 'The Luminal Expanse, corrupted by Lysara'}.

Return JSON with same structure as: { id, name, type, alignment, description, leader, ranks (5), values (4), enemies, allies, reputationEvents (6+) }`,
      temperature: 0.9,
      maxTokens: 800,
    });

    return {
      ...result,
      id: result.id || `faction_${Date.now()}`,
      playerReputation: 0,
      playerRank: 0,
      currentStanding: 'Neutral',
      questsCompleted: 0,
      isDiscovered: true,
    };
  } catch (err) {
    console.warn('Faction generation failed:', err);
    return null;
  }
}

export { REP_TIERS, DEFAULT_FACTIONS };
