/* ═══════════════════════════════════════════════════════════ */
/* API KEY SCREEN — Glass-morphism modal with validation     */
/* ═══════════════════════════════════════════════════════════ */

import { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { validateApiKey } from '../../services/geminiService';
import ParticleField from '../ui/ParticleField';
import './ApiKeyScreen.css';

export default function ApiKeyScreen() {
  const { setApiKey, setScreen, setLoading } = useGame();
  const [key, setKey] = useState('');
  const [visible, setVisible] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState(null);
  const [exiting, setExiting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!key.trim() || validating) return;

    setValidating(true);
    setError(null);

    const result = await validateApiKey(key.trim());

    if (result.valid) {
      setApiKey(key.trim());
      setExiting(true);
      setTimeout(() => setScreen('creator'), 800);
    } else {
      setError(result.error || 'Invalid API key. Please check and try again.');
      setValidating(false);
    }
  };

  return (
    <div className={`apikey-screen ${exiting ? 'apikey-exit' : ''}`}>
      <ParticleField type="golden" count={25} />

      <form className="apikey-modal glass-gold" onSubmit={handleSubmit}>
        <div className="apikey-ornament">✦</div>

        <h2 className="apikey-title">Connect to the Spiritual Realm</h2>

        <p className="apikey-description">
          This game runs entirely on your local machine using Google's Gemini AI.
          Your API key is stored only in your browser session and is never
          transmitted anywhere except directly to Google's API.
        </p>

        <div className="apikey-input-wrapper">
          <input
            id="api-key-input"
            type={visible ? 'text' : 'password'}
            className="input-field apikey-input"
            placeholder="Enter your Gemini API Key"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            autoFocus
            disabled={validating}
          />
          <button
            type="button"
            className="apikey-visibility-toggle"
            onClick={() => setVisible(!visible)}
            tabIndex={-1}
          >
            {visible ? '◉' : '◎'}
          </button>
        </div>

        {error && (
          <div className="apikey-error">
            <span className="apikey-error-icon">⚠</span>
            {error}
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary apikey-submit"
          disabled={!key.trim() || validating}
          id="validate-button"
        >
          {validating ? (
            <>
              <span className="loading-spinner" style={{ width: 18, height: 18 }} />
              Connecting to the ethereal plane...
            </>
          ) : (
            'Validate & Enter'
          )}
        </button>
      </form>
    </div>
  );
}
