/* ═══════════════════════════════════════════════════════════ */
/* INVENTORY PANEL — Equipment, items, abilities, stats      */
/* ═══════════════════════════════════════════════════════════ */

import { useGame } from '../../context/GameContext';
import './InventoryPanel.css';

const EQUIP_SLOTS = [
  { key: 'weapon', label: 'Weapon', icon: '⚔️' },
  { key: 'offhand', label: 'Off Hand', icon: '🛡️' },
  { key: 'helmet', label: 'Helmet', icon: '⛑️' },
  { key: 'chest', label: 'Chest', icon: '👕' },
  { key: 'legs', label: 'Legs', icon: '👖' },
  { key: 'boots', label: 'Boots', icon: '👟' },
  { key: 'gloves', label: 'Gloves', icon: '🧤' },
  { key: 'cloak', label: 'Cloak', icon: '🧥' },
  { key: 'accessory1', label: 'Accessory', icon: '💍' },
  { key: 'accessory2', label: 'Accessory', icon: '📿' },
  { key: 'soulGem', label: 'Soul Gem', icon: '💎' },
];

const STAT_NAMES = [
  { key: 'vitality', label: 'Vitality', icon: '❤️' },
  { key: 'willpower', label: 'Willpower', icon: '🔥' },
  { key: 'strength', label: 'Strength', icon: '💪' },
  { key: 'agility', label: 'Agility', icon: '⚡' },
  { key: 'spirit', label: 'Spirit', icon: '✨' },
  { key: 'charisma', label: 'Charisma', icon: '💬' },
  { key: 'wisdom', label: 'Wisdom', icon: '📖' },
  { key: 'luck', label: 'Luck', icon: '🍀' },
];

export default function InventoryPanel({ activeTab = 'inventory' }) {
  const { state } = useGame();
  const p = state.player;
  if (!p) return null;

  return (
    <div className="inventory-panel">
      {activeTab === 'inventory' && (
        <div className="inv-section">
          <h3 className="inv-section-title">Equipment</h3>
          <div className="inv-equip-grid">
            {EQUIP_SLOTS.map(slot => {
              const item = p[slot.key];
              return (
                <div key={slot.key} className={`inv-equip-slot ${item ? 'filled' : ''}`}>
                  <span className="inv-slot-icon">{item ? '◆' : slot.icon}</span>
                  <div className="inv-slot-info">
                    <span className="inv-slot-label">{slot.label}</span>
                    {item && <span className="inv-slot-item">{item.name}</span>}
                  </div>
                </div>
              );
            })}
          </div>

          <h3 className="inv-section-title">Bag ({p.inventory?.length || 0}/{p.carryCapacity})</h3>
          {p.inventory?.length > 0 ? (
            <div className="inv-bag">
              {p.inventory.map((item, i) => (
                <div key={i} className={`inv-item rarity-${item.rarity?.toLowerCase() || 'common'}`}>
                  <span className="inv-item-name">{item.name}</span>
                  {item.quantity > 1 && <span className="inv-item-qty">×{item.quantity}</span>}
                </div>
              ))}
            </div>
          ) : (
            <p className="inv-empty">Your bag is empty</p>
          )}

          {Object.keys(p.currencies || {}).length > 0 && (
            <>
              <h3 className="inv-section-title">Currencies</h3>
              <div className="inv-currencies">
                {Object.entries(p.currencies).map(([name, amount]) => (
                  <div key={name} className="inv-currency">
                    <span className="inv-currency-name">{name.replace(/([A-Z])/g, ' $1').trim()}</span>
                    <span className="inv-currency-amount">{amount}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'abilities' && (
        <div className="inv-section">
          <h3 className="inv-section-title">Abilities</h3>
          {p.abilities?.length > 0 ? (
            <div className="inv-abilities">
              {p.abilities.map((ability, i) => (
                <div key={i} className="inv-ability">
                  <span className="inv-ability-name">{ability.name}</span>
                  <span className="inv-ability-desc">{ability.description}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="inv-empty">No abilities unlocked yet</p>
          )}

          <h3 className="inv-section-title">Soul Traits</h3>
          {p.soulTraits?.length > 0 ? (
            <div className="inv-traits">
              {p.soulTraits.map((trait, i) => (
                <div key={i} className="inv-trait">{trait}</div>
              ))}
            </div>
          ) : (
            <p className="inv-empty">Soul traits will manifest as you grow</p>
          )}
        </div>
      )}

      {activeTab === 'stats' && (
        <div className="inv-section">
          <h3 className="inv-section-title">Core Stats</h3>
          <div className="inv-stats-grid">
            {STAT_NAMES.map(stat => (
              <div key={stat.key} className="inv-stat">
                <span className="inv-stat-icon">{stat.icon}</span>
                <span className="inv-stat-label">{stat.label}</span>
                <span className="inv-stat-value">{p[stat.key] || 0}</span>
              </div>
            ))}
          </div>

          <h3 className="inv-section-title">Derived</h3>
          <div className="inv-derived">
            <div className="inv-stat-row"><span>Karma</span><span>{p.karma}</span></div>
            <div className="inv-stat-row"><span>Corruption</span><span>{p.corruption}%</span></div>
            <div className="inv-stat-row"><span>Purity</span><span>{p.purity}%</span></div>
            <div className="inv-stat-row"><span>Aura</span><span>{p.aura}</span></div>
            <div className="inv-stat-row"><span>Deaths</span><span>{p.deaths}</span></div>
          </div>
        </div>
      )}
    </div>
  );
}
