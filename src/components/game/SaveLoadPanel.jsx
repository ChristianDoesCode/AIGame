/* ═══════════════════════════════════════════════════════════ */
/* SAVE/LOAD PANEL — UI for managing game saves              */
/* ═══════════════════════════════════════════════════════════ */

import { useState, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import {
  autosave, loadAutosave, hasAutosave,
  manualSave, loadManualSave, getManualSaves, deleteManualSave,
  exportSaveAsJSON, importSaveFromJSON,
} from '../../systems/saveSystem';
import './SaveLoadPanel.css';

export default function SaveLoadPanel({ onClose }) {
  const { state, dispatch, setScreen } = useGame();
  const [tab, setTab] = useState('save');
  const [notification, setNotification] = useState(null);
  const fileInputRef = useRef(null);

  const saves = getManualSaves();
  const autoExists = hasAutosave();

  const showNotif = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSave = () => {
    const result = manualSave(state);
    if (result.success) showNotif(`Saved to slot: ${result.slot}`);
    else showNotif(`Save failed: ${result.error}`, 'error');
  };

  const handleAutosave = () => {
    const ok = autosave(state);
    showNotif(ok ? 'Autosave complete' : 'Autosave failed', ok ? 'success' : 'error');
  };

  const handleLoad = (loadFn) => {
    const loadedState = loadFn();
    if (loadedState) {
      dispatch({ type: 'APPLY_WORLD_UPDATE', payload: { ...loadedState, apiKey: state.apiKey } });
      setScreen('game');
      showNotif('Game loaded!');
      onClose?.();
    } else {
      showNotif('Failed to load save', 'error');
    }
  };

  const handleExport = () => {
    exportSaveAsJSON(state);
    showNotif('Save exported as JSON');
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const loadedState = await importSaveFromJSON(file);
      dispatch({ type: 'APPLY_WORLD_UPDATE', payload: { ...loadedState, apiKey: state.apiKey } });
      setScreen('game');
      showNotif('Save imported!');
      onClose?.();
    } catch (err) {
      showNotif(err.message, 'error');
    }
  };

  const handleDelete = (slot) => {
    deleteManualSave(slot);
    showNotif('Save deleted');
  };

  return (
    <div className="saveload-panel glass-gold">
      <div className="saveload-header">
        <h2 className="section-heading">Save / Load</h2>
        <button className="saveload-close" onClick={onClose}>✕</button>
      </div>

      {notification && (
        <div className={`saveload-notif ${notification.type}`}>{notification.msg}</div>
      )}

      <div className="saveload-tabs">
        <button className={`sidebar-tab ${tab === 'save' ? 'active' : ''}`} onClick={() => setTab('save')}>Save</button>
        <button className={`sidebar-tab ${tab === 'load' ? 'active' : ''}`} onClick={() => setTab('load')}>Load</button>
      </div>

      {tab === 'save' && (
        <div className="saveload-section">
          <button className="choice-card" onClick={handleSave}>
            <span className="choice-icon">💾</span>
            <span className="choice-text">Save to New Slot</span>
          </button>
          <button className="choice-card" onClick={handleAutosave}>
            <span className="choice-icon">⚡</span>
            <span className="choice-text">Quick Autosave</span>
          </button>
          <button className="choice-card" onClick={handleExport}>
            <span className="choice-icon">📤</span>
            <span className="choice-text">Export as JSON File</span>
          </button>
        </div>
      )}

      {tab === 'load' && (
        <div className="saveload-section">
          {/* Autosave */}
          {autoExists && (
            <button className="save-slot" onClick={() => handleLoad(loadAutosave)}>
              <span className="save-slot-icon">⚡</span>
              <div className="save-slot-info">
                <span className="save-slot-name">Autosave</span>
                <span className="save-slot-meta">Quick save</span>
              </div>
            </button>
          )}

          {/* Manual saves */}
          {saves.map(save => (
            <div key={save.slot} className="save-slot-row">
              <button className="save-slot" onClick={() => handleLoad(() => loadManualSave(save.slot))}>
                <span className="save-slot-icon">💾</span>
                <div className="save-slot-info">
                  <span className="save-slot-name">{save.playerName || 'Unknown'} — Lv.{save.level || 1}</span>
                  <span className="save-slot-meta">Turn {save.turns || 0} • {new Date(save.timestamp).toLocaleDateString()}</span>
                </div>
              </button>
              <button className="save-slot-delete" onClick={() => handleDelete(save.slot)} title="Delete">🗑️</button>
            </div>
          ))}

          {/* Import */}
          <button className="choice-card" onClick={() => fileInputRef.current?.click()}>
            <span className="choice-icon">📥</span>
            <span className="choice-text">Import from JSON File</span>
          </button>
          <input ref={fileInputRef} type="file" accept=".json" style={{ display: 'none' }} onChange={handleImport} />

          {(!autoExists && saves.length === 0) && (
            <p className="saveload-empty">No saves found. Start your journey first!</p>
          )}
        </div>
      )}
    </div>
  );
}
