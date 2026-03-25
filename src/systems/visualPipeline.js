/* ═══════════════════════════════════════════════════════════ */
/* VISUAL PIPELINE — 7-Layer Prompt + Sprite Generation      */
/* ═══════════════════════════════════════════════════════════ */

import { geminiImageCall, geminiJsonCall, selectModel } from '../services/geminiService.js';
import { runVSAP, vsapWithRetry, getPlaceholderGradient } from './analysisSystem.js';

// ─── CHARACTER VISUAL DESCRIPTOR (CVD) ───
export function buildCVD(player) {
  return {
    name: player.name,
    gender: player.gender,
    bodyType: player.bodyType || 'average',
    skinColor: player.skinTone || player.skinColor || '#c8a882',
    hairColor: player.hairColor || '#3a2a1a',
    hairStyle: player.hairStyle || 'flowing',
    eyeColor: player.eyeColor || '#5a8aba',
    clothingStyle: player.clothingStyle || 'spiritual robes',
    soulClass: player.soulClass || 'Wandering Spirit',
    corruption: player.corruption || 0,
    distinguishingFeatures: player.distinguishingFeatures || [],
    equipment: {
      weapon: player.weapon?.name,
      armor: player.chest?.name || player.armor?.name,
      cloak: player.cloak?.name,
      accessories: [player.accessory1?.name, player.accessory2?.name].filter(Boolean),
    },
  };
}

// ─── 7-LAYER PROMPT SYSTEM ───
function buildLayeredPrompt(layers) {
  const {
    subject,          // Layer 1: What to depict
    artStyle,         // Layer 2: Art direction
    dimensionStyle,   // Layer 3: Dimension-specific aesthetics
    corruption,       // Layer 4: Corruption level visual
    mood,             // Layer 5: Emotional tone
    lighting,         // Layer 6: Lighting conditions
    camera,           // Layer 7: Composition/camera
  } = layers;

  const corruptionDesc =
    corruption > 70 ? 'heavily corrupted, dark tendrils, warped reality, violet-black miasma'
    : corruption > 40 ? 'partially corrupted, subtle dark veins, uneasy atmosphere'
    : corruption > 15 ? 'faint corruption hints, slight discoloration at edges'
    : 'pristine, pure, untouched by corruption';

  const parts = [
    subject,
    `Art style: ${artStyle || 'digital painting, fantasy illustration, high detail'}`,
    dimensionStyle ? `Setting aesthetic: ${dimensionStyle}` : '',
    `Corruption level: ${corruptionDesc}`,
    mood ? `Mood: ${mood}` : '',
    lighting ? `Lighting: ${lighting}` : 'Lighting: ethereal ambient glow with volumetric rays',
    camera ? `Composition: ${camera}` : 'Composition: cinematic wide shot',
    'No text, no watermarks, no UI elements. Game asset.',
  ].filter(Boolean);

  return parts.join('. ');
}

// ─── SCENE ART GENERATION ───
export async function generateSceneArt({ apiKey, location, mood, corruption = 0, dimensionStyle = null }) {
  const prompt = buildLayeredPrompt({
    subject: `Fantasy landscape scene: ${location.name}. ${location.description || ''}`,
    artStyle: 'digital painting, fantasy concept art, rich detail, 16:9 aspect ratio',
    dimensionStyle: dimensionStyle || 'ethereal spiritual realm, floating islands, glowing wisps',
    corruption,
    mood: mood || location.atmosphere || 'mysterious',
    lighting: corruption > 50 ? 'ominous purple-red glow, deep shadows' : 'golden ethereal light, soft volumetric rays',
    camera: 'wide establishing shot, scenic vista, depth of field',
  });

  try {
    const imageData = await geminiImageCall({ apiKey, prompt });
    return { imageData, prompt, success: true };
  } catch (err) {
    console.warn('Scene art generation failed:', err);
    return { imageData: null, gradient: getPlaceholderGradient(corruption), success: false };
  }
}

