/* ═══════════════════════════════════════════════════════════ */
/* GAME CONTEXT — Central State Management                   */
/* ═══════════════════════════════════════════════════════════ */

import { createContext, useContext, useReducer, useCallback } from 'react';

const GameContext = createContext(null);

// ─── INITIAL STATE ───
function createInitialState() {
  return {
    // App flow
    screen: 'splash', // splash | apikey | creator | cinematic | game
    apiKey: null,

    // Player
    player: null,

    // World
    dimensions: [],
    regions: [],
    locations: [],
    npcs: [],
    items: [],
    quests: [],
    factions: [],
    lore: [],
    events: [],
    corruptionMap: {},
    relationships: {},
    storyFlags: {},
    choiceHistory: [],
    generationLog: [],
    visualRegistry: {},
    npcGossipNetwork: { activeGossip: [], npcProfiles: {} },
    playerReputationLedger: [],

    // Story engine
    currentAct: 1,
    globalTension: 10,
    sessionCount: 1,
    totalTurns: 0,
    narrativeBeats: [],
    currentBeat: null,
    beatHistory: [],

    // UI state
    isLoading: false,
    loadingMessage: '',
    error: null,
    sidebarOpen: false,
    journalOpen: false,
    mapOpen: false,
    combatActive: false,
    dialogueActive: false,
    dialogueNpc: null,
  };
}

// ─── REDUCER ───
function gameReducer(state, action) {
  switch (action.type) {
    case 'SET_SCREEN':
      return { ...state, screen: action.payload };

    case 'SET_API_KEY':
      return { ...state, apiKey: action.payload };

    case 'SET_PLAYER':
      return { ...state, player: action.payload };

    case 'UPDATE_PLAYER':
      return { ...state, player: { ...state.player, ...action.payload } };

    case 'SET_LOADING':
      return { ...state, isLoading: action.payload.loading, loadingMessage: action.payload.message || '' };

    case 'SET_ERROR':
      return { ...state, error: action.payload };

    case 'CLEAR_ERROR':
      return { ...state, error: null };

    case 'ADD_NPC':
      return { ...state, npcs: [...state.npcs, action.payload] };

    case 'UPDATE_NPC': {
      const npcs = state.npcs.map(n => n.id === action.payload.id ? { ...n, ...action.payload } : n);
      return { ...state, npcs };
    }

    case 'ADD_LOCATION':
      return { ...state, locations: [...state.locations, action.payload] };

    case 'ADD_QUEST':
      return { ...state, quests: [...state.quests, action.payload] };

    case 'UPDATE_QUEST': {
      const quests = state.quests.map(q => q.id === action.payload.id ? { ...q, ...action.payload } : q);
      return { ...state, quests };
    }

    case 'ADD_ITEM':
      return { ...state, items: [...state.items, action.payload] };

    case 'ADD_LORE':
      return { ...state, lore: [...state.lore, action.payload] };

    case 'ADD_DIMENSION':
      return { ...state, dimensions: [...state.dimensions, action.payload] };

    case 'ADD_REGION':
      return { ...state, regions: [...state.regions, action.payload] };

    case 'ADD_FACTION':
      return { ...state, factions: [...state.factions, action.payload] };

    case 'SET_FACTIONS':
      return { ...state, factions: action.payload };

    case 'UPDATE_FACTION': {
      const factions = state.factions.map(f => f.id === action.payload.id ? { ...f, ...action.payload } : f);
      return { ...state, factions };
    }

    case 'SET_NARRATIVE_BEAT':
      return {
        ...state,
        currentBeat: action.payload,
        beatHistory: [...state.beatHistory, action.payload],
        totalTurns: state.totalTurns + 1,
      };

    case 'SET_COMBAT':
      return { ...state, combatActive: action.payload.active, combatEnemies: action.payload.enemies || null };

    case 'END_COMBAT':
      return { ...state, combatActive: false, combatEnemies: null };

    case 'SET_DIALOGUE':
      return { ...state, dialogueActive: !!action.payload, dialogueNpc: action.payload || null };

    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen };

    case 'TOGGLE_JOURNAL':
      return { ...state, journalOpen: !state.journalOpen };

    case 'TOGGLE_MAP':
      return { ...state, mapOpen: !state.mapOpen };

    case 'ADD_CHOICE':
      return { ...state, choiceHistory: [...state.choiceHistory, action.payload] };

    case 'UPDATE_CORRUPTION':
      return { ...state, corruptionMap: { ...state.corruptionMap, ...action.payload } };

    case 'SET_STORY_FLAG':
      return { ...state, storyFlags: { ...state.storyFlags, [action.payload.flag]: action.payload.value } };

    case 'UPDATE_TENSION':
      return { ...state, globalTension: Math.max(0, Math.min(100, action.payload)) };

    case 'CACHE_VISUAL':
      return { ...state, visualRegistry: { ...state.visualRegistry, [action.payload.id]: action.payload.data } };

    case 'APPLY_WORLD_UPDATE':
      return { ...state, ...action.payload };

    case 'ADD_EVENT':
      return { ...state, events: [...state.events, action.payload] };

    case 'ADD_CRAFTING_RECIPE':
      return { ...state, craftingRecipes: [...(state.craftingRecipes || []), action.payload] };

    case 'ADD_INVENTORY_ITEM': {
      const inv = [...(state.player?.inventory || []), action.payload];
      return { ...state, player: { ...state.player, inventory: inv } };
    }

    case 'REMOVE_INVENTORY_ITEM': {
      const inv2 = (state.player?.inventory || []).filter(i => i.id !== action.payload);
      return { ...state, player: { ...state.player, inventory: inv2 } };
    }

    case 'LEVEL_UP': {
      const p = state.player;
      const newLevel = (p?.level || 1) + 1;
      return {
        ...state,
        player: {
          ...p,
          level: newLevel,
          experience: (p?.experience || 0) - ((p?.level || 1) * 100),
          maxHealth: (p?.maxHealth || 100) + 10,
          health: (p?.maxHealth || 100) + 10,
          maxSoulEnergy: (p?.maxSoulEnergy || 50) + 5,
          soulEnergy: (p?.maxSoulEnergy || 50) + 5,
        },
      };
    }

    default:
      console.warn(`Unknown action type: ${action.type}`);
      return state;
  }
}

