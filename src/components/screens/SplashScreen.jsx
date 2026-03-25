/* ═══════════════════════════════════════════════════════════ */
/* SPLASH SCREEN — Cinematic animated title with particles   */
/* ═══════════════════════════════════════════════════════════ */

import { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import ParticleField from '../ui/ParticleField';
import './SplashScreen.css';

export default function SplashScreen() {
  const { setScreen } = useGame();
  const [showButton, setShowButton] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowButton(true), 2000);
    return () => clearTimeout(timer);
  }, []);

  const handleBegin = () => {
    setExiting(true);
    setTimeout(() => setScreen('apikey'), 800);
  };

  return (
    <div className={`splash-screen ${exiting ? 'splash-exit' : ''}`}>
      <ParticleField type="golden" count={40} />
      <ParticleField type="ethereal" count={15} />

      <div className="splash-content">
        <div className="splash-title-container">
          <h1 className="splash-title">Spiritual Realm</h1>
          <p className="splash-subtitle">An AI-Generated Adventure</p>
        </div>

        {showButton && (
          <button
            className="splash-begin-btn"
            onClick={handleBegin}
            id="begin-button"
          >
            Begin
          </button>
        )}
      </div>

      <div className="splash-ambient-ring" />
      <div className="splash-ambient-ring splash-ambient-ring-2" />
    </div>
  );
}
