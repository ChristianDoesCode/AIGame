/* ═══════════════════════════════════════════════════════════ */
/* MAP PANEL — Visual map with discovered locations          */
/* ═══════════════════════════════════════════════════════════ */

import { useState } from 'react';
import { useGame } from '../../context/GameContext';
import './MapPanel.css';

const LOCATION_ICONS = {
  Sanctuary: '🏛️', Town: '🏘️', Dungeon: '⚔️', Forest: '🌲',
  Temple: '⛪', Cave: '🕳️', Ruins: '🏚️', Market: '🏪',
  Portal: '🌀', Arena: '🏟️', Library: '📚', default: '📍',
};

export default function MapPanel() {
  const { state, dispatch } = useGame();
  const [selectedLocation, setSelectedLocation] = useState(null);

  const locations = state.locations || [];
  const currentLoc = state.currentBeat?.location;
  const dimension = state.dimensions?.[0];

  return (
    <div className="map-panel">
      <div className="map-header">
        <h2 className="map-title">Map</h2>
        <span className="map-dimension">{dimension?.name || 'The Luminal Expanse'}</span>
        <button className="map-close" onClick={() => dispatch({ type: 'TOGGLE_MAP' })}>✕</button>
      </div>

      <div className="map-canvas">
        <div className="map-grid">
          {locations.map((loc, i) => {
            const isCurrent = loc.name === currentLoc;
            const icon = LOCATION_ICONS[loc.type] || LOCATION_ICONS.default;
            // Pseudo-positioning: arrange in a spiral
            const angle = i * (360 / Math.max(locations.length, 1)) * (Math.PI / 180);
            const radius = 120 + i * 30;
            const x = 50 + Math.cos(angle) * (radius / 4);
            const y = 50 + Math.sin(angle) * (radius / 4);

            return (
              <div
                key={loc.id || i}
                className={`map-location ${isCurrent ? 'current' : ''} ${selectedLocation?.id === loc.id ? 'selected' : ''}`}
                style={{ left: `${x}%`, top: `${y}%` }}
                onClick={() => setSelectedLocation(loc)}
              >
                <span className="map-loc-icon">{icon}</span>
                <span className="map-loc-name">{loc.name}</span>
                {isCurrent && <span className="map-loc-you">You</span>}
                <div className="map-corruption-ring" style={{
                  background: `conic-gradient(var(--accent-corrupt) ${loc.corruption || 0}%, transparent ${loc.corruption || 0}%)`,
                }} />
              </div>
            );
          })}

          {/* Connection lines */}
          {locations.length > 1 && (
            <svg className="map-connections" viewBox="0 0 100 100" preserveAspectRatio="none">
              {locations.slice(0, -1).map((_, i) => {
                const angle1 = i * (360 / locations.length) * (Math.PI / 180);
                const angle2 = (i + 1) * (360 / locations.length) * (Math.PI / 180);
                const r1 = 120 + i * 30, r2 = 120 + (i + 1) * 30;
                return (
                  <line key={i}
                    x1={50 + Math.cos(angle1) * (r1 / 4)} y1={50 + Math.sin(angle1) * (r1 / 4)}
                    x2={50 + Math.cos(angle2) * (r2 / 4)} y2={50 + Math.sin(angle2) * (r2 / 4)}
                    stroke="rgba(212, 168, 67, 0.2)" strokeWidth="0.3" strokeDasharray="1,1"
                  />
                );
              })}
            </svg>
          )}
        </div>

        {locations.length === 0 && (
          <p className="map-empty">The map reveals itself as you explore...</p>
        )}
      </div>

      {/* Location Detail */}
      {selectedLocation && (
        <div className="map-detail glass-gold">
          <h3 className="map-detail-name">{selectedLocation.name}</h3>
          <span className="map-detail-type">{selectedLocation.type}</span>
          <p className="map-detail-desc">{selectedLocation.description}</p>
          <div className="map-detail-stats">
            <span className="map-detail-stat">
              Corruption: <span className={selectedLocation.corruption > 50 ? 'corrupt' : 'pure'}>
                {selectedLocation.corruption || 0}%
              </span>
            </span>
            {selectedLocation.atmosphere && (
              <span className="map-detail-stat">Atmosphere: {selectedLocation.atmosphere}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
