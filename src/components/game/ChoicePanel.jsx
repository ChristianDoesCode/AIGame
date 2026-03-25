/* ═══════════════════════════════════════════════════════════ */
/* CHOICE PANEL — Styled choice cards with risk indicators   */
/* ═══════════════════════════════════════════════════════════ */

import './ChoicePanel.css';

const RISK_CLASSES = { safe: 'risk-safe', moderate: 'risk-moderate', dangerous: 'risk-dangerous' };
const TYPE_ICONS = {
  dialogue: '💬', combat: '⚔️', exploration: '🔍', stealth: '🌙',
  perception: '👁️', creative: '✨', default: '◆'
};

export default function ChoicePanel({ choices = [], onChoice, disabled }) {
  if (!choices.length) return null;

  return (
    <div className="choice-panel">
      <div className="choice-panel-border" />
      <div className="choice-grid">
        {choices.map(choice => (
          <button
            key={choice.id}
            className={`choice-card ${RISK_CLASSES[choice.riskLevel] || ''}`}
            onClick={() => onChoice(choice.id)}
            disabled={disabled}
            id={`choice-${choice.id}`}
          >
            <span className="choice-icon">
              {TYPE_ICONS[choice.type] || TYPE_ICONS.default}
            </span>
            <span className="choice-text">{choice.text}</span>
            {choice.riskLevel === 'dangerous' && (
              <span className="choice-risk-badge">⚠</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