// ─── PORTRAIT GENERATION ───
export async function generatePortrait({ apiKey, cvd, mood = 'neutral', corruption = 0 }) {
  const equipDesc = [cvd.equipment?.weapon, cvd.equipment?.armor, cvd.equipment?.cloak]
    .filter(Boolean).join(', ');

  const prompt = buildLayeredPrompt({
    subject: `Portrait of ${cvd.name}, a ${cvd.gender || 'figure'} with ${cvd.skinColor} skin, ${cvd.hairColor} ${cvd.hairStyle} hair, ${cvd.eyeColor} eyes. ${cvd.soulClass}. Wearing ${cvd.clothingStyle}${equipDesc ? `, equipped with ${equipDesc}` : ''}.`,
    artStyle: 'digital portrait painting, RPG character art, detailed face, bust shot',
    corruption,
    mood,
    lighting: 'soft rim lighting with ethereal glow',
    camera: 'portrait bust shot, slightly angled, looking at viewer',
  });

  try {
    const imageData = await geminiImageCall({ apiKey, prompt });
    return { imageData, prompt, success: true };
  } catch (err) {
    return { imageData: null, success: false };
  }
}

// ─── NPC PORTRAIT ───
export async function generateNPCPortrait({ apiKey, npc, mood = 'neutral' }) {
  const prompt = buildLayeredPrompt({
    subject: `Portrait of ${npc.name}, ${npc.role || 'NPC'}. ${npc.appearance || 'A mysterious spiritual being.'}`,
    artStyle: 'digital portrait painting, RPG NPC art, expressive face',
    corruption: npc.corruption || 0,
    mood: mood || npc.bis?.emotions?.currentMood || 'neutral',
    lighting: 'ambient side lighting',
    camera: 'portrait bust shot',
  });

  try {
    const imageData = await geminiImageCall({ apiKey, prompt });
    return { imageData, success: true };
  } catch (err) {
    return { imageData: null, success: false };
  }
}

// ─── ITEM ICON GENERATION ───
export async function generateItemIcon({ apiKey, item }) {
  const prompt = buildLayeredPrompt({
    subject: `RPG item icon: ${item.name}. ${item.description || ''}. Rarity: ${item.rarity}. Material: ${item.material || 'unknown'}.`,
    artStyle: 'game item icon, detailed, centered on dark background, slight glow effect',
    corruption: item.isCorrupted ? 60 : 0,
    camera: 'centered, icon composition, square format',
  });

  try {
    const imageData = await geminiImageCall({ apiKey, prompt });
    return { imageData, success: true };
  } catch (err) {
    return { imageData: null, success: false };
  }
}

// ─── ENEMY ART ───
export async function generateEnemyArt({ apiKey, enemy, corruption = 0 }) {
  const prompt = buildLayeredPrompt({
    subject: `Fantasy creature: ${enemy.name}. ${enemy.description || enemy.species || 'A menacing spiritual entity.'}. Element: ${enemy.element || 'none'}.`,
    artStyle: 'fantasy creature design, RPG bestiary art, menacing pose',
    corruption,
    mood: 'threatening',
    lighting: 'dramatic, high contrast, rim light',
    camera: 'full body shot, action pose',
  });

  try {
    const imageData = await geminiImageCall({ apiKey, prompt });
    return { imageData, success: true };
  } catch (err) {
    return { imageData: null, success: false };
  }
}

// ─── SPRITE GENERATION (SVIP — 4-Phase) ───

/**
 * Phase 1: Generate base sprite sheet (idle + walk frames)
 */
export async function generateSpriteSheet({ apiKey, cvd }) {
  const prompt = `Pixel art sprite sheet for RPG character: ${cvd.name}. ${cvd.gender}, ${cvd.hairColor} hair, ${cvd.clothingStyle}. Soul class: ${cvd.soulClass}.
Layout: 4x4 grid. Row 1: idle animation (4 frames). Row 2: walk right (4 frames). Row 3: walk left (4 frames, mirrored). Row 4: action pose (4 frames).
Style: 32x32 pixel art, fantasy RPG, transparent background, clean pixel edges.
No text. Game asset sprite sheet.`;

  try {
    const imageData = await geminiImageCall({ apiKey, prompt });
    return { imageData, success: true, frameCount: 16, cols: 4, rows: 4 };
  } catch (err) {
    return { imageData: null, success: false };
  }
}

