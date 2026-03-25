/* ═══════════════════════════════════════════════════════════ */
/* MUSIC CONTROLS — Volume, mute, ElevenLabs key toggle      */
/* ═══════════════════════════════════════════════════════════ */

import { useState } from 'react';
import { musicManager } from '../../systems/musicEngine';
import './MusicControls.css';

export default function MusicControls() {
  const [muted, setMuted] = useState(musicManager.muted);
  const [volume, setVolume] = useState(musicManager.volume);
  const [showPanel, setShowPanel] = useState(false);
  const [elKey, setElKey] = useState('');
  const [aiEnabled, setAiEnabled] = useState(musicManager.useAI);
  const [aiStatus, setAiStatus] = useState('');

  const handleMuteToggle = () => {
    const nowMuted = musicManager.toggleMute();
    setMuted(nowMuted);
  };

  const handleVolumeChange = (e) => {
    const v = parseFloat(e.target.value);
    setVolume(v);
    musicManager.setVolume(v);
  };

  const handleEnableAI = () => {
    if (elKey.trim().length > 10) {
      musicManager.init(elKey.trim());
      setAiEnabled(true);
      setAiStatus('AI music enabled! Tracks will generate on mood changes.');
      // Trigger a mood refresh
      musicManager.setMood(musicManager.currentMood);
    } else {
      setAiStatus('Please enter a valid ElevenLabs API key.');
    }
  };

  const handleDisableAI = () => {
    musicManager.useAI = false;
    musicManager.elevenLabsKey = null;
    setAiEnabled(false);
    setAiStatus('AI music disabled. Using procedural audio.');
  };

  return (
    <>
      <button
        className="music-toggle-btn"
        onClick={handleMuteToggle}
        title={muted ? 'Unmute Music' : 'Mute Music'}
        aria-label={muted ? 'Unmute Music' : 'Mute Music'}
      >
        {muted ? '🔇' : '🎵'}
      </button>

      <button
        className="music-settings-btn"
        onClick={() => setShowPanel(!showPanel)}
        title="Music Settings"
        aria-label="Music Settings"
      >
        ⚙
      </button>

      {showPanel && (
        <div className="music-panel glass-gold">
          <div className="music-panel-header">
            <h3 className="section-heading">Music Settings</h3>
            <button className="music-panel-close" onClick={() => setShowPanel(false)}>✕</button>
          </div>

          <div className="music-control-row">
            <label className="music-label">Volume</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={handleVolumeChange}
              className="music-slider"
            />
            <span className="music-vol-badge">{Math.round(volume * 100)}%</span>
          </div>

          <div className="music-control-row">
            <label className="music-label">Procedural Audio</label>
            <span className="music-status active">● Always Active</span>
          </div>

          <div className="music-divider" />

          <div className="music-ai-section">
            <h4 className="music-ai-title">🤖 AI Music (Optional)</h4>
            <p className="music-ai-desc">
              Enable high-quality AI-generated music tracks using ElevenLabs.
              Requires a free API key from <a href="https://elevenlabs.io" target="_blank" rel="noopener noreferrer">elevenlabs.io</a>
            </p>

            {!aiEnabled ? (
              <div className="music-ai-setup">
                <input
                  className="input-field music-ai-input"
                  type="password"
                  placeholder="ElevenLabs API Key..."
                  value={elKey}
                  onChange={e => setElKey(e.target.value)}
                />
                <button className="btn btn-primary" onClick={handleEnableAI}>
                  Enable AI Music
                </button>
              </div>
            ) : (
              <div className="music-ai-active">
                <span className="music-status active">● AI Music Active</span>
                <button className="btn btn-danger" onClick={handleDisableAI} style={{ fontSize: '0.75rem', padding: '4px 12px' }}>
                  Disable
                </button>
              </div>
            )}

            {aiStatus && <p className="music-ai-status">{aiStatus}</p>}
          </div>
        </div>
      )}
    </>
  );
}
