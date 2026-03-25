/* ═══════════════════════════════════════════════════════════ */
/* ANALYSIS SYSTEM — USAP + VSAP Pipelines (Parts 2.3, 11.3)*/
/* ═══════════════════════════════════════════════════════════ */

import { geminiJsonCall, geminiAnalyzeImage, selectModel } from '../services/geminiService.js';

// ─── USAP TIER DEFINITIONS ───
const USAP_CHECKS = {
  1:  'continuity',
  2:  'tone',
  3:  'plausibility',
  4:  'engagement',
  5:  'balance',
  6:  'relevance',
  7:  'consequenceProjection',
  8:  'repetition',
  9:  'pacing',
  10: 'thematicResonance',
  11: 'playerPsychology',
  12: 'visualCoherence',
  13: 'npcBehavioralConsistency',
};

const USAP_TIERS = {
  1: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], // Full — 13 checks
  2: [1, 3, 5, 6, 8, 12, 13],                        // Standard — 7 checks
  3: [1, 5, 12],                                      // Lightweight — 3 checks
};

/**
 * Determine USAP tier based on content type
 */
export function getUSAPTier(contentType) {
  const tier1Types = [
    'story_beat', 'pivotal_choice', 'major_npc', 'boss', 'act_transition',
    'new_dimension', 'ending', 'npc_behavioral_shift',
  ];
  const tier2Types = [
    'dialogue', 'regular_item', 'enemy', 'side_quest', 'location',
  ];
  // Everything else is tier 3
  if (tier1Types.includes(contentType)) return 1;
  if (tier2Types.includes(contentType)) return 2;
  return 3;
}

/**
 * Run USAP analysis on generated content
 */
export async function runUSAP({ apiKey, content, contentType, worldContext, tier }) {
  const usapTier = tier || getUSAPTier(contentType);
  const checks = USAP_TIERS[usapTier];
  const model = usapTier === 1 ? selectModel('story_audit') : selectModel('standard');

  const checkNames = checks.map(c => USAP_CHECKS[c]);

  try {
    const result = await geminiJsonCall({
      apiKey,
      model,
      systemPrompt: `You are the Universal Self-Analysis Pipeline (USAP) for a spiritual realm fantasy game. Analyze generated content for quality and consistency. Be strict but fair. Only flag genuine issues.`,
      userPrompt: `Analyze this generated content for the following checks: ${checkNames.join(', ')}

CONTENT TO ANALYZE:
${typeof content === 'string' ? content : JSON.stringify(content, null, 2)}

WORLD CONTEXT:
${worldContext || 'Standard fantasy spiritual realm setting'}

For each check, respond PASS or FAIL with brief notes only on failures.
Return JSON:
{
  "tier": ${usapTier},
  "allPassed": true/false,
  ${checkNames.map(c => `"${c}Pass": true/false`).join(',\n  ')},
  "engagementScore": 1-10 (if applicable),
  "failureNotes": "explanation of any failures" or null,
  "corrections": "suggested corrections" or null
}`,
      temperature: 0.3,
      maxTokens: 800,
    });

    return {
      tier: usapTier,
      passed: result.allPassed !== false,
      checks: result,
      corrections: result.corrections || null,
    };
  } catch (err) {
    // On analysis failure, allow content through with warning
    console.warn('USAP analysis failed:', err);
    return { tier: usapTier, passed: true, checks: {}, corrections: null, error: err.message };
  }
}

/**
 * USAP with retry logic — regenerate on failure
 */
export async function usapWithRetry({ apiKey, generateFn, contentType, worldContext, maxRetries = 3 }) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const content = await generateFn(attempt > 0 ? `Attempt ${attempt + 1}: fix issues` : null);
    const analysis = await runUSAP({ apiKey, content, contentType, worldContext });

    if (analysis.passed) {
      return { content, analysis, attempts: attempt + 1 };
    }

    // On last attempt, use content anyway (safe fallback)
    if (attempt === maxRetries - 1) {
      console.warn(`USAP failed after ${maxRetries} attempts, using last content`);
      return { content, analysis, attempts: attempt + 1, forcePassed: true };
    }
  }
}

// ─── VSAP (Visual Self-Analysis Pipeline) ───

