/* ═══════════════════════════════════════════════════════════ */
/* MUSIC SERVICE — ElevenLabs AI Music Generation            */
/* ═══════════════════════════════════════════════════════════ */

const ELEVENLABS_BASE = 'https://api.elevenlabs.io/v1';

/**
 * Generate a music track using ElevenLabs Music API.
 * Returns an audio URL (blob URL) that can be played with <audio> or Web Audio API.
 */
export async function generateMusicTrack({ apiKey, prompt, durationSeconds = 60 }) {
  if (!apiKey) throw new Error('ElevenLabs API key required');

  const response = await fetch(`${ELEVENLABS_BASE}/music/generate`, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt,
      duration_seconds: Math.min(durationSeconds, 300), // Max 5 min
      output_format: 'mp3_44100_128',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(`ElevenLabs Music API error (${response.status}): ${errorText}`);
  }

  // Response is the audio file directly
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}

/**
 * Build a mood-aware music prompt for the game's current state
 */
export function buildMusicPrompt(gameState) {
  const corruption = gameState?.player?.corruption || 0;
  const inCombat = gameState?.combatActive;
  const tension = gameState?.globalTension || 10;
  const act = gameState?.currentAct || 1;
  const mood = gameState?.currentBeat?.emotionalTone || 'mysterious';

  if (inCombat) {
    return corruption > 50
      ? 'Dark orchestral battle music with dissonant strings, heavy percussion, and ominous choir. Fast tempo, intense and menacing. Fantasy RPG boss fight atmosphere with corrupted, distorted undertones.'
      : 'Epic orchestral battle music with driving percussion, brass fanfares, and intense strings. Fast-paced and heroic. Fantasy RPG combat score, dynamic and energizing.';
  }

  if (tension > 60) {
    return 'Tense atmospheric music with low drones, subtle percussion, and eerie strings. Building suspense. Dark fantasy ambience, foreboding and unsettling. Slow tempo.';
  }

  const corruptionDescriptor =
    corruption > 60 ? 'dark, corrupted, distorted tones, dissonant harmonies, minor key'
    : corruption > 30 ? 'uneasy atmosphere, occasional dissonance mixed with beauty, shifting tonality'
    : 'pristine, ethereal, luminous tones, major key with mystical quality';

  const moodMap = {
    mysterious: 'mysterious and contemplative, with floating melodies',
    somber: 'melancholic and reflective, with gentle piano and soft strings',
    wonder: 'awe-inspiring and grand, with swelling orchestral arrangements',
    danger: 'ominous and threatening, with low brass and tremolo strings',
    relief: 'peaceful and relieved, with warm harmonies and gentle instrumentation',
    uncertainty: 'ambiguous and searching, with wandering melodies',
    hope: 'uplifting and hopeful, with bright instrumentation and ascending phrases',
    dread: 'deeply unsettling, with dark ambient textures and dissonant choir',
  };

  const moodDesc = moodMap[mood] || moodMap.mysterious;

  return `Ambient fantasy RPG exploration music. ${moodDesc}. ${corruptionDescriptor}. Atmospheric, immersive, instrumental only. Suitable for a spiritual realm adventure game. Loopable, no sudden endings. Medium tempo.`;
}

/**
 * Mood categories for pre-generating a set of tracks
 */
export const MUSIC_MOODS = {
  exploration: 'Ethereal ambient exploration music with soft pads, gentle arpeggios, and floating flute melodies. Fantasy RPG overworld theme. Mysterious, beautiful, contemplative. Instrumental only.',
  combat: 'Intense orchestral battle music with driving percussion, urgent strings, and brass. Fantasy RPG combat theme. Fast-paced, epic, heroic. Instrumental only.',
  corrupt: 'Dark ambient music with distorted textures, ominous drones, and unsettling string harmonics. Corrupted realm atmosphere. Creepy, menacing. Instrumental only.',
  peaceful: 'Peaceful ambient music with acoustic guitar, soft piano, and nature-inspired pads. Fantasy RPG sanctuary or town theme. Warm, safe, inviting. Instrumental only.',
  cinematic: 'Grand cinematic orchestral music with choir, sweeping strings, and powerful brass. Fantasy RPG story moment. Emotional, dramatic, awe-inspiring. Instrumental only.',
  somber: 'Melancholic ambient music with solo cello, soft piano, and reverb-heavy pads. Fantasy RPG sad moment. Reflective, heartfelt, bittersweet. Instrumental only.',
  tension: 'Suspenseful ambient music with low drones, subtle heartbeat rhythm, and eerie whispers. Fantasy RPG danger approaching. Tense, foreboding. Instrumental only.',
  victory: 'Triumphant orchestral fanfare with bright brass, celebratory percussion, and joyful strings. Fantasy RPG victory theme. Uplifting, rewarding. Instrumental only.',
};
