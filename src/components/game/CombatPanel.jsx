/* ═══════════════════════════════════════════════════════════ */
/* COMBAT PANEL — Turn-based combat UI                       */
/* ═══════════════════════════════════════════════════════════ */

import { useState, useCallback, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { initCombat, generateCombatActions, processPlayerAction, processEnemyTurns, calculateRewards, processPlayerDeath } from '../../systems/combatSystem';
import './CombatPanel.css';

export default function CombatPanel({ enemies, onCombatEnd }) {
  const { state, updatePlayer, dispatch, setBeat } = useGame();
  const [combatState, setCombatState] = useState(null);
  const [actions, setActions] = useState(null);
  const [phase, setPhase] = useState('init'); // init, player_turn, enemy_turn, victory, defeat
  const [animating, setAnimating] = useState(false);
  const [lastLog, setLastLog] = useState([]);

  // Initialize combat
  useEffect(() => {
    if (!combatState && enemies?.length) {
      const cs = initCombat(state.player, enemies, state.locations?.[0]);
      setCombatState(cs);
      loadActions(cs);
    }
  }, [enemies]);

  const loadActions = async (cs) => {
    try {
      const result = await generateCombatActions(state.apiKey, cs);
      setActions(result);
      setPhase('player_turn');
    } catch {
      setActions({
        battleDescription: 'The battle continues.',
        actions: [
          { id: 'a1', text: 'Attack', type: 'physical', power: 10, seCost: 0, riskLevel: 'safe' },
          { id: 'a2', text: 'Defend', type: 'defensive', power: 0, seCost: 0, riskLevel: 'safe' },
          { id: 'a3', text: 'Flee', type: 'flee', power: 0, seCost: 0, riskLevel: 'moderate' },
        ],
      });
      setPhase('player_turn');
    }
  };

  const handleAction = useCallback(async (actionId) => {
    if (animating || phase !== 'player_turn') return;
    setAnimating(true);

    const action = actions?.actions?.find(a => a.id === actionId);
    if (!action) return;

    // Player turn
    let updated = processPlayerAction(combatState, action);
    setCombatState(updated);
    setLastLog(updated.log.slice(-3));

    if (updated.isOver) {
      handleCombatEnd(updated);
      return;
    }

    // Enemy turn (delay for dramatic effect)
    setPhase('enemy_turn');
    await new Promise(r => setTimeout(r, 1200));

    updated = processEnemyTurns(updated);
    setCombatState(updated);
    setLastLog(updated.log.slice(-5));

    if (updated.isOver) {
      handleCombatEnd(updated);
      return;
    }

    // New round — generate fresh actions
    await loadActions(updated);
    setAnimating(false);
  }, [combatState, actions, phase, animating]);

  const handleCombatEnd = (cs) => {
    if (cs.victor === 'player') {
      setPhase('victory');
      const rewards = calculateRewards(cs, state.player.level);
      setTimeout(() => {
        updatePlayer({
          health: cs.participants.find(p => p.type === 'player')?.hp || state.player.health,
          soulEnergy: cs.participants.find(p => p.type === 'player')?.se || state.player.soulEnergy,
          experience: (state.player.experience || 0) + rewards.xp,
          currencies: {
            ...state.player.currencies,
            soulFragments: (state.player.currencies?.soulFragments || 0) + (rewards.currencies?.soulFragments || 0),
          },
          playStyle: {
            ...state.player.playStyle,
            combatActions: (state.player.playStyle?.combatActions || 0) + 1,
          },
        });
        onCombatEnd?.(cs.victor, rewards);
      }, 2000);
    } else if (cs.victor === 'enemy') {
      setPhase('defeat');
      setTimeout(() => {
        const revived = processPlayerDeath(state.player);
        updatePlayer(revived);
        onCombatEnd?.(cs.victor, null);
      }, 3000);
    } else {
      onCombatEnd?.('fled', null);
    }
    setAnimating(false);
  };

  if (!combatState) {
    return <div className="combat-loading"><div className="loading-spinner" /><p className="loading-text">Battle forming...</p></div>;
  }

  const player = combatState.participants.find(p => p.type === 'player');
  const aliveEnemies = combatState.participants.filter(p => p.type === 'enemy' && p.isAlive);

  return (
    <div className="combat-panel">
      {/* Battle Header */}
      <div className="combat-header">
        <span className="combat-round">Round {combatState.round}</span>
        <span className="combat-phase-label">
          {phase === 'player_turn' ? '⚔️ Your Turn' : phase === 'enemy_turn' ? '🛡️ Enemy Turn' : phase === 'victory' ? '🏆 Victory!' : phase === 'defeat' ? '💀 Defeated' : ''}
        </span>
      </div>

      {/* Battlefield */}
      <div className="combat-battlefield">
        {/* Player */}
        <div className={`combat-entity combat-player ${!player?.isAlive ? 'fallen' : ''}`}>
          <div className="combat-entity-name">{player?.name}</div>
          <div className="status-bar bar-health" style={{ width: 120 }}>
            <div className="status-bar-fill" style={{ width: `${(player?.hp / player?.maxHp) * 100}%` }} />
          </div>
          <span className="combat-hp-text">{player?.hp}/{player?.maxHp}</span>
          <span className="combat-se-text">SE: {player?.se}</span>
        </div>

        <div className="combat-vs">VS</div>

        {/* Enemies */}
        <div className="combat-enemies">
          {combatState.participants.filter(p => p.type === 'enemy').map(enemy => (
            <div key={enemy.id} className={`combat-entity combat-enemy ${!enemy.isAlive ? 'fallen' : ''}`}>
              <div className="combat-entity-name">{enemy.name}</div>
              <div className="status-bar bar-corruption" style={{ width: 100 }}>
                <div className="status-bar-fill" style={{ width: `${(enemy.hp / enemy.maxHp) * 100}%` }} />
              </div>
              <span className="combat-hp-text">{enemy.hp}/{enemy.maxHp}</span>
              {!enemy.isAlive && <span className="combat-fallen-badge">Defeated</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Battle Log */}
      <div className="combat-log">
        {lastLog.map((entry, i) => (
          <p key={i} className={`combat-log-entry ${entry.includes('CRITICAL') ? 'crit' : ''} ${entry.includes('defeated') || entry.includes('fallen') ? 'kill' : ''}`}>
            {entry}
          </p>
        ))}
      </div>

      {/* Battle Description */}
      {actions?.battleDescription && phase === 'player_turn' && (
        <p className="combat-battle-desc">{actions.battleDescription}</p>
      )}

      {/* Actions */}
      {phase === 'player_turn' && actions?.actions && (
        <div className="combat-actions">
          {actions.actions.map(action => (
            <button
              key={action.id}
              className={`combat-action-btn risk-${action.riskLevel || 'safe'}`}
              onClick={() => handleAction(action.id)}
              disabled={animating}
            >
              <span className="combat-action-text">{action.text}</span>
              {action.seCost > 0 && <span className="combat-action-cost">SE: {action.seCost}</span>}
            </button>
          ))}
        </div>
      )}

      {/* Victory / Defeat Screen */}
      {phase === 'victory' && (
        <div className="combat-result combat-victory">
          <h3>✦ Victory ✦</h3>
          <p>The spiritual realm acknowledges your strength.</p>
        </div>
      )}
      {phase === 'defeat' && (
        <div className="combat-result combat-defeat">
          <h3>You have fallen...</h3>
          <p>Your spirit endures. You will rise again.</p>
        </div>
      )}
    </div>
  );
}
