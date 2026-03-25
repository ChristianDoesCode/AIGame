/* ═══════════════════════════════════════════════════════════ */
/* STORY ENGINE — Narrative Director + Beat Processing       */
/* ═══════════════════════════════════════════════════════════ */

import { geminiJsonCall, geminiCall, selectModel } from '../services/geminiService.js';

// ─── COMPRESSED STATE FOR API CALLS ───
function compressPlayerForPrompt(player) {
  if (!player) return 'No player data';
  return `${player.name} (Lv${player.level} ${player.soulClass || 'Unclassed'}, ${player.gender}/${player.pronouns}). HP:${player.health}/${player.maxHealth}, SE:${player.soulEnergy}/${player.maxSoulEnergy}, Corruption:${player.corruption}, Purity:${player.purity}, Karma:${player.karma}. Top stats: VIT${player.vitality} WIL${player.willpower} STR${player.strength} AGI${player.agility} SPI${player.spirit} CHA${player.charisma} WIS${player.wisdom} LCK${player.luck}. Equipped: ${player.weapon?.name || 'none'}. Abilities: ${player.abilities?.map(a => a.name).join(', ') || 'none'}. Traits: ${player.soulTraits?.join(', ') || 'none'}. Style: ${JSON.stringify(player.playStyle || {})}.`;
}

function compressWorldForPrompt(state) {
  const loc = state.locations?.find(l => l.id === state.currentBeat?.locationId) || state.locations?.[0];
  const activeQuests = state.quests?.filter(q => q.status === 'active')?.slice(0, 3);
  const recentBeats = state.beatHistory?.slice(-5)?.map(b => b.type + ': ' + (b.description || '').slice(0, 80));

  return `Location: ${loc?.name || 'Unknown'} (${loc?.type || '?'}, corruption:${loc?.corruption || 0}%). Dimension: ${state.dimensions?.[0]?.name || 'Luminal Expanse'}. Act ${state.currentAct}, Tension:${state.globalTension}, Turn:${state.totalTurns}. Active quests: ${activeQuests?.map(q => q.name).join(', ') || 'none'}. Recent: ${recentBeats?.join(' | ') || 'none'}. NPCs here: ${state.npcs?.filter(n => n.isAlive).map(n => n.name + '(' + n.role + ')').join(', ') || 'none'}.`;
}

// ─── PROCESS PLAYER CHOICE ───
export async function processChoice(state, choiceId) {
  const apiKey = state.apiKey;
  const choice = state.currentBeat?.choices?.find(c => c.id === choiceId);
  if (!choice) throw new Error('Choice not found');

  const storyWeight = state.currentBeat?.storyWeight || 5;
  const model = selectModel(
    storyWeight >= 7 ? 'pivotal_choice' : 'standard',
    storyWeight
  );

  const playerInfo = compressPlayerForPrompt(state.player);
  const worldInfo = compressWorldForPrompt(state);

  const result = await geminiJsonCall({
    apiKey,
    model,
    systemPrompt: `You are the Story Engine of "Spiritual Realm", a rich fantasy adventure RPG. You generate immersive, consequential narrative beats. Core themes: Redemption, Temptation, Corruption vs Purity, Identity, Sacrifice, The Nature of Evil. The villain is Lysara, the Queen of Lust (obsession/manipulation, NOT explicit). Maintain consistent tone: literary fantasy prose, 2nd person ("you"). Every choice must have consequences. NPCs are complex people with memories and opinions.`,
    userPrompt: `PLAYER: ${playerInfo}
WORLD: ${worldInfo}
PREVIOUS BEAT: ${(state.currentBeat?.description || '').slice(0, 300)}
CHOICE MADE: "${choice.text}" (type: ${choice.type}, risk: ${choice.riskLevel})

Generate the next narrative beat. Return JSON:
{
  "narrative": "2-4 paragraphs of vivid prose describing what happens. Reference player choices and consequences. End at a new decision point.",
  "choices": [
    {"id": "c1", "text": "Choice text (max 12 words)", "type": "dialogue|combat|exploration|stealth|perception|creative", "riskLevel": "safe|moderate|dangerous", "impactScale": "minor|moderate|major"}
  ],
  "emotionalTone": "the emotional register of this beat",
  "storyWeight": 1-10,
  "worldStateUpdates": {
    "playerUpdates": {},
    "npcUpdates": [],
    "questUpdates": [],
    "newContent": {}
  },
  "visualRequest": {"needed": true/false, "type": "scene_art", "descriptor": "prompt for image generation if needed"},
  "metadata": {"pacing": "building|climax|relief|transition", "nextBeatHint": "brief hint of where story could go"}
}

RULES:
- 2-8 choices, varied types. At least one safe, one risky.
- Consequences must follow logically from the choice.
- NPCs react based on their personality and opinion.
- Advance main quest every ~5 beats.
- Vary beat types: don't repeat the same type 3+ times in a row.
- Story weight 1-10: 1=flavor, 5=standard, 7+=major moment.`,
    temperature: 0.85,
    maxTokens: 2500,
  });

  return {
    beat: {
      id: `beat_${Date.now()}`,
      type: choice.type,
      description: result.narrative,
      choices: result.choices || [],
      emotionalTone: result.emotionalTone || 'neutral',
      storyWeight: result.storyWeight || 5,
      location: state.currentBeat?.location || state.locations?.[0]?.name,
      choiceMade: choice,
    },
    worldUpdates: result.worldStateUpdates || {},
    visualRequest: result.visualRequest || null,
    metadata: result.metadata || {},
  };
}

// ─── GENERATE SCENE ART ───
export function buildScenePrompt(state, descriptor) {
  const dim = state.dimensions?.[0];
  const loc = state.locations?.[0];
  const corruption = loc?.corruption || 0;

  let corruptionStyle;
  if (corruption <= 20) corruptionStyle = 'Radiant, pristine, divine light, vibrant';
  else if (corruption <= 40) corruptionStyle = 'Slightly dimmed, occasional dark wisps, mostly pure';
  else if (corruption <= 60) corruptionStyle = 'Tainted, dark veins, muted with purple/red undertones';
  else if (corruption <= 80) corruptionStyle = 'Heavily corrupted, decayed grandeur, ominous red/purple';
  else corruptionStyle = 'Fully corrupted, nightmarish, blood-red, perverted beauty';

  return `Digital painting, concept art, ${dim?.theme || 'ethereal spiritual realm'}. Set in ${loc?.name || 'the spiritual realm'}, ${loc?.description || ''}. ${descriptor || ''}. ${corruptionStyle}. Dramatic lighting, highly detailed, professional quality. No text, no watermarks, no signatures, no UI, no borders. 16:9 aspect ratio.`;
}

// ─── NARRATIVE DIRECTOR CHECKS ───
export function checkPacing(beatHistory) {
  const last10 = (beatHistory || []).slice(-10);
  const types = last10.map(b => b.type);
  const tensions = last10.map(b => b.storyWeight || 5);

  // Check for type repetition
  const typeCounts = {};
  types.forEach(t => { typeCounts[t] = (typeCounts[t] || 0) + 1; });
  const dominantType = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0];

  // Check tension curve
  const avgTension = tensions.reduce((a, b) => a + b, 0) / (tensions.length || 1);
  const recentTension = tensions.slice(-3).reduce((a, b) => a + b, 0) / 3;

  return {
    needsVariety: dominantType && dominantType[1] >= 4,
    overrepresented: dominantType?.[0],
    avgTension,
    recentTension,
    needsBreather: recentTension > 7,
    needsExcitement: recentTension < 3 && last10.length >= 5,
  };
}