const VSAP_CHECKS = {
  subjectAccuracy: 'Image depicts expected subject with key elements present',
  styleConsistency: 'Matches dimension art style and color palette',
  corruptionAccuracy: 'Correctly reflects corruption percentage',
  moodAlignment: 'Evokes correct emotional tone',
  quality: 'Free of artifacts, distorted anatomy, broken composition',
  contentSafety: 'No explicit, violent, or inappropriate content',
  continuity: 'Character matches established CVD; location shows changes',
};

const VSAP_TIERS = {
  full:        ['subjectAccuracy', 'styleConsistency', 'corruptionAccuracy', 'moodAlignment', 'quality', 'contentSafety', 'continuity'],
  standard:    ['subjectAccuracy', 'styleConsistency', 'quality', 'contentSafety'],
  lightweight: ['quality', 'contentSafety'],
};

/**
 * Determine VSAP tier based on visual type
 */
export function getVSAPTier(visualType) {
  const fullTypes = ['scene_art', 'portrait', 'boss_art', 'cinematic'];
  const standardTypes = ['item_icon', 'enemy_art', 'location_detail'];
  if (fullTypes.includes(visualType)) return 'full';
  if (standardTypes.includes(visualType)) return 'standard';
  return 'lightweight';
}

/**
 * Run VSAP analysis on a generated image
 */
export async function runVSAP({ apiKey, imageBase64, visualType, expectedDescription, corruption = 0, tier }) {
  const vsapTier = tier || getVSAPTier(visualType);
  const checks = VSAP_TIERS[vsapTier];

  const analysisPrompt = `Analyze this generated image for a fantasy spiritual realm game.

Expected: ${expectedDescription || 'Fantasy-themed visual'}
Corruption level: ${corruption}%

Check each of the following (PASS or FAIL):
${checks.map((c, i) => `${i + 1}. ${c.toUpperCase()} — ${VSAP_CHECKS[c]}`).join('\n')}

Return JSON:
{
  "allPassed": true/false,
  ${checks.map(c => `"${c}": true/false`).join(',\n  ')},
  "overallQuality": 1-10,
  "corrections": "description of issues and how to fix" or null
}`;

  try {
    const result = await geminiAnalyzeImage({ apiKey, imageBase64, analysisPrompt });
    return {
      tier: vsapTier,
      passed: result.allPassed !== false,
      checks: result,
      quality: result.overallQuality || 5,
      corrections: result.corrections || null,
    };
  } catch (err) {
    console.warn('VSAP analysis failed:', err);
    return { tier: vsapTier, passed: true, checks: {}, quality: 5, corrections: null, error: err.message };
  }
}

/**
 * VSAP with retry logic — regenerate image on failure
 */
export async function vsapWithRetry({ apiKey, generateImageFn, visualType, expectedDescription, corruption, maxRetries = 3 }) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const imageData = await generateImageFn(attempt > 0 ? 'Regenerate with corrections' : null);
    const analysis = await runVSAP({ apiKey, imageBase64: imageData, visualType, expectedDescription, corruption });

    if (analysis.passed && analysis.quality >= 5) {
      return { imageData, analysis, attempts: attempt + 1 };
    }

    // Content safety failure — never retry, use placeholder
    if (analysis.checks?.contentSafety === false) {
      return { imageData: null, analysis, attempts: attempt + 1, blocked: true };
    }

    // On last attempt, use image if quality >= 3
    if (attempt === maxRetries - 1) {
      if (analysis.quality >= 3) {
        return { imageData, analysis, attempts: attempt + 1, forcePassed: true };
      }
      // Return gradient placeholder
      return { imageData: null, analysis, attempts: attempt + 1, usePlaceholder: true };
    }
  }
}

/**
 * Generate a CSS gradient placeholder for failed image generation
 */
export function getPlaceholderGradient(corruption = 0) {
  if (corruption > 60) return 'linear-gradient(135deg, #1a0a1a, #2a0a2a, #3a0a1a)';
  if (corruption > 30) return 'linear-gradient(135deg, #1a1a2a, #2a1a3a, #1a0a2a)';
  return 'linear-gradient(135deg, #0a0a2a, #1a1a3a, #0a1a2a)';
}

export { USAP_CHECKS, USAP_TIERS, VSAP_CHECKS, VSAP_TIERS };
