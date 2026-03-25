/* ═══════════════════════════════════════════════════════════ */
/* NPC BEHAVIORAL INTELLIGENCE SYSTEM (BIS) — Part 5         */
/* ═══════════════════════════════════════════════════════════ */

import { geminiJsonCall, selectModel } from '../services/geminiService.js';

// ─── BEHAVIORAL MODES ───
const BEHAVIORAL_MODES = {
  Welcoming:    { conditions: (o) => o.overall > 30 && o.trust > 20 && o.fear < 30 },
  Cautious:     { conditions: (o) => o.overall > -10 && o.overall < 30 && o.trust < 30 },
  Hostile:      { conditions: (o) => o.overall < -30 && o.fear < 40 },
  Fearful:      { conditions: (o) => o.fear > 60 && o.overall < 0 },
  Sycophantic:  { conditions: (o) => o.fear > 60 && o.overall > 0 },
  Devoted:      { conditions: (o) => o.overall > 70 && o.affection > 60 },
  Manipulative: { conditions: (o) => o.overall > -50 && o.overall < -10 },
  Avoidant:     { conditions: (o) => o.trust < -40 && o.fear > 30 },
  Defiant:      { conditions: (o) => o.respect < -30 && o.fear < 30 },
  Mentoring:    { conditions: (o) => o.respect > 60 && o.overall > 50 },
  Competitive:  { conditions: (o) => o.respect > 30 && (o.jealousy || 0) > 40 },
  Protective:   { conditions: (o) => o.affection > 50 && o.fear < 20 },
  Desperate:    { conditions: (o) => o.overall > 0, requiresCrisis: true },
  Vengeful:     { conditions: (o) => o.overall < -50 && o.fear < 40, requiresBetrayal: true },
};

/**
 * Determine NPC behavioral mode from opinion scores
 */
export function determineBehavioralMode(npc) {
  const o = npc.bis?.opinion || {};
  const opinion = {
    overall: o.overall || 0, trust: o.trust || 0, respect: o.respect || 0,
    fear: o.fear || 0, affection: o.affection || 0, jealousy: o.jealousy || 0,
  };

  // Check in priority order (most specific first)
  if (npc.hasBeenBetrayed && BEHAVIORAL_MODES.Vengeful.conditions(opinion)) return 'Vengeful';
  if (BEHAVIORAL_MODES.Devoted.conditions(opinion)) return 'Devoted';
  if (BEHAVIORAL_MODES.Hostile.conditions(opinion)) return 'Hostile';
  if (BEHAVIORAL_MODES.Fearful.conditions(opinion)) return 'Fearful';
  if (BEHAVIORAL_MODES.Sycophantic.conditions(opinion)) return 'Sycophantic';
  if (BEHAVIORAL_MODES.Mentoring.conditions(opinion)) return 'Mentoring';
  if (BEHAVIORAL_MODES.Protective.conditions(opinion)) return 'Protective';
  if (BEHAVIORAL_MODES.Competitive.conditions(opinion)) return 'Competitive';
  if (BEHAVIORAL_MODES.Defiant.conditions(opinion)) return 'Defiant';
  if (BEHAVIORAL_MODES.Avoidant.conditions(opinion)) return 'Avoidant';
  if (BEHAVIORAL_MODES.Welcoming.conditions(opinion)) return 'Welcoming';
  if (BEHAVIORAL_MODES.Cautious.conditions(opinion)) return 'Cautious';
  return 'Cautious';
}

/**
 * Calculate opinion shifts based on an event
 */
export function calculateOpinionShift(npc, event) {
  const personality = npc.personality || {};
  const temperament = personality.temperament || 'balanced';
  const moralFramework = personality.moralFramework || 'neutral';

  // Base shifts by event type
  const baseShifts = {
    helped:          { overall: +10, trust: +8,  respect: +5, gratitude: +12 },
    harmed:          { overall: -15, trust: -12, respect: -5, fear: +8 },
    gift:            { overall: +5,  trust: +3,  affection: +5, gratitude: +8 },
    promise_kept:    { overall: +8,  trust: +15, respect: +5 },
    promise_broken:  { overall: -12, trust: -20, respect: -8 },
    witnessed_kindness:   { overall: +5, trust: +3, respect: +3 },
    witnessed_cruelty:    { overall: -8, trust: -5, respect: -3, fear: +5 },
    witnessed_corruption: { overall: -3, trust: -5, fear: +3 },
    witnessed_heroism:    { overall: +8, trust: +5, respect: +10 },
    betrayal:        { overall: -30, trust: -40, respect: -15, affection: -20 },
    saved_life:      { overall: +20, trust: +15, affection: +15, gratitude: +20 },
    insult:          { overall: -5,  respect: -8 },
    compliment:      { overall: +3,  affection: +3 },
    trade_fair:      { overall: +2,  trust: +3 },
    trade_unfair:    { overall: -5,  trust: -8 },
    quest_completed: { overall: +10, trust: +8,  respect: +8 },
    quest_failed:    { overall: -5,  trust: -3,  respect: -3 },
    gossip_positive: { overall: +3,  trust: +2 },
    gossip_negative: { overall: -5,  trust: -3 },
  };

  const shifts = { ...(baseShifts[event.type] || {}) };

  // Temperament modifiers (reaction intensity)
  const tempMults = {
    volatile: 1.5, passionate: 1.3, balanced: 1.0,
    stoic: 0.7, cold: 0.5,
  };
  const mult = tempMults[temperament] || 1.0;
  Object.keys(shifts).forEach(k => { shifts[k] = Math.round(shifts[k] * mult); });

  // Moral framework modifiers (judgment sensitivity)
  if (moralFramework === 'strict' && (event.type.includes('cruel') || event.type.includes('betray'))) {
    shifts.overall = (shifts.overall || 0) - 5;
    shifts.respect = (shifts.respect || 0) - 5;
  }
  if (moralFramework === 'flexible' && event.type.includes('cruel')) {
    shifts.overall = (shifts.overall || 0) + 3; // Less bothered
  }

  return shifts;
}

