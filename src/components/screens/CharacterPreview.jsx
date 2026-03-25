/* ═══════════════════════════════════════════════════════════ */
/* CHARACTER PREVIEW — Live-updating avatar for Creator      */
/* ═══════════════════════════════════════════════════════════ */

import { useMemo } from 'react';
import './CharacterPreview.css';

// Body silhouette shapes mapped to bodyType
const BODY_SCALE = { Lean: 0.85, Athletic: 0.95, Average: 1, Broad: 1.15 };

// Hair geometry varies by style
const HAIR_GEOMETRY = {
  'Short Cropped': { top: -3, height: 16, sideWidth: 0, overflow: false },
  'Long Flowing': { top: -5, height: 18, sideWidth: 10, overflow: true, extraLength: 40 },
  'Braided': { top: -4, height: 17, sideWidth: 4, overflow: true, extraLength: 24 },
  'Tied Back': { top: -4, height: 17, sideWidth: 0, overflow: false, ponytail: true },
  'Wild & Untamed': { top: -8, height: 22, sideWidth: 12, overflow: true },
  'Shaved': { top: -1, height: 6, sideWidth: 0, overflow: false },
  'Curly': { top: -6, height: 20, sideWidth: 6, overflow: false },
  'Wavy': { top: -5, height: 18, sideWidth: 6, overflow: true, extraLength: 20 },
};

// Face outline styles
const FACE_RADIUS = {
  Oval: '50%', Angular: '4px', Round: '50%',
  Square: '6px', Heart: '50% 50% 30% 30%', Long: '40%',
};

export default function CharacterPreview({ name, gender, bodyType, skinTone, hairStyle, hairColor, faceShape, eyeColor, features, corruption = 0, portrait }) {
  const scale = BODY_SCALE[bodyType] || 1;
  const hair = HAIR_GEOMETRY[hairStyle] || HAIR_GEOMETRY['Short Cropped'];
  const faceRadius = FACE_RADIUS[faceShape] || '50%';
  const skinHex = skinTone?.hex || '#D4A574';
  const hairHex = hairColor?.hex || '#3a2a1a';
  const eyeHex = eyeColor?.hex || '#2980B9';
  const corruptGlow = corruption > 30 ? `0 0 ${corruption / 3}px rgba(156, 39, 176, ${corruption / 100})` : '';
  const auraColor = corruption > 50
    ? 'rgba(156, 39, 176, 0.25)'
    : corruption > 20
      ? 'rgba(123, 104, 238, 0.2)'
      : 'rgba(212, 168, 67, 0.2)';

  const featureSet = useMemo(() => new Set(features || []), [features]);

  const hasContent = name || gender || bodyType || skinTone || hairStyle;

  return (
    <div className="char-preview" aria-label="Character Preview">
      <h3 className="char-preview-title">Your Reflection</h3>

      {/* Avatar container */}
      <div className="char-preview-avatar-wrap">
        {/* Portal mirror frame */}
        <div className="char-preview-mirror">
          <div className="char-preview-mirror-glow" style={{ background: `radial-gradient(ellipse, ${auraColor}, transparent 70%)` }} />

          {portrait ? (
            /* If portrait is generated, show it instead of CSS avatar */
            <img src={portrait} alt="Character portrait" className="char-preview-portrait-img" />
          ) : hasContent ? (
            /* CSS Avatar */
            <div className="char-avatar" style={{ '--avatar-scale': scale }}>
              {/* Aura */}
              <div className="char-aura" style={{ boxShadow: `0 0 30px ${auraColor}, ${corruptGlow || '0 0 0 transparent'}` }} />

              {/* Hair (behind head for long styles) */}
              {hair.overflow && (
                <div className="char-hair-back" style={{
                  background: hairHex,
                  height: `${hair.extraLength || 30}px`,
                  width: `${44 + (hair.sideWidth * 2)}px`,
                  left: `calc(50% - ${22 + hair.sideWidth}px)`,
                }} />
              )}
              {hair.ponytail && (
                <div className="char-ponytail" style={{ background: hairHex }} />
              )}

              {/* Head */}
              <div className="char-head" style={{ background: skinHex, borderRadius: faceRadius }}>
                {/* Hair (top) */}
                <div className="char-hair-top" style={{
                  background: hairHex,
                  top: `${hair.top}px`,
                  height: `${hair.height}px`,
                  left: `${-hair.sideWidth}px`,
                  right: `${-hair.sideWidth}px`,
                }} />

                {/* Face */}
                <div className="char-face">
                  {/* Eyebrows */}
                  <div className="char-eyebrows">
                    <div className="char-eyebrow" style={{ background: hairHex }} />
                    <div className="char-eyebrow" style={{ background: hairHex }} />
                  </div>

                  {/* Eyes */}
                  <div className="char-eyes">
                    <div className="char-eye-socket">
                      <div className="char-eye-white">
                        <div className="char-eye-iris" style={{ background: eyeHex }}>
                          <div className="char-eye-pupil" />
                          <div className="char-eye-shine" />
                        </div>
                      </div>
                    </div>
                    <div className="char-eye-socket">
                      <div className="char-eye-white">
                        <div className="char-eye-iris" style={{
                          background: featureSet.has('Heterochromia') ? 'var(--accent-gold)' : eyeHex,
                        }}>
                          <div className="char-eye-pupil" />
                          <div className="char-eye-shine" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Nose */}
                  <div className="char-nose" />

                  {/* Mouth */}
                  <div className="char-mouth" />
                </div>

                {/* Feature overlays */}
                {featureSet.has('Scar') && <div className="char-scar" />}
                {featureSet.has('Freckles') && <div className="char-freckles" />}
                {featureSet.has('Beauty mark') && <div className="char-beauty-mark" />}
                {featureSet.has('Tattoo') && <div className="char-tattoo" />}
                {featureSet.has('Piercing') && <div className="char-piercing" />}
              </div>

              {/* Neck */}
              <div className="char-neck" style={{ background: skinHex }} />

              {/* Body */}
              <div className="char-body">
                <div className="char-shoulders" />
                <div className="char-torso" />
              </div>
            </div>
          ) : (
            /* Empty placeholder */
            <div className="char-preview-empty">
              <div className="char-preview-silhouette">?</div>
              <p>Your form will appear as you make choices...</p>
            </div>
          )}
        </div>
      </div>

      {/* Info summary */}
      <div className="char-preview-info">
        {name && <div className="char-preview-name">{name}</div>}
        {gender && <div className="char-preview-detail">{gender}</div>}

        {/* Appearance tags */}
        <div className="char-preview-tags">
          {bodyType && <span className="char-tag">{bodyType}</span>}
          {skinTone && <span className="char-tag">{skinTone.name}</span>}
          {hairStyle && <span className="char-tag">{hairStyle}</span>}
          {hairColor && <span className="char-tag" style={{ borderColor: hairColor.hex }}>{hairColor.name}</span>}
          {faceShape && <span className="char-tag">{faceShape} face</span>}
          {eyeColor && <span className="char-tag" style={{ borderColor: eyeColor.hex }}>{eyeColor.name} eyes</span>}
          {features?.filter(f => f !== 'None').map(f => (
            <span key={f} className="char-tag char-tag-feature">{f}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
