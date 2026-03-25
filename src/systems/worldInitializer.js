/* ═══════════════════════════════════════════════════════════ */
/* WORLD INITIALIZER — Generates initial game world          */
/* ═══════════════════════════════════════════════════════════ */

import { geminiJsonCall, selectModel } from '../services/geminiService.js';

export async function initializeWorld(state) {
  const player = state.player;
  const apiKey = state.apiKey;

  try {
    const result = await geminiJsonCall({
      apiKey,
      model: selectModel('standard'),
      systemPrompt: `You are the world builder for "Spiritual Realm", a fantasy adventure game set in The Luminal Expanse — a spiritual realm of breathtaking beauty that has been corrupted by Lysara, the Queen of Lust. Generate the initial game world state. Be vivid, creative, and diverse.`,
      userPrompt: `Generate the initial world for a new game. The player is: ${player.name}, a ${player.gender} (${player.pronouns}), ${player.characterVisualDescriptor?.summary || 'a newly arrived soul'}.

Return JSON:
{
  "currentLocation": {
    "id": "loc_sanctuary_gates",
    "name": "The Sanctuary Gates",
    "type": "Sanctuary",
    "description": "A vivid 2-3 sentence description of the starting area",
    "atmosphere": "peaceful but with underlying tension",
    "corruption": 5,
    "visualPrompt": "Description for image generation"
  },
  "startingNpcs": [
    {
      "id": "npc_auriel",
      "name": "Auriel",
      "role": "Seraph Keeper / Guide",
      "species": "Seraph",
      "personality": {"coreTraits": ["compassionate", "ancient", "patient", "perceptive", "resolute"], "quirk": "speaks in metaphors about light", "speechPattern": "formal, melodic, gentle", "humor": "warm, subtle"},
      "visualDescription": "A tall, radiant figure in flowing white robes with golden accents. Six translucent wings fold behind them. Eyes glow with soft amber light. Features are ageless and serene.",
      "greeting": "A warm, immersive greeting for the player by name",
      "motivation": "Guide newly arrived souls",
      "secret": "Auriel has doubts about the Council's methods"
    }
  ],
  "openingNarrative": "3-4 paragraphs of vivid, immersive prose describing the player's first moments in the Luminal Expanse. Reference the player by name. Describe what they see, hear, and feel. End with Auriel approaching.",
  "initialChoices": [
    {"id": "c1", "text": "A safe/exploratory choice (max 12 words)", "type": "dialogue", "riskLevel": "safe"},
    {"id": "c2", "text": "A curious/investigative choice", "type": "exploration", "riskLevel": "safe"},
    {"id": "c3", "text": "A bold/confrontational choice", "type": "combat", "riskLevel": "moderate"},
    {"id": "c4", "text": "A perceptive/spiritual choice", "type": "perception", "riskLevel": "safe"}
  ],
  "startingQuest": {
    "id": "quest_awakening",
    "name": "The Awakening",
    "description": "Understand your purpose in the Luminal Expanse",
    "objectives": ["Speak with Auriel", "Learn about the corruption"],
    "type": "Main Story"
  },
  "dimension": {
    "id": "dim_luminal",
    "name": "The Luminal Expanse",
    "theme": "Light, spirit, and divine architecture corrupted by seductive darkness",
    "visualPalette": ["#d4a843", "#7b68ee", "#4fc3f7", "#0a0a1a", "#e8e6e3"]
  }
}`,
      temperature: 0.85,
      maxTokens: 3000,
    });

    // Transform the AI response into world state format
    const world = {};

    if (result.currentLocation) {
      world.locations = [result.currentLocation];
    }

    if (result.startingNpcs) {
      world.npcs = result.startingNpcs.map(npc => ({
        ...npc,
        isAlive: true,
        spriteTier: npc.id === 'npc_auriel' ? 'FULL' : 'STANDARD',
        bis: {
          memory: { directInteractions: [], witnessedEvents: [], heardGossip: [], interactionCount: 0 },
          opinion: { overall: 40, trust: 30, respect: 20, fear: 0, affection: 10, curiosity: 60 },
          emotions: { currentMood: 'serene', moodStability: 90 },
          adaptation: {
            behaviorTowardPlayer: 'Welcoming',
            willingness: { toHelp: 90, toTrade: 70, toShareInfo: 80, toFight: 20 },
          },
        },
      }));
    }

    if (result.dimension) {
      world.dimensions = [result.dimension];
    }

    if (result.startingQuest) {
      world.quests = [{ ...result.startingQuest, status: 'active' }];
    }

    if (result.openingNarrative) {
      world.currentBeat = {
        id: 'beat_opening',
        type: 'story',
        description: result.openingNarrative,
        choices: result.initialChoices || [],
        emotionalTone: 'awe and wonder',
        storyWeight: 8,
        location: result.currentLocation?.name || 'The Sanctuary Gates',
      };
    }

    return world;
  } catch (err) {
    console.error('World initialization failed, using defaults:', err);
    return getDefaultWorld(player);
  }
}