// ─── PROVIDER ───
export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, null, createInitialState);

  // Convenience dispatchers
  const setScreen = useCallback((screen) => dispatch({ type: 'SET_SCREEN', payload: screen }), []);
  const setApiKey = useCallback((key) => dispatch({ type: 'SET_API_KEY', payload: key }), []);
  const setPlayer = useCallback((player) => dispatch({ type: 'SET_PLAYER', payload: player }), []);
  const updatePlayer = useCallback((updates) => dispatch({ type: 'UPDATE_PLAYER', payload: updates }), []);
  const setLoading = useCallback((loading, message) => dispatch({ type: 'SET_LOADING', payload: { loading, message } }), []);
  const setError = useCallback((error) => dispatch({ type: 'SET_ERROR', payload: error }), []);
  const clearError = useCallback(() => dispatch({ type: 'CLEAR_ERROR' }), []);
  const setBeat = useCallback((beat) => dispatch({ type: 'SET_NARRATIVE_BEAT', payload: beat }), []);
  const cacheVisual = useCallback((id, data) => dispatch({ type: 'CACHE_VISUAL', payload: { id, data } }), []);

  const value = {
    state,
    dispatch,
    setScreen,
    setApiKey,
    setPlayer,
    updatePlayer,
    setLoading,
    setError,
    clearError,
    setBeat,
    cacheVisual,
    startCombat: useCallback((enemies) => dispatch({ type: 'SET_COMBAT', payload: { active: true, enemies } }), []),
    endCombat: useCallback(() => dispatch({ type: 'END_COMBAT' }), []),
    addQuest: useCallback((quest) => dispatch({ type: 'ADD_QUEST', payload: quest }), []),
    updateQuest: useCallback((quest) => dispatch({ type: 'UPDATE_QUEST', payload: quest }), []),
    addNpc: useCallback((npc) => dispatch({ type: 'ADD_NPC', payload: npc }), []),
    updateNpc: useCallback((npc) => dispatch({ type: 'UPDATE_NPC', payload: npc }), []),
    addItem: useCallback((item) => dispatch({ type: 'ADD_INVENTORY_ITEM', payload: item }), []),
    levelUp: useCallback(() => dispatch({ type: 'LEVEL_UP' }), []),
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

// ─── HOOK ───
export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within a GameProvider');
  return ctx;
}

export default GameContext;
