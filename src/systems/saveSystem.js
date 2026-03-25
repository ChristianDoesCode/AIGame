/* ═══════════════════════════════════════════════════════════ */
/* SAVE/LOAD SYSTEM — JSON export/import persist             */
/* ═══════════════════════════════════════════════════════════ */

const SAVE_VERSION = 1;
const AUTOSAVE_KEY = 'sr_autosave';
const MAX_MANUAL_SAVES = 5;

/**
 * Serialize game state for saving (strips non-serializable data)
 */
export function serializeState(state) {
  // Build a clean copy without functions, API key, or loading state
  const saveData = {
    version: SAVE_VERSION,
    timestamp: new Date().toISOString(),

    // Player
    player: state.player ? {
      ...state.player,
      portraitImageData: null, // Don't save large base64 in JSON (regenerated on load)
    } : null,

    // World
    dimensions: state.dimensions,
    regions: state.regions,
    locations: state.locations,
    npcs: (state.npcs || []).map(npc => ({
      ...npc,
      portraitData: null, // Strip image data
    })),
    items: state.items,
    quests: state.quests,
    factions: state.factions,
    lore: state.lore,
    events: state.events?.slice(-100), // Keep last 100 events
    corruptionMap: state.corruptionMap,
    relationships: state.relationships,
    storyFlags: state.storyFlags,
    choiceHistory: state.choiceHistory?.slice(-200), // Keep last 200 choices
    craftingRecipes: state.craftingRecipes,

    // Story engine
    currentAct: state.currentAct,
    globalTension: state.globalTension,
    sessionCount: state.sessionCount,
    totalTurns: state.totalTurns,
    currentBeat: state.currentBeat,
    beatHistory: state.beatHistory?.slice(-50), // Keep last 50 beats

    // Metadata
    playTime: state.playTime || 0,
    saveSlot: state.saveSlot || 'manual',
  };

  return saveData;
}

/**
 * Deserialize saved data back into game state format
 */
export function deserializeState(saveData) {
  if (!saveData || saveData.version !== SAVE_VERSION) {
    throw new Error(`Incompatible save version: ${saveData?.version}. Expected: ${SAVE_VERSION}`);
  }

  return {
    screen: 'game',
    player: saveData.player,
    dimensions: saveData.dimensions || [],
    regions: saveData.regions || [],
    locations: saveData.locations || [],
    npcs: saveData.npcs || [],
    items: saveData.items || [],
    quests: saveData.quests || [],
    factions: saveData.factions || [],
    lore: saveData.lore || [],
    events: saveData.events || [],
    corruptionMap: saveData.corruptionMap || {},
    relationships: saveData.relationships || {},
    storyFlags: saveData.storyFlags || {},
    choiceHistory: saveData.choiceHistory || [],
    craftingRecipes: saveData.craftingRecipes || [],
    currentAct: saveData.currentAct || 1,
    globalTension: saveData.globalTension || 10,
    sessionCount: (saveData.sessionCount || 1) + 1,
    totalTurns: saveData.totalTurns || 0,
    currentBeat: saveData.currentBeat,
    beatHistory: saveData.beatHistory || [],
    narrativeBeats: [],
    generationLog: [],
    visualRegistry: {},
    npcGossipNetwork: { activeGossip: [], npcProfiles: {} },
    playerReputationLedger: [],
    isLoading: false,
    loadingMessage: '',
    error: null,
    sidebarOpen: false,
    journalOpen: false,
    mapOpen: false,
    combatActive: false,
    dialogueActive: false,
    dialogueNpc: null,
    playTime: saveData.playTime || 0,
  };
}

// ─── AUTOSAVE ───
export function autosave(state) {
  try {
    const data = serializeState(state);
    data.saveSlot = 'autosave';
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.warn('Autosave failed:', e);
    return false;
  }
}

export function loadAutosave() {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    return deserializeState(JSON.parse(raw));
  } catch (e) {
    console.warn('Autosave load failed:', e);
    return null;
  }
}

export function hasAutosave() {
  try { return !!localStorage.getItem(AUTOSAVE_KEY); } catch { return false; }
}

// ─── MANUAL SAVE SLOTS ───
export function manualSave(state, slotName = null) {
  try {
    const data = serializeState(state);
    const slot = slotName || `save_${Date.now()}`;
    data.saveSlot = slot;

    // Get existing saves
    const saves = getManualSaves();

    // Evict oldest if at max
    if (saves.length >= MAX_MANUAL_SAVES) {
      const oldest = saves[saves.length - 1];
      localStorage.removeItem(`sr_save_${oldest.slot}`);
    }

    localStorage.setItem(`sr_save_${slot}`, JSON.stringify(data));

    // Update save index
    const index = saves.filter(s => s.slot !== slot);
    index.unshift({ slot, timestamp: data.timestamp, playerName: data.player?.name, level: data.player?.level, turns: data.totalTurns });
    localStorage.setItem('sr_save_index', JSON.stringify(index.slice(0, MAX_MANUAL_SAVES)));

    return { success: true, slot };
  } catch (e) {
    console.warn('Manual save failed:', e);
    return { success: false, error: e.message };
  }
}

export function loadManualSave(slot) {
  try {
    const raw = localStorage.getItem(`sr_save_${slot}`);
    if (!raw) return null;
    return deserializeState(JSON.parse(raw));
  } catch (e) {
    console.warn('Manual save load failed:', e);
    return null;
  }
}

export function getManualSaves() {
  try {
    const raw = localStorage.getItem('sr_save_index');
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function deleteManualSave(slot) {
  try {
    localStorage.removeItem(`sr_save_${slot}`);
    const saves = getManualSaves().filter(s => s.slot !== slot);
    localStorage.setItem('sr_save_index', JSON.stringify(saves));
    return true;
  } catch { return false; }
}

// ─── JSON EXPORT / IMPORT ───
export function exportSaveAsJSON(state) {
  const data = serializeState(state);
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `spiritual_realm_save_${data.player?.name || 'unknown'}_${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function importSaveFromJSON(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        const state = deserializeState(data);
        resolve(state);
      } catch (err) {
        reject(new Error('Invalid save file: ' + err.message));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

export { SAVE_VERSION, MAX_MANUAL_SAVES };
