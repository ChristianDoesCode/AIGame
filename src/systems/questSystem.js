/* ═══════════════════════════════════════════════════════════ */
/* QUEST SYSTEM — Dynamic quest generation & management      */
/* ═══════════════════════════════════════════════════════════ */

import { geminiJsonCall, selectModel } from '../services/geminiService.js';
import { shouldGenerateNew } from './generationSystem.js';

// ─── QUEST TYPES ───
const QUEST_TYPES = [
  'Investigation', 'Escort', 'Retrieval', 'Assassination', 'Mercy',
  'Diplomacy', 'Exploration', 'Puzzle', 'Defense', 'Heist',
  'Trial', 'Moral Dilemma', 'Race Against Time', 'Crafting Challenge',
  'Arena Combat', 'Political Intrigue', 'Purification Ritual',
  'Memory Dive', 'Spirit Court',
];

// ─── QUEST TRIGGERS ───
export function checkQuestTriggers(state) {
  const triggers = [];
  const activeQuests = state.quests?.filter(q => q.status === 'active') || [];

  // Ensure minimum 2 active quests
  if (activeQuests.length < 2) {
    triggers.push({ type: 'quest_drought', priority: 'high' });
  }

  // NPC relationship milestones
  state.npcs?.forEach(npc => {
    if (!npc.isAlive || !npc.bis) return;
    const opinion = npc.bis.opinion?.overall || 0;
    const trust = npc.bis.opinion?.trust || 0;

    if (opinion > 50 && trust > 40 && !npc._questOffered) {
      triggers.push({ type: 'npc_trust', npcId: npc.id, npcName: npc.name, priority: 'medium' });
    }
    if (npc.bis.adaptation?.behaviorTowardPlayer === 'Vengeful' && !npc._revengeQuestActive) {
      triggers.push({ type: 'npc_revenge', npcId: npc.id, npcName: npc.name, priority: 'high' });
    }
    if (npc.bis.adaptation?.behaviorTowardPlayer === 'Desperate' && !npc._helpQuestActive) {
      triggers.push({ type: 'npc_desperate', npcId: npc.id, npcName: npc.name, priority: 'high' });
    }
    if (npc.bis.adaptation?.behaviorTowardPlayer === 'Mentoring' && !npc._trainingQuestActive) {
      triggers.push({ type: 'npc_mentor', npcId: npc.id, npcName: npc.name, priority: 'medium' });
    }
  });

  // Main quest pacing
  const turnsSinceMainQuest = state.totalTurns - (state.storyFlags?.lastMainQuestTurn || 0);
  if (turnsSinceMainQuest > 20) {
    triggers.push({ type: 'main_quest_urgency', priority: 'critical' });
  }

  // New location discovery
  const currentLoc = state.locations?.[state.locations.length - 1];
  if (currentLoc && !currentLoc._questGenerated) {
    triggers.push({ type: 'new_location', locationId: currentLoc.id, priority: 'low' });
  }

  // Lore discovery
  if (state.lore?.length > 0 && state.lore.some(l => l._unprocessed)) {
    triggers.push({ type: 'lore_discovery', priority: 'low' });
  }

  return triggers.sort((a, b) => {
    const p = { critical: 0, high: 1, medium: 2, low: 3 };
    return (p[a.priority] || 3) - (p[b.priority] || 3);
  });
}

/**
 * Generate a quest via AI based on trigger and world context
 */