function getDefaultWorld(player) {
  return {
    locations: [{
      id: 'loc_sanctuary_gates',
      name: 'The Sanctuary Gates',
      type: 'Sanctuary',
      description: 'Towering crystal spires frame an archway of living light. The air hums with ancient energy, and paths of luminescent stone stretch in every direction.',
      atmosphere: 'peaceful, awe-inspiring',
      corruption: 5,
    }],
    npcs: [{
      id: 'npc_auriel',
      name: 'Auriel',
      role: 'Seraph Keeper',
      species: 'Seraph',
      personality: { coreTraits: ['compassionate', 'ancient', 'patient'], speechPattern: 'formal, melodic' },
      visualDescription: 'A tall, radiant figure with six translucent wings and amber eyes.',
      isAlive: true,
      spriteTier: 'FULL',
      bis: {
        memory: { directInteractions: [], witnessedEvents: [], interactionCount: 0 },
        opinion: { overall: 40, trust: 30, respect: 20, fear: 0 },
        emotions: { currentMood: 'serene', moodStability: 90 },
        adaptation: { behaviorTowardPlayer: 'Welcoming', willingness: { toHelp: 90, toShareInfo: 80 } },
      },
    }],
    dimensions: [{
      id: 'dim_luminal',
      name: 'The Luminal Expanse',
      theme: 'Light and spirit corrupted by seductive darkness',
    }],
    quests: [{
      id: 'quest_awakening',
      name: 'The Awakening',
      description: 'Understand your purpose in the Luminal Expanse',
      objectives: ['Speak with Auriel', 'Learn about the corruption'],
      type: 'Main Story',
      status: 'active',
    }],
    currentBeat: {
      id: 'beat_opening',
      type: 'story',
      description: `The light fades, and the world resolves around you. ${player?.name || 'Soul'}, you stand at the Sanctuary Gates — towering arches of living crystal that pulse with a rhythm like breathing. The sky above is painted in impossible gradients of gold and violet, and the air itself carries whispers of ancient languages.\n\nBefore you stands a figure of radiant beauty. Six translucent wings fold behind a form cloaked in white and gold. Their eyes — amber, deep, knowing — meet yours with something that might be compassion. Or perhaps sorrow.\n\n"Welcome, ${player?.name || 'child of mortality'}," the figure says, and their voice resonates like a gentle bell. "I am Auriel, Keeper of the Sanctuary. You have crossed the veil, and there is much you must understand about this place — and about the darkness that threatens to consume it."`,
      choices: [
        { id: 'c1', text: '"Where am I? What is this place?"', type: 'dialogue', riskLevel: 'safe' },
        { id: 'c2', text: 'Look around, taking in every detail of your surroundings', type: 'exploration', riskLevel: 'safe' },
        { id: 'c3', text: '"What darkness? I\'m ready to face it."', type: 'combat', riskLevel: 'moderate' },
        { id: 'c4', text: 'Reach out with your spirit, sensing the realm\'s energy', type: 'perception', riskLevel: 'safe' },
      ],
      emotionalTone: 'awe and wonder',
      storyWeight: 8,
      location: 'The Sanctuary Gates',
    },
  };
}
