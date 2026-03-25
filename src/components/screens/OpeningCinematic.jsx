/* ═══════════════════════════════════════════════════════════ */
/* OPENING CINEMATIC — Death scene → Veil → Arrival          */
/* ═══════════════════════════════════════════════════════════ */

import { useState, useEffect, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import { geminiCall, geminiImageCall, selectModel } from '../../services/geminiService';
import ParticleField from '../ui/ParticleField';
import './OpeningCinematic.css';

const PHASES = ['death', 'veil', 'arrival'];

export default function OpeningCinematic() {
  const { state, setScreen, setLoading, dispatch } = useGame();
  const [phase, setPhase] = useState(0);
  const [text, setText] = useState('');
  const [displayedText, setDisplayedText] = useState('');
  const [sceneImage, setSceneImage] = useState(null);
  const [ready, setReady] = useState(false);
  const typewriterRef = useRef(null);

  useEffect(() => {
    generateScene();
  }, []);

  const generateScene = async () => {
    const deathScene = state.player?.backstory?.deathScene ||
      'The last thing you remember is a blinding light, then... nothing. And then, slowly, something.';

    const scenes = [
      deathScene,
      'The veil between worlds dissolves around you like morning mist. Colors you have no name for wash over your consciousness — not seen, but felt. Time stretches, compresses, becomes meaningless. You are being carried by something ancient and vast, toward a destination written before your first breath.',
      `Your eyes open to a realm of impossible beauty. Towering crystal spires pierce a sky painted in gradients of gold and violet. The air itself hums with a gentle, resonant frequency that seems to vibrate in harmony with your very soul. You are standing on a pathway of luminescent stone, and ahead, a figure waits — cloaked in radiant light.\n\n"${state.player?.name}," the figure speaks, and you feel the word more than hear it. "You have been expected. Welcome to the Luminal Expanse."`,
    ];

    setText(scenes[0]);

    // Generate arrival scene art
    try {
      const img = await geminiImageCall({
        apiKey: state.apiKey,
        prompt: 'A breathtaking fantasy spiritual realm. Towering crystal spires pierce a sky of gold and violet gradients. Luminescent stone pathways wind through floating gardens of ethereal flowers. A radiant figure stands at the entrance of a grand crystalline gate. Style: digital painting, concept art, fantasy landscape, dramatic lighting, no text, no watermarks, professional quality, 16:9 aspect ratio.',
      });
      setSceneImage(img);
    } catch (e) {
      console.warn('Scene art generation failed:', e);
    }

    // Store all scenes for sequential reveal
    typewriterRef.current = scenes;
    setReady(true);
  };

  // Typewriter effect
  useEffect(() => {
    if (!text) return;
    setDisplayedText('');
    let i = 0;
    const interval = setInterval(() => {
      setDisplayedText(text.slice(0, i + 1));
      i++;
      if (i >= text.length) clearInterval(interval);
    }, 25);
    return () => clearInterval(interval);
  }, [text]);

  const advance = () => {
    if (phase < 2) {
      const next = phase + 1;
      setPhase(next);
      setText(typewriterRef.current?.[next] || '');
    } else {
      // Initialize the game world
      initializeWorld();
    }
  };

  const initializeWorld = async () => {
    setLoading(true, 'Your destiny awaits...');

    try {
      // Generate initial world state
      const worldData = await import('../../systems/worldInitializer.js').then(m => m.initializeWorld(state));

      if (worldData) {
        dispatch({ type: 'APPLY_WORLD_UPDATE', payload: worldData });
      }
    } catch (e) {
      console.warn('World init error (using defaults):', e);
    }

    setLoading(false);
    setScreen('game');
  };

  const isTextComplete = displayedText.length >= text.length;

  return (
    <div className={`cinematic-screen cinematic-${PHASES[phase]}`}>
      <ParticleField type={phase === 0 ? 'ethereal' : 'golden'} count={phase === 1 ? 40 : 20} />

      {sceneImage && phase === 2 && (
        <div className="cinematic-bg">
          <img src={sceneImage} alt="" className="cinematic-bg-img" />
          <div className="cinematic-bg-overlay" />
        </div>
      )}

      <div className="cinematic-content">
        <div className="cinematic-text-container glass">
          <p className="cinematic-text">{displayedText}</p>
          {displayedText.length < text.length && (
            <span className="cinematic-cursor">|</span>
          )}
        </div>

        {isTextComplete && (
          <button className="btn btn-primary cinematic-advance" onClick={advance}>
            {phase < 2 ? 'Continue...' : '✦ Enter the Spiritual Realm ✦'}
          </button>
        )}
      </div>

      <div className="cinematic-phase-indicator">
        {PHASES.map((p, i) => (
          <div key={p} className={`cinematic-phase-dot ${i <= phase ? 'active' : ''}`} />
        ))}
      </div>
    </div>
  );
}
