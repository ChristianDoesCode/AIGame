/* ═══════════════════════════════════════════════════════════ */
/* NARRATIVE PANEL — Story text with typewriter + scene art  */
/* ═══════════════════════════════════════════════════════════ */

import { useState, useEffect, useRef } from 'react';
import './NarrativePanel.css';

export default function NarrativePanel({ beat, sceneArt, processing }) {
  const [displayedText, setDisplayedText] = useState('');
  const [typewriterDone, setTypewriterDone] = useState(false);
  const scrollRef = useRef(null);
  const prevBeatId = useRef(null);

  useEffect(() => {
    if (!beat?.description || beat.id === prevBeatId.current) return;
    prevBeatId.current = beat.id;

    setDisplayedText('');
    setTypewriterDone(false);
    let i = 0;
    const text = beat.description;

    const interval = setInterval(() => {
      setDisplayedText(text.slice(0, i + 1));
      i++;
      if (i >= text.length) {
        clearInterval(interval);
        setTypewriterDone(true);
      }
    }, 18);

    return () => clearInterval(interval);
  }, [beat?.id, beat?.description]);

  // Auto-scroll as text appears
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [displayedText]);

  const skipTypewriter = () => {
    if (!typewriterDone && beat?.description) {
      setDisplayedText(beat.description);
      setTypewriterDone(true);
    }
  };

  return (
    <div className="narrative-panel" ref={scrollRef} onClick={skipTypewriter}>

      {/* Location Badge */}
      {beat?.location && (
        <div className="narrative-location">
          <span className="narrative-location-icon">◆</span>
          {beat.location}
        </div>
      )}

      {/* Story Text */}
      <div className="narrative-text-area">
        <p className="narrative-text">{displayedText}</p>
        {!typewriterDone && <span className="narrative-cursor">▌</span>}
      </div>

      {/* Processing indicator */}
      {processing && (
        <div className="narrative-processing">
          <div className="loading-spinner" style={{ width: 20, height: 20 }} />
          <span className="loading-text">The realm shifts around you...</span>
        </div>
      )}
    </div>
  );
}
