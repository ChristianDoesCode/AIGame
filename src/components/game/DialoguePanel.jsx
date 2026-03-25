/* ═══════════════════════════════════════════════════════════ */
/* DIALOGUE PANEL — NPC conversation with BIS mood aura      */
/* ═══════════════════════════════════════════════════════════ */

import { useState, useCallback } from 'react';
import { useGame } from '../../context/GameContext';
import { geminiJsonCall, selectModel } from '../../services/geminiService';
import './DialoguePanel.css';

const MOOD_COLORS = {
  Welcoming: 'var(--accent-gold)',
  Cautious: 'var(--accent-info)',
  Hostile: 'var(--accent-danger)',
  Fearful: '#9e9e9e',
  Devoted: 'var(--accent-pure)',
  Mentoring: 'var(--accent-success)',
  default: 'var(--accent-ethereal)',
};

export default function DialoguePanel() {
  const { state, dispatch } = useGame();
  const npc = state.dialogueNpc;
  const [messages, setMessages] = useState([
    { speaker: npc?.name || 'NPC', text: npc?.greeting || `"Greetings, ${state.player?.name || 'traveler'}."`, type: 'npc' }
  ]);
  const [options, setOptions] = useState([
    { id: 'd1', text: `"Tell me about yourself."` },
    { id: 'd2', text: `"What do you know about the corruption?"` },
    { id: 'd3', text: `"I should go."` },
  ]);
  const [processing, setProcessing] = useState(false);

  const handleOption = useCallback(async (optionId) => {
    if (processing) return;
    const option = options.find(o => o.id === optionId);
    if (!option) return;

    // Add player message
    setMessages(prev => [...prev, { speaker: state.player?.name || 'You', text: option.text, type: 'player' }]);
    setProcessing(true);

    // End conversation
    if (option.text.includes('should go') || option.text.includes('Farewell')) {
      setTimeout(() => dispatch({ type: 'SET_DIALOGUE', payload: null }), 500);
      return;
    }

    try {
      const result = await geminiJsonCall({
        apiKey: state.apiKey,
        model: selectModel('standard'),
        systemPrompt: `You are ${npc?.name || 'an NPC'}, ${npc?.role || 'a being in the spiritual realm'}. Personality: ${JSON.stringify(npc?.personality || {})}. Your current disposition toward the player is: ${npc?.bis?.adaptation?.behaviorTowardPlayer || 'neutral'}. Speech pattern: ${npc?.personality?.speechPattern || 'normal'}. Stay in character. Be immersive. Never break the fourth wall.`,
        userPrompt: `The player (${state.player?.name}) says: ${option.text}

Previous conversation: ${messages.slice(-4).map(m => `${m.speaker}: ${m.text}`).join('\n')}

Respond in character and offer 2-3 new dialogue options. Return JSON:
{
  "response": "Your in-character response (2-4 sentences)",
  "mood": "current emotional state",
  "options": [
    {"id": "d1", "text": "Player option 1"},
    {"id": "d2", "text": "Player option 2"},
    {"id": "d3", "text": "\"Farewell.\""}
  ]
}`,
        temperature: 0.85,
        maxTokens: 800,
      });

      setMessages(prev => [...prev, { speaker: npc?.name || 'NPC', text: result.response, type: 'npc' }]);
      setOptions(result.options || [{ id: 'end', text: '"Farewell."' }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        speaker: npc?.name || 'NPC',
        text: '"I... my thoughts escape me for a moment. What were you saying?"',
        type: 'npc'
      }]);
      setOptions([{ id: 'end', text: '"Farewell."' }]);
    }

    setProcessing(false);
  }, [state, npc, messages, options, processing, dispatch]);

  const moodColor = MOOD_COLORS[npc?.bis?.adaptation?.behaviorTowardPlayer] || MOOD_COLORS.default;

  return (
    <div className="dialogue-panel">
      {/* NPC Info */}
      <div className="dialogue-npc-info">
        <div className="dialogue-portrait-frame" style={{ boxShadow: `0 0 20px ${moodColor}40` }}>
          {npc?.portraitImageData ? (
            <img src={npc.portraitImageData} alt={npc.name} className="dialogue-portrait" />
          ) : (
            <div className="dialogue-portrait-placeholder">{npc?.name?.[0] || '?'}</div>
          )}
          <div className="dialogue-mood-ring" style={{ borderColor: moodColor }} />
        </div>
        <div className="dialogue-npc-details">
          <span className="dialogue-npc-name">{npc?.name || 'Unknown'}</span>
          <span className="dialogue-npc-role">{npc?.role || ''}</span>
        </div>
      </div>

      {/* Conversation */}
      <div className="dialogue-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`dialogue-message dialogue-${msg.type}`}>
            <span className="dialogue-speaker">{msg.speaker}</span>
            <p className="dialogue-text">{msg.text}</p>
          </div>
        ))}
        {processing && (
          <div className="dialogue-thinking">
            <span className="loading-text">{npc?.name} is thinking...</span>
          </div>
        )}
      </div>

      {/* Options */}
      {!processing && options.length > 0 && (
        <div className="dialogue-options">
          {options.map(opt => (
            <button key={opt.id} className="dialogue-option" onClick={() => handleOption(opt.id)}>
              {opt.text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