/**
 * Phase 2: Validate sprite with VSAP
 */
export async function validateSprite({ apiKey, spriteData, cvd }) {
  if (!spriteData) return { passed: false, reason: 'No sprite data' };

  const result = await runVSAP({
    apiKey,
    imageBase64: spriteData,
    visualType: 'sprite',
    expectedDescription: `Pixel art sprite sheet of ${cvd.name}, ${cvd.soulClass}`,
    tier: 'standard',
  });

  return result;
}

/**
 * CSS-based sprite fallback (always works, no API needed)
 */
export function generateCSSSprite(cvd) {
  const skinTone = cvd.skinColor || '#c8a882';
  const hairColor = cvd.hairColor || '#3a2a1a';
  const clothingColor = cvd.corruption > 50 ? '#3a1a3a' : '#2a3a6a';
  const glowColor = cvd.corruption > 50 ? 'rgba(180, 60, 180, 0.4)' : 'rgba(212, 168, 67, 0.4)';

  return {
    type: 'css_sprite',
    skinTone,
    hairColor,
    clothingColor,
    glowColor,
    soulClass: cvd.soulClass,
    css: `
      .sprite-${cvd.name?.replace(/\s/g, '-')?.toLowerCase()} {
        width: 48px; height: 64px; position: relative;
        image-rendering: pixelated;
      }
      .sprite-${cvd.name?.replace(/\s/g, '-')?.toLowerCase()} .head {
        width: 20px; height: 20px; border-radius: 50%;
        background: ${skinTone}; position: absolute; top: 0; left: 14px;
        box-shadow: 0 0 8px ${glowColor};
      }
      .sprite-${cvd.name?.replace(/\s/g, '-')?.toLowerCase()} .hair {
        width: 24px; height: 12px; border-radius: 12px 12px 0 0;
        background: ${hairColor}; position: absolute; top: -2px; left: 12px;
      }
      .sprite-${cvd.name?.replace(/\s/g, '-')?.toLowerCase()} .body {
        width: 24px; height: 28px; position: absolute; top: 18px; left: 12px;
        background: ${clothingColor}; border-radius: 4px;
        box-shadow: inset 0 -4px 8px rgba(0,0,0,0.3);
      }
      .sprite-${cvd.name?.replace(/\s/g, '-')?.toLowerCase()} .legs {
        width: 20px; height: 16px; position: absolute; top: 44px; left: 14px;
        background: ${clothingColor}; border-radius: 0 0 4px 4px;
      }
    `,
  };
}

// ─── SPRITE ANIMATOR ───
export class SpriteAnimator {
  constructor(spriteSheetUrl, frameWidth = 32, frameHeight = 32, cols = 4) {
    this.spriteSheet = spriteSheetUrl;
    this.frameWidth = frameWidth;
    this.frameHeight = frameHeight;
    this.cols = cols;
    this.currentFrame = 0;
    this.currentRow = 0;
    this.frameRate = 8;
    this.timer = null;
    this.onFrame = null;
  }

  play(row = 0, loop = true) {
    this.currentRow = row;
    this.currentFrame = 0;
    this.stop();
    this.timer = setInterval(() => {
      this.currentFrame = (this.currentFrame + 1) % this.cols;
      if (this.onFrame) {
        this.onFrame({
          frame: this.currentFrame,
          row: this.currentRow,
          offsetX: -this.currentFrame * this.frameWidth,
          offsetY: -this.currentRow * this.frameHeight,
        });
      }
      if (!loop && this.currentFrame === this.cols - 1) this.stop();
    }, 1000 / this.frameRate);
  }

  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }

  setAnimation(name) {
    const rows = { idle: 0, walk_right: 1, walk_left: 2, action: 3 };
    this.play(rows[name] ?? 0);
  }

  destroy() { this.stop(); }
}

export { buildLayeredPrompt };