/**
 * Apply opinion shifts to NPC, clamping values
 */
export function applyOpinionShifts(npc, shifts) {
  const opinion = { ...(npc.bis?.opinion || {}) };

  Object.entries(shifts).forEach(([key, value]) => {
    const current = opinion[key] || 0;
    const clampRange = key === 'fear' || key === 'curiosity' || key === 'jealousy' || key === 'pity'
      ? [0, 100] : [-100, 100];
    opinion[key] = Math.max(clampRange[0], Math.min(clampRange[1], current + value));
  });

  // Recalculate behavioral mode
  const updatedNpc = {
    ...npc,
    bis: {
      ...npc.bis,
      opinion,
      adaptation: {
        ...npc.bis?.adaptation,
        behaviorTowardPlayer: determineBehavioralMode({ ...npc, bis: { ...npc.bis, opinion } }),
      },
    },
  };

  // Recalculate willingness scores
  updatedNpc.bis.adaptation.willingness = calculateWillingness(opinion);
  updatedNpc.bis.adaptation.priceModifier = calculatePriceModifier(opinion);

  return updatedNpc;
}

function calculateWillingness(opinion) {
  const base = (opinion.overall || 0) / 2 + 50;
  return {
    toHelp: Math.round(Math.max(0, Math.min(100, base + (opinion.trust || 0) / 3))),
    toTrade: Math.round(Math.max(0, Math.min(100, base + 20))),
    toShareInfo: Math.round(Math.max(0, Math.min(100, base + (opinion.trust || 0) / 2))),
    toFight: Math.round(Math.max(0, Math.min(100, (opinion.fear || 0) > 60 ? 20 : base - 20))),
    toBetray: Math.round(Math.max(0, Math.min(100, 50 - base + (opinion.fear || 0) / 3))),
    toSacrifice: Math.round(Math.max(0, Math.min(100, (opinion.affection || 0) / 2 + (opinion.overall || 0) / 4))),
    toForgive: Math.round(Math.max(0, Math.min(100, base + (opinion.affection || 0) / 3))),
    toConfront: Math.round(Math.max(0, Math.min(100, 50 + (opinion.respect || 0) / 4 - (opinion.fear || 0) / 3))),
  };
}

function calculatePriceModifier(opinion) {
  const base = 1.0;
  const trustMod = (opinion.trust || 0) / 200;  // -0.5 to +0.5
  const overallMod = (opinion.overall || 0) / 400; // -0.25 to +0.25
  return Math.max(0.5, Math.min(2.0, base - trustMod - overallMod));
}

/**
 * Full BIS update — process event and update NPC state
 */
export async function updateBIS({ apiKey, npc, event, worldContext }) {
  // 1. Calculate mechanical opinion shifts
  const shifts = calculateOpinionShift(npc, event);
  const updatedNpc = applyOpinionShifts(npc, shifts);

  // 2. AI-enhanced update for significant events
  if (event.significance === 'major') {
    try {
      const aiUpdate = await geminiJsonCall({
        apiKey,
        model: selectModel('standard'),
        systemPrompt: `You are updating the psychological state of an NPC in a spiritual realm RPG. Be nuanced and realistic.`,
        userPrompt: `NPC: ${npc.name} (${npc.role}). Personality: ${JSON.stringify(npc.personality)}.
Current opinion: ${JSON.stringify(updatedNpc.bis.opinion)}.
Event: ${event.description}. Type: ${event.type}.
World context: ${worldContext || ''}

How does this NPC psychologically respond? Return JSON:
{
  "moodShift": "new mood state",
  "beliefChanges": ["any new beliefs about the player or world"],
  "internalThought": "NPC's private reaction (1 sentence)",
  "topicUnlocks": ["new conversation topics available"],
  "topicLocks": ["topics NPC now refuses to discuss"],
  "gossipGenerated": {"willGossip": true/false, "gossipContent": "what they'd say", "sentiment": "positive/negative/neutral"}
}`,
        temperature: 0.8,
        maxTokens: 600,
      });

      // Apply AI-enhanced updates
      if (aiUpdate.moodShift) {
        updatedNpc.bis.emotions = { ...updatedNpc.bis.emotions, currentMood: aiUpdate.moodShift };
      }
      if (aiUpdate.beliefChanges?.length) {
        updatedNpc.bis.beliefs = {
          ...updatedNpc.bis.beliefs,
          aboutPlayer: [...(updatedNpc.bis.beliefs?.aboutPlayer || []), ...aiUpdate.beliefChanges],
        };
      }
      if (aiUpdate.topicUnlocks?.length) {
        updatedNpc.bis.adaptation.dialogueTopicUnlocks = [
          ...(updatedNpc.bis.adaptation.dialogueTopicUnlocks || []),
          ...aiUpdate.topicUnlocks,
        ];
      }
      if (aiUpdate.gossipGenerated?.willGossip) {
        updatedNpc._pendingGossip = aiUpdate.gossipGenerated;
      }
    } catch (err) {
      console.warn('AI BIS update failed, using mechanical shifts only:', err);
    }
  }

  // 3. Record event in memory
  updatedNpc.bis.memory = {
    ...updatedNpc.bis.memory,
    directInteractions: [
      ...(updatedNpc.bis.memory?.directInteractions || []).slice(-20),
      { event: event.type, turn: event.turn, description: event.description?.slice(0, 100) },
    ],
    lastInteractionTurn: event.turn,
    interactionCount: (updatedNpc.bis.memory?.interactionCount || 0) + 1,
  };

  return { npc: updatedNpc, shifts, mode: updatedNpc.bis.adaptation.behaviorTowardPlayer };
}