export async function generateQuest(apiKey, trigger, state) {
  const { isNew } = shouldGenerateNew('quests', 'partial', trigger.priority === 'high' ? 1.5 : 1.0);
  if (!isNew && state.quests?.length > 3) return null; // Skip generation

  const questTypeRoll = shouldGenerateNew('questTypes');
  const suggestedType = questTypeRoll.isNew
    ? 'AI chooses an appropriate type'
    : QUEST_TYPES[Math.floor(Math.random() * QUEST_TYPES.length)];

  try {
    const result = await geminiJsonCall({
      apiKey,
      model: selectModel('standard'),
      systemPrompt: 'You are a quest designer for a spiritual realm RPG. Create quests that are meaningful, morally complex, and tied to the world and characters.',
      userPrompt: `Generate a quest based on this trigger: ${JSON.stringify(trigger)}.
Player: ${state.player?.name} (Lv${state.player?.level}, Karma: ${state.player?.karma}).
Location: ${state.locations?.[0]?.name || 'Unknown'}.
Active quests: ${state.quests?.filter(q => q.status === 'active').map(q => q.name).join(', ') || 'none'}.
Known NPCs: ${state.npcs?.filter(n => n.isAlive).map(n => n.name).join(', ') || 'none'}.
Suggested type: ${suggestedType}.

Return JSON:
{
  "id": "quest_[unique_id]",
  "name": "Quest title (evocative, 3-5 words)",
  "type": "one of the 18+ quest types",
  "description": "2-3 sentence quest description",
  "giver": "NPC name who gives the quest (use existing NPC if possible)",
  "objectives": ["objective 1", "objective 2", "objective 3"],
  "rewards": [{"type": "xp|item|currency|reputation|ability", "description": "reward description", "amount": 0}],
  "consequences": ["consequence of completing"],
  "failureConsequences": ["consequence of failure"],
  "difficulty": 1-10,
  "moralComplexity": 1-10,
  "alternateCompletions": ["alternate way to complete"],
  "storyImpact": 1-10,
  "timeLimit": null or number of turns
}`,
      temperature: 0.9,
      maxTokens: 1200,
    });

    return {
      ...result,
      id: result.id || `quest_${Date.now()}`,
      status: 'active',
      currentObjective: 0,
      relatedQuests: [],
      triggerType: trigger.type,
    };
  } catch (err) {
    console.warn('Quest generation failed:', err);
    return null;
  }
}

/**
 * Check if quest objectives are met
 */
export function checkQuestProgress(quest, event, state) {
  if (!quest || quest.status !== 'active') return quest;

  const currentObj = quest.objectives?.[quest.currentObjective];
  if (!currentObj) return quest;

  // Simple objective matching (AI-enhanced in production)
  const objLower = currentObj.toLowerCase();
  const eventDesc = (event.description || '').toLowerCase();

  let completed = false;

  if (objLower.includes('speak') && event.type === 'dialogue') completed = true;
  if (objLower.includes('defeat') && event.type === 'combat_victory') completed = true;
  if (objLower.includes('find') && event.type === 'item_found') completed = true;
  if (objLower.includes('explore') && event.type === 'location_discovered') completed = true;
  if (objLower.includes('learn') && event.type === 'lore_discovered') completed = true;
  if (objLower.includes('purif') && event.type === 'purification') completed = true;

  if (completed) {
    const nextObj = quest.currentObjective + 1;
    if (nextObj >= quest.objectives.length) {
      return { ...quest, status: 'completed', currentObjective: nextObj };
    }
    return { ...quest, currentObjective: nextObj };
  }

  // Time limit check
  if (quest.timeLimit && state.totalTurns > quest.timeLimit) {
    return { ...quest, status: 'failed' };
  }

  return quest;
}

/**
 * Apply quest rewards to player
 */
export function applyQuestRewards(player, quest) {
  const updated = { ...player };

  quest.rewards?.forEach(reward => {
    switch (reward.type) {
      case 'xp':
        updated.experience = (updated.experience || 0) + (reward.amount || 50);
        break;
      case 'currency':
        updated.currencies = {
          ...updated.currencies,
          soulFragments: (updated.currencies?.soulFragments || 0) + (reward.amount || 10),
        };
        break;
      case 'reputation':
        // Applied via faction system
        break;
    }
  });

  return updated;
}

export { QUEST_TYPES };
