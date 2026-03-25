/* ═══════════════════════════════════════════════════════════ */
/* PARTICLE SYSTEM — Ambient floating particles              */
/* ═══════════════════════════════════════════════════════════ */

import { useEffect, useRef } from 'react';

export default function ParticleField({ type = 'golden', count = 30 }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const particles = [];

    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = `particle ${type}`;

      const size = 2 + Math.random() * 4;
      const startX = Math.random() * 100;
      const startY = 60 + Math.random() * 40;
      const dx = (Math.random() - 0.5) * 150;
      const dy = -(100 + Math.random() * 300);
      const duration = 6 + Math.random() * 10;
      const delay = Math.random() * duration;

      p.style.cssText = `
        width: ${size}px;
        height: ${size}px;
        left: ${startX}%;
        top: ${startY}%;
        --dx: ${dx}px;
        --dy: ${dy}px;
        animation-duration: ${duration}s;
        animation-delay: -${delay}s;
      `;

      container.appendChild(p);
      particles.push(p);
    }

    return () => {
      particles.forEach(p => p.remove());
    };
  }, [type, count]);

  return <div ref={containerRef} className="particle-container" />;
}
