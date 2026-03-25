/* ═══════════════════════════════════════════════════════════ */
/* TOKEN OPTIMIZER — State compression for API calls         */
/* ═══════════════════════════════════════════════════════════ */

/**
 * Compress world state for API context windows.
 * Reduces token usage by 60-80% while preserving essential narrative context.
 */
export function compressStateForAPI(state, options = {}) {
  const {
    maxNpcs = 5,
    maxLocations = 3,
    maxQuests = 3,
    maxHistory = 5,
    maxLore = 5,
    includeInventory = false,
    includeFactions = false,
  } = options;

  const compressed = {};

  // Player (essential only)
  if (state.player) {
    compressed.p = {
      n: state.player.name,
      l: state.player.level,
      h: `${state.player.health}/${state.player.maxHealth}`,
      se: `${state.player.soulEnergy}/${state.player.maxSoulEnergy}`,
      co: state.player.corruption,
      pu: state.player.purity,
      k: state.player.karma,
      sc: state.player.soulClass,
      loc: state.currentBeat?.location,
    };

    if (includeInventory && state.player.inventory?.length) {
      compressed.p.inv = state.player.inventory
        .slice(0, 10)
        .map(i => `${i.name}(${i.rarity?.[0]})`);
    }
  }

  // Current beat
  if (state.currentBeat) {
    compressed.beat = {
      desc: state.currentBeat.description?.slice(0, 200),
      loc: state.currentBeat.location,
      mood: state.currentBeat.emotionalTone,
    };
  }

  // Nearby NPCs (most relevant)
  const currentLoc = state.currentBeat?.location;
  const nearbyNpcs = (state.npcs || [])
    .filter(n => n.isAlive && (!currentLoc || n.location === currentLoc))
    .slice(0, maxNpcs);

  if (nearbyNpcs.length) {
    compressed.npcs = nearbyNpcs.map(n => ({
      n: n.name,
      r: n.role,
      m: n.bis?.adaptation?.behaviorTowardPlayer || 'neutral',
      o: n.bis?.opinion?.overall || 0,
    }));
  }

  // Recent locations
  if (state.locations?.length) {
    compressed.locs = state.locations.slice(-maxLocations).map(l => ({
      n: l.name,
      t: l.type,
      co: l.corruption || 0,
    }));
  }

  // Active quests
  const activeQuests = (state.quests || []).filter(q => q.status === 'active').slice(0, maxQuests);
  if (activeQuests.length) {
    compressed.quests = activeQuests.map(q => ({
      n: q.name,
      obj: q.objectives?.[q.currentObjective],
    }));
  }

  // Recent choice history
  if (state.choiceHistory?.length) {
    compressed.hist = state.choiceHistory.slice(-maxHistory).map(c => c.text?.slice(0, 50));
  }

  // Key story flags
  if (state.storyFlags && Object.keys(state.storyFlags).length) {
    compressed.flags = state.storyFlags;
  }

  // Story state
  compressed.meta = {
    act: state.currentAct,
    tension: state.globalTension,
    turns: state.totalTurns,
  };

  // Factions (optional)
  if (includeFactions && state.factions?.length) {
    compressed.factions = state.factions
      .filter(f => f.isDiscovered && f.playerReputation !== 0)
      .map(f => ({ n: f.name, rep: f.currentStanding }));
  }

  // Lore
  if (state.lore?.length) {
    compressed.lore = state.lore.slice(-maxLore).map(l => l.title || l.name);
  }

  return compressed;
}

/**
 * Estimate token count for a string/object
 */
export function estimateTokens(content) {
  const str = typeof content === 'string' ? content : JSON.stringify(content);
  // Rough estimate: 1 token ≈ 4 characters for English text
  return Math.ceil(str.length / 4);
}

/**
 * Build optimized system prompt with compressed context
 */
export function buildOptimizedPrompt(state, taskDescription, options = {}) {
  const compressed = compressStateForAPI(state, options);
  const contextStr = JSON.stringify(compressed);
  const tokens = estimateTokens(contextStr);

  return {
    systemPrompt: `You are the AI Director for "Spiritual Realm," a fantasy adventure RPG. ${taskDescription}`,
    contextBlock: `WORLD STATE (${tokens} est. tokens):\n${contextStr}`,
    estimatedTokens: tokens,
  };
}

/**
 * Prioritize which context to include based on token budget
 */
export function buildPrioritizedContext(state, tokenBudget = 2000) {
  const levels = [
    { priority: 1, key: 'player', data: () => compressStateForAPI(state, { maxNpcs: 0, maxLocations: 0, maxQuests: 0, maxHistory: 0, maxLore: 0 }) },
    { priority: 2, key: 'beat', data: () => ({ beat: { desc: state.currentBeat?.description?.slice(0, 200), loc: state.currentBeat?.location } }) },
    { priority: 3, key: 'quests', data: () => ({ quests: (state.quests || []).filter(q => q.status === 'active').slice(0, 2).map(q => ({ n: q.name, obj: q.objectives?.[q.currentObjective] })) }) },
    { priority: 4, key: 'npcs', data: () => ({ npcs: (state.npcs || []).filter(n => n.isAlive).slice(0, 3).map(n => ({ n: n.name, m: n.bis?.adaptation?.behaviorTowardPlayer || 'neutral' })) }) },
    { priority: 5, key: 'history', data: () => ({ hist: state.choiceHistory?.slice(-3).map(c => c.text?.slice(0, 30)) }) },
    { priority: 6, key: 'factions', data: () => ({ factions: (state.factions || []).filter(f => f.isDiscovered).map(f => ({ n: f.name, rep: f.currentStanding })) }) },
    { priority: 7, key: 'lore', data: () => ({ lore: state.lore?.slice(-3).map(l => l.title) }) },
  ];

  let context = {};
  let currentTokens = 0;

  for (const level of levels) {
    const data = level.data();
    const tokens = estimateTokens(data);

    if (currentTokens + tokens <= tokenBudget) {
      context = { ...context, ...data };
      currentTokens += tokens;
    } else {
      break;
    }
  }

  return { context, estimatedTokens: currentTokens };
}
