/* ═══════════════════════════════════════════════════════════ */
/* GAME SCREEN — Main gameplay layout with all panels        */
/* ═══════════════════════════════════════════════════════════ */

import { useState, useCallback, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { processChoice, buildScenePrompt, checkPacing } from '../../systems/storyEngine';
import { geminiImageCall } from '../../services/geminiService';
import { checkQuestTriggers, checkQuestProgress, generateQuest, applyQuestRewards } from '../../systems/questSystem';
import { updateBIS, propagateGossip } from '../../systems/bisSystem';
import { updateFactionReputation, checkFactionConsequences, initializeFactions } from '../../systems/factionSystem';
import NarrativePanel from './NarrativePanel';
import PlayerHUD from './PlayerHUD';
import ChoicePanel from './ChoicePanel';
import InventoryPanel from './InventoryPanel';
import JournalPanel from './JournalPanel';
import DialoguePanel from './DialoguePanel';
import CombatPanel from './CombatPanel';
import MapPanel from './MapPanel';
import SaveLoadPanel from './SaveLoadPanel';
import ParticleField from '../ui/ParticleField';
import { autosave } from '../../systems/saveSystem';
import './GameScreen.css';

export default function GameScreen() {
  const { state, dispatch, setLoading, setBeat, cacheVisual, updatePlayer, endCombat, levelUp, addQuest } = useGame();
  const [processing, setProcessing] = useState(false);
  const [sceneArt, setSceneArt] = useState(null);
  const [sidebarTab, setSidebarTab] = useState('inventory');
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);

  // Fetch scene art for current beat if missing (e.g., initial intro beat)
  useEffect(() => {
    const fetchMissingScene = async () => {
      if (!state.currentBeat || processing) return;
      const cacheKey = `scene_${state.currentBeat.id}`;
      
      if (state.visualCache[cacheKey]) {
        setSceneArt(state.visualCache[cacheKey]);
      } else {
        try {
          // Generate an image based on the current location or description
          const prompt = buildScenePrompt(state, state.currentBeat.location || "A mysterious expanse in the spiritual realm");
          const img = await geminiImageCall({ apiKey: state.apiKey, prompt });
          cacheVisual(cacheKey, img);
          setSceneArt(img);
        } catch (e) {
          console.warn('Missing scene art fetch failed:', e);
        }
      }
    };
    fetchMissingScene();
  }, [state.currentBeat?.id]);

  // Initialize factions on first render
  useEffect(() => {
    if (state.factions.length === 0) {
      dispatch({ type: 'SET_FACTIONS', payload: initializeFactions() });
    }
  }, []);

  // Level up detection
  useEffect(() => {
    const xpToNext = (state.player?.level || 1) * 100;
    if (state.player?.experience >= xpToNext) {
      levelUp();
    }
  }, [state.player?.experience]);

  // Periodic quest trigger check
  useEffect(() => {
    if (state.totalTurns > 0 && state.totalTurns % 5 === 0) {
      const triggers = checkQuestTriggers(state);
      if (triggers.length > 0 && state.quests.filter(q => q.status === 'active').length < 4) {
        generateQuest(state.apiKey, triggers[0], state).then(quest => {
          if (quest) addQuest(quest);
        });
      }
    }
    // Autosave every 10 turns
    if (state.totalTurns > 0 && state.totalTurns % 10 === 0) {
      autosave(state);
    }
  }, [state.totalTurns]);

  const handleChoice = useCallback(async (choiceId) => {
    if (processing) return;
    setProcessing(true);

    try {
      const choice = state.currentBeat?.choices?.find(c => c.id === choiceId);
      dispatch({ type: 'ADD_CHOICE', payload: { choiceId, text: choice?.text, turn: state.totalTurns } });

      // Process through story engine
      const result = await processChoice(state, choiceId);
      setBeat(result.beat);

      // Apply world updates
      if (result.worldUpdates?.playerUpdates) {
        updatePlayer(result.worldUpdates.playerUpdates);
      }
      if (result.worldUpdates?.npcUpdates) {
        result.worldUpdates.npcUpdates.forEach(npcUpdate => {
          dispatch({ type: 'UPDATE_NPC', payload: npcUpdate });
        });
      }
      if (result.worldUpdates?.questUpdates) {
        result.worldUpdates.questUpdates.forEach(qu => {
          dispatch({ type: 'UPDATE_QUEST', payload: qu });
        });
      }

      // Faction reputation updates based on choice type
      if (choice?.type === 'combat' && result.beat?.type === 'combat') {
        const updatedFactions = updateFactionReputation(state.factions, 'defeating_corruption');
        dispatch({ type: 'SET_FACTIONS', payload: updatedFactions });
      }

      // Quest progress check
      const event = { type: choice?.type, description: choice?.text, turn: state.totalTurns };
      state.quests.filter(q => q.status === 'active').forEach(quest => {
        const updated = checkQuestProgress(quest, event, state);
        if (updated.status !== quest.status || updated.currentObjective !== quest.currentObjective) {
          dispatch({ type: 'UPDATE_QUEST', payload: updated });
          if (updated.status === 'completed') {
            const rewardedPlayer = applyQuestRewards(state.player, updated);
            updatePlayer(rewardedPlayer);
          }
        }
      });

      // Generate scene art if requested
      if (result.visualRequest?.needed) {
        try {
          const prompt = buildScenePrompt(state, result.visualRequest.descriptor);
          const img = await geminiImageCall({ apiKey: state.apiKey, prompt });
          setSceneArt(img);
          cacheVisual(`scene_${result.beat.id}`, img);
        } catch (e) {
          console.warn('Scene art failed:', e);
        }
      }

      // Update play style
      if (choice?.type) {
        const styleKey = choice.type + 'Actions';
        if (state.player?.playStyle?.[styleKey] !== undefined) {
          updatePlayer({
            playStyle: { ...state.player.playStyle, [styleKey]: (state.player.playStyle[styleKey] || 0) + 1 },
            totalChoicesMade: (state.player.totalChoicesMade || 0) + 1,
          });
        }
      }
    } catch (err) {
      console.error('Choice processing failed:', err);
      setBeat({
        id: `beat_fallback_${Date.now()}`,
        type: 'story',
        description: 'The spiritual realm flickers for a moment — reality reasserts itself. You gather your thoughts and look around, the path forward still open before you.',
        choices: [
          { id: 'c1', text: 'Continue forward', type: 'exploration', riskLevel: 'safe' },
          { id: 'c2', text: 'Examine your surroundings more carefully', type: 'perception', riskLevel: 'safe' },
        ],
        emotionalTone: 'uncertainty',
        storyWeight: 3,
      });
    }

    setProcessing(false);
  }, [state, processing, dispatch, setBeat, updatePlayer, cacheVisual]);

  const handleCombatEnd = (victor, rewards) => {
    endCombat();
    if (victor === 'player' && rewards) {
      setBeat({
        id: `beat_combat_victory_${Date.now()}`,
        type: 'story',
        description: `The battle is won. You catch your breath as the echoes of combat fade. ${rewards.xp ? `You earned ${rewards.xp} experience.` : ''} ${rewards.currencies?.soulFragments ? `${rewards.currencies.soulFragments} soul fragments shimmer at your feet.` : ''}`,
        choices: [
          { id: 'c1', text: 'Search the area for anything useful', type: 'exploration', riskLevel: 'safe' },
          { id: 'c2', text: 'Continue on your path', type: 'exploration', riskLevel: 'safe' },
        ],
        emotionalTone: 'relief',
        storyWeight: 5,
      });
    } else if (victor === 'enemy') {
      setBeat({
        id: `beat_combat_defeat_${Date.now()}`,
        type: 'story',
        description: 'Darkness overtakes you, but your spirit endures. You wake at the last sanctuary point, diminished but alive. The realm does not give up its souls easily.',
        choices: [
          { id: 'c1', text: 'Rest and recover', type: 'exploration', riskLevel: 'safe' },
          { id: 'c2', text: 'Press onward despite the pain', type: 'exploration', riskLevel: 'moderate' },
        ],
        emotionalTone: 'somber',
        storyWeight: 6,
      });
    }
  };

  const corruption = state.player?.corruption || 0;
  const particleType = corruption > 50 ? 'corrupt' : corruption > 25 ? 'ethereal' : 'golden';

  return (
    <div className="game-screen">
      <div 
        className="game-scene-background" 
        style={{ backgroundImage: sceneArt ? `url(${sceneArt})` : 'none' }} 
      />
      <ParticleField type={particleType} count={15} />

      {/* Top — Player HUD */}
      <PlayerHUD onSave={() => setSaveMenuOpen(true)} />

      {/* Main Content Area */}
      <div className="game-layout">
        {/* Left — Sidebar (Journal or Map) */}
        {(state.journalOpen || state.mapOpen) && (
          <div className="game-sidebar game-sidebar-left glass">
            {state.mapOpen ? <MapPanel /> : <JournalPanel />}
          </div>
        )}

        {/* Center — Combat / Dialogue / Narrative */}
        <div className="game-center">
          {state.combatActive && state.combatEnemies ? (
            <CombatPanel enemies={state.combatEnemies} onCombatEnd={handleCombatEnd} />
          ) : state.dialogueActive && state.dialogueNpc ? (
            <DialoguePanel />
          ) : (
            <>
              <NarrativePanel
                beat={state.currentBeat}
                sceneArt={sceneArt}
                processing={processing}
              />
              <ChoicePanel
                choices={state.currentBeat?.choices || []}
                onChoice={handleChoice}
                disabled={processing}
              />
            </>
          )}
        </div>

        {/* Right — Sidebar (Inventory/Stats) */}
        {state.sidebarOpen && (
          <div className="game-sidebar game-sidebar-right glass">
            <div className="sidebar-tabs">
              {['inventory', 'abilities', 'stats'].map(tab => (
                <button
                  key={tab}
                  className={`sidebar-tab ${sidebarTab === tab ? 'active' : ''}`}
                  onClick={() => setSidebarTab(tab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
            <InventoryPanel activeTab={sidebarTab} />
          </div>
        )}
      </div>

      {/* Save/Load Overlay */}
      {saveMenuOpen && (
        <>
          <div className="saveload-overlay" onClick={() => setSaveMenuOpen(false)} />
          <SaveLoadPanel onClose={() => setSaveMenuOpen(false)} />
        </>
      )}
    </div>
  );
}