// ─── GOSSIP NETWORK ───
export function propagateGossip(npcs, sourceNpcId, gossipContent, currentTurn) {
  const source = npcs.find(n => n.id === sourceNpcId);
  if (!source) return [];

  const updates = [];
  const sameLocationNpcs = npcs.filter(n =>
    n.id !== sourceNpcId && n.isAlive && n.location === source.location
  );

  sameLocationNpcs.forEach(npc => {
    const gossipTendency = npc.bis?.adaptation?.gossipTendency || 50;
    const receiveChance = gossipTendency / 100;

    if (Math.random() < receiveChance) {
      // NPC receives gossip — accuracy degrades
      const accuracy = Math.max(20, (gossipContent.accuracy || 100) - (100 - (npc.bis?.adaptation?.gossipAccuracy || 70)));
      const receivedGossip = {
        ...gossipContent,
        accuracy,
        receivedTurn: currentTurn,
        fromNpc: sourceNpcId,
      };

      updates.push({
        npcId: npc.id,
        gossipReceived: receivedGossip,
        opinionShift: gossipContent.sentiment === 'positive'
          ? { overall: +3, trust: +2 }
          : gossipContent.sentiment === 'negative'
          ? { overall: -5, trust: -3 }
          : {},
      });
    }
  });

  return updates;
}

/**
 * Initialize a full BIS profile for a new NPC
 */
export function initializeBIS(npc, initialDisposition = 'neutral') {
  const dispositions = {
    friendly: { overall: 30, trust: 20, respect: 15, curiosity: 50 },
    neutral: { overall: 0, trust: 0, respect: 0, curiosity: 40 },
    suspicious: { overall: -10, trust: -20, respect: 0, fear: 10, curiosity: 60 },
    hostile: { overall: -40, trust: -30, respect: -10, fear: 10 },
  };

  return {
    ...npc,
    bis: {
      memory: {
        directInteractions: [],
        witnessedEvents: [],
        heardGossip: [],
        worldKnowledge: [],
        lastInteractionTurn: 0,
        interactionCount: 0,
        emotionalMemories: [],
        brokenPromises: [],
        keptPromises: [],
        giftsReceived: [],
        favorsOwed: [],
        favorsGiven: [],
      },
      opinion: {
        overall: 0, trust: 0, respect: 0, fear: 0, affection: 0,
        gratitude: 0, curiosity: 40, jealousy: 0, pity: 0,
        moralJudgment: 0, professionalRespect: 0,
        ...(dispositions[initialDisposition] || dispositions.neutral),
      },
      beliefs: {
        aboutPlayer: [],
        aboutWorld: [],
        aboutCorruption: 'uncertain',
        aboutMission: 'unknown',
        recentlyChangedBeliefs: [],
      },
      emotions: {
        currentMood: 'neutral',
        moodStability: 60 + Math.floor(Math.random() * 30),
        emotionalTriggers: { anger: [], joy: [], sadness: [], fear: [], trust: [], disgust: [] },
        moodHistory: [],
        currentStressLevel: 20,
      },
      adaptation: {
        behaviorTowardPlayer: determineBehavioralMode({ bis: { opinion: dispositions[initialDisposition] || dispositions.neutral } }),
        dialogueToneShift: 'none',
        willingness: calculateWillingness(dispositions[initialDisposition] || dispositions.neutral),
        priceModifier: 1.0,
        questRewardModifier: 1.0,
        infoQuality: 'standard',
        independentActions: [],
        dialogueTopicUnlocks: [],
        dialogueTopicLocks: [],
      },
      relationships: {
        toPlayer: 'unacquainted',
        toOtherNPCs: {},
      },
    },
  };
}

export { BEHAVIORAL_MODES };
