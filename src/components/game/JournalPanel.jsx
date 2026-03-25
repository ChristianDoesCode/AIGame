/* ═══════════════════════════════════════════════════════════ */
/* JOURNAL PANEL — Quests, Lore, Bestiary, NPCs, Factions    */
/* ═══════════════════════════════════════════════════════════ */

import { useState } from 'react';
import { useGame } from '../../context/GameContext';
import './JournalPanel.css';

const JOURNAL_TABS = [
  { key: 'quests', label: 'Quests', icon: '📜' },
  { key: 'lore', label: 'Lore', icon: '📖' },
  { key: 'npcs', label: 'NPCs', icon: '👤' },
  { key: 'bestiary', label: 'Bestiary', icon: '🐉' },
];

export default function JournalPanel() {
  const { state, dispatch } = useGame();
  const [tab, setTab] = useState('quests');

  return (
    <div className="journal-panel">
      <div className="journal-header">
        <h2 className="journal-title">📖 Codex</h2>
        <button className="journal-close" onClick={() => dispatch({ type: 'TOGGLE_JOURNAL' })}>✕</button>
      </div>

      <div className="journal-tabs">
        {JOURNAL_TABS.map(t => (
          <button key={t.key}
            className={`journal-tab ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}>
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      <div className="journal-content">
        {tab === 'quests' && (
          <div className="journal-section">
            {state.quests?.length > 0 ? state.quests.map(q => (
              <div key={q.id} className={`journal-quest ${q.status}`}>
                <div className="journal-quest-header">
                  <span className={`journal-quest-status ${q.status}`}>
                    {q.status === 'active' ? '◆' : q.status === 'completed' ? '✓' : '✕'}
                  </span>
                  <span className="journal-quest-name">{q.name}</span>
                  <span className="journal-quest-type">{q.type}</span>
                </div>
                <p className="journal-quest-desc">{q.description}</p>
                {q.objectives && (
                  <ul className="journal-quest-objectives">
                    {q.objectives.map((obj, i) => (
                      <li key={i}>{obj}</li>
                    ))}
                  </ul>
                )}
              </div>
            )) : (
              <p className="journal-empty">No quests recorded yet</p>
            )}
          </div>
        )}

        {tab === 'lore' && (
          <div className="journal-section">
            {state.lore?.length > 0 ? state.lore.map((l, i) => (
              <div key={i} className="journal-lore-entry">
                <h3>{l.title || 'Unknown Fragment'}</h3>
                <p>{l.content || l}</p>
              </div>
            )) : (
              <p className="journal-empty">The pages await your discoveries</p>
            )}
          </div>
        )}

        {tab === 'npcs' && (
          <div className="journal-section">
            {state.npcs?.filter(n => n.isAlive).map(npc => (
              <div key={npc.id} className="journal-npc-entry">
                <div className="journal-npc-header">
                  <span className="journal-npc-name">{npc.name}</span>
                  <span className="journal-npc-role">{npc.role}</span>
                </div>
                <p className="journal-npc-desc">{npc.visualDescription?.slice(0, 100)}...</p>
                {npc.bis?.adaptation?.behaviorTowardPlayer && (
                  <span className="journal-npc-mood">Disposition: {npc.bis.adaptation.behaviorTowardPlayer}</span>
                )}
              </div>
            )) || <p className="journal-empty">No souls encountered yet</p>}
          </div>
        )}

        {tab === 'bestiary' && (
          <div className="journal-section">
            {Object.keys(state.player?.bestiary || {}).length > 0 ? (
              Object.values(state.player.bestiary).map((entry, i) => (
                <div key={i} className="journal-bestiary-entry">
                  <span className="journal-bestiary-name">{entry.name || 'Unknown'}</span>
                  <span className="journal-bestiary-kills">Defeated: {entry.kills || 0}</span>
                </div>
              ))
            ) : (
              <p className="journal-empty">No creatures catalogued yet</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
