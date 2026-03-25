/* ═══════════════════════════════════════════════════════════ */
/* PLAYER HUD — Top status bar with portrait, bars, nav     */
/* ═══════════════════════════════════════════════════════════ */

import { useGame } from '../../context/GameContext';
import './PlayerHUD.css';

export default function PlayerHUD({ onSave }) {
  const { state, dispatch } = useGame();
  const p = state.player;
  if (!p) return null;

  const hpPct = Math.round((p.health / p.maxHealth) * 100);
  const sePct = Math.round((p.soulEnergy / p.maxSoulEnergy) * 100);
  const xpToNext = p.level * 100;
  const xpPct = Math.round((p.experience / xpToNext) * 100);

  const activeQuest = state.quests?.find(q => q.status === 'active');

  return (
    <div className="player-hud glass">
      {/* Portrait */}
      <div className="hud-portrait-frame">
        {p.portraitImageData ? (
          <img src={p.portraitImageData} alt={p.name} className="hud-portrait" />
        ) : (
          <div className="hud-portrait-placeholder">
            {p.name?.[0]?.toUpperCase() || '?'}
          </div>
        )}
        <div className="hud-level-badge">{p.level}</div>
      </div>

      {/* Name & Bars */}
      <div className="hud-info">
        <div className="hud-name-row">
          <span className="hud-name">{p.name}</span>
          <span className="hud-title">{p.soulClass || p.title}</span>
        </div>
        <div className="hud-bars">
          <div className={`status-bar bar-health ${hpPct < 25 ? 'low' : ''}`} title={`HP: ${p.health}/${p.maxHealth}`}>
            <div className="status-bar-fill" style={{ width: `${hpPct}%` }} />
          </div>
          <div className="status-bar bar-soul" title={`Soul Energy: ${p.soulEnergy}/${p.maxSoulEnergy}`}>
            <div className="status-bar-fill" style={{ width: `${sePct}%` }} />
          </div>
          <div className="status-bar bar-xp" title={`XP: ${p.experience}/${xpToNext}`}>
            <div className="status-bar-fill" style={{ width: `${Math.min(xpPct, 100)}%` }} />
          </div>
        </div>
      </div>

      {/* Corruption/Purity Meter */}
      <div className="hud-corruption-meter" title={`Corruption: ${p.corruption} | Purity: ${p.purity}`}>
        <div className="hud-meter-label">
          <span style={{ color: 'var(--accent-pure)' }}>✦</span>
          <span style={{ color: 'var(--accent-corrupt)' }}>✦</span>
        </div>
        <div className="status-bar bar-corruption">
          <div className="status-bar-fill" style={{ width: `${p.corruption}%` }} />
        </div>
      </div>

      {/* Quest Tracker */}
      {activeQuest && (
        <div className="hud-quest-tracker">
          <span className="hud-quest-label">Quest</span>
          <span className="hud-quest-name">{activeQuest.name}</span>
        </div>
      )}

      {/* Nav buttons */}
      <div className="hud-nav">
        <button className="hud-nav-btn" onClick={onSave} title="Save/Load" aria-label="Save and Load">💾</button>
        <button className="hud-nav-btn" onClick={() => dispatch({ type: 'TOGGLE_MAP' })} title="Map" aria-label="Toggle Map">🗺️</button>
        <button className="hud-nav-btn" onClick={() => dispatch({ type: 'TOGGLE_JOURNAL' })} title="Journal" aria-label="Toggle Journal">📖</button>
        <button className="hud-nav-btn" onClick={() => dispatch({ type: 'TOGGLE_SIDEBAR' })} title="Inventory" aria-label="Toggle Inventory">🎒</button>
      </div>
    </div>
  );
}
