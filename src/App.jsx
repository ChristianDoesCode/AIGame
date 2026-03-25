/* ═══════════════════════════════════════════════════════════ */
/* APP — Root component with screen router                   */
/* ═══════════════════════════════════════════════════════════ */

import { useEffect, useCallback } from 'react';
import { GameProvider, useGame } from './context/GameContext';
import { musicManager } from './systems/musicEngine';
import SplashScreen from './components/screens/SplashScreen';
import ApiKeyScreen from './components/screens/ApiKeyScreen';
import CharacterCreator from './components/screens/CharacterCreator';
import OpeningCinematic from './components/screens/OpeningCinematic';
import GameScreen from './components/game/GameScreen';
import MusicControls from './components/ui/MusicControls';
import './App.css';

function ScreenRouter() {
  const { state } = useGame();

  // Warn before closing tab
  useEffect(() => {
    const handler = (e) => {
      if (state.screen === 'game' || state.player) {
        e.preventDefault();
        e.returnValue = 'Your progress will be lost if you leave. Are you sure?';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [state.screen, state.player]);

  // Initialize music engine (needs user interaction first due to browser policy)
  useEffect(() => {
    const unlockAudio = () => {
      musicManager.init();
      // Start with ambient music
      if (!musicManager.isPlaying) {
        musicManager.setMood('exploration');
      }
      document.removeEventListener('click', unlockAudio);
      document.removeEventListener('keydown', unlockAudio);
    };
    document.addEventListener('click', unlockAudio);
    document.addEventListener('keydown', unlockAudio);
    return () => {
      document.removeEventListener('click', unlockAudio);
      document.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  // Auto-update music mood based on screen and game state
  useEffect(() => {
    switch (state.screen) {
      case 'splash':
      case 'apikey':
      case 'creator':
        musicManager.setMood('exploration');
        break;
      case 'cinematic':
        musicManager.setMood('cinematic');
        break;
      case 'game':
        musicManager.updateFromGameState(state);
        break;
    }
  }, [state.screen, state.combatActive, state.globalTension, state.currentBeat?.emotionalTone, state.player?.corruption]);

  // Loading overlay
  if (state.isLoading) {
    return (
      <div className="loading-overlay">
        <div className="loading-content">
          <div className="loading-spinner" style={{ width: 40, height: 40 }} />
          <p className="loading-text">{state.loadingMessage || 'The spiritual realm awakens...'}</p>
        </div>
      </div>
    );
  }

  switch (state.screen) {
    case 'splash':
      return <SplashScreen />;
    case 'apikey':
      return <ApiKeyScreen />;
    case 'creator':
      return <CharacterCreator />;
    case 'cinematic':
      return <OpeningCinematic />;
    case 'game':
      return <GameScreen />;
    default:
      return <SplashScreen />;
  }
}

function App() {
  return (
    <GameProvider>
      <ScreenRouter />
      <MusicControls />
    </GameProvider>
  );
}

export default App;

