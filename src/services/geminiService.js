/* ═══════════════════════════════════════════════════════════ */
/* GEMINI API SERVICE — Model Routing, Text, Image, Analysis */
/* ═══════════════════════════════════════════════════════════ */

const MODELS = {
  DIRECTOR: 'gemini-3.1-pro-preview',
  WORKHORSE: 'gemini-3-flash-preview',
  VISUALIZER: 'gemini-3.1-flash-image-preview',
};

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

// Rate limiting queue
let lastCallTime = 0;
const MIN_SPACING_MS = 100;

async function rateLimitedFetch(url, options) {
  const now = Date.now();
  const elapsed = now - lastCallTime;
  if (elapsed < MIN_SPACING_MS) {
    await new Promise(r => setTimeout(r, MIN_SPACING_MS - elapsed));
  }
  lastCallTime = Date.now();
  return fetch(url, options);
}

// ─── MODEL SELECTION ───
export function selectModel(taskType, storyWeight = 0, isVisual = false) {
  if (isVisual) return MODELS.VISUALIZER;
  if (storyWeight >= 7) return MODELS.DIRECTOR;
  const proTasks = [
    'pivotal_choice', 'act_transition', 'boss_encounter', 'ending',
    'story_audit', 'deep_npc_dialogue', 'npc_psychology_eval',
    'character_creation_backstory'
  ];
  if (proTasks.includes(taskType)) return MODELS.DIRECTOR;
  return MODELS.WORKHORSE;
}

// ─── TEXT GENERATION ───
export async function geminiCall({ apiKey, model, systemPrompt, userPrompt, temperature, maxTokens, responseFormat }) {
  const selectedModel = model || MODELS.WORKHORSE;
  const modelsToTry = selectedModel !== MODELS.WORKHORSE
    ? [selectedModel, MODELS.WORKHORSE]  // Fallback to flash if pro fails
    : [selectedModel];

  let lastError = null;

  for (const currentModel of modelsToTry) {
    let response;
    const body = {
      contents: [{ parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: temperature ?? 0.8,
        maxOutputTokens: maxTokens ?? 2048,
      },
    };
    if (systemPrompt) {
      body.system_instruction = { parts: [{ text: systemPrompt }] };
    }
    if (responseFormat) {
      body.generationConfig.responseMimeType = responseFormat;
    }

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        response = await rateLimitedFetch(
          `${API_BASE}/${currentModel}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }
        );

        // If server error, handle based on type
        if (response.status === 503) {
          // 503 = model unavailable, immediately try fallback
          console.warn(`Model ${currentModel} unavailable (503), skipping to fallback...`);
          lastError = new Error(`Model ${currentModel} unavailable (503)`);
          break; // Try next model immediately
        }
        if (response.status >= 500 || response.status === 429) {
          console.warn(`Model ${currentModel} returned ${response.status}, retrying...`);
          if (attempt < 2) {
            await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 1000));
            continue;
          }
          lastError = new Error(`Model ${currentModel} error (${response.status})`);
          break; // Try next model
        }

        const data = await response.json();
        if (data.error) {
          if (attempt < 2) {
            await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 1000));
            continue;
          }
          lastError = new Error(`Gemini API Error: ${data.error.message}`);
          break; // Try next model
        }
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
          if (attempt < 2) continue;
          lastError = new Error('Empty response from Gemini API');
          break; // Try next model
        }
        if (currentModel !== selectedModel) {
          console.info(`Successfully fell back to ${currentModel}`);
        }
        return text;
      } catch (err) {
        lastError = err;
        if (attempt === 2) break; // Try next model
        await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 1000));
      }
    }
  }

  throw lastError || new Error('All models failed');
}

// ─── JSON GENERATION (with parsing) ───
export async function geminiJsonCall({ apiKey, model, systemPrompt, userPrompt, temperature, maxTokens }) {
  const raw = await geminiCall({
    apiKey, model, systemPrompt, userPrompt, temperature, maxTokens,
    responseFormat: 'application/json',
  });
  try {
    return JSON.parse(raw.replace(/```json|```/g, '').trim());
  } catch (e) {
    // Try to extract JSON from text
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Failed to parse JSON from API response');
  }
}

// ─── IMAGE GENERATION ───
export async function geminiImageCall({ apiKey, prompt, referenceImage, aspectRatio }) {
  const parts = [{ text: prompt }];
  if (referenceImage) {
    const base64 = referenceImage.replace(/^data:image\/\w+;base64,/, '');
    parts.unshift({
      inlineData: { mimeType: 'image/png', data: base64 }
    });
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await rateLimitedFetch(
        `${API_BASE}/${MODELS.VISUALIZER}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              responseModalities: ['TEXT', 'IMAGE'],
              temperature: 0.7,
            },
          }),
        }
      );
      const data = await response.json();
      if (data.error) {
        if (attempt < 2) {
          await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 1000));
          continue;
        }
        throw new Error(`Image API Error: ${data.error.message}`);
      }
      // Find the image part in the response
      const candidateParts = data.candidates?.[0]?.content?.parts || [];
      const imagePart = candidateParts.find(p => p.inlineData?.mimeType?.startsWith('image/'));
      if (!imagePart) {
        if (attempt < 2) continue;
        throw new Error('No image returned from API');
      }
      const mime = imagePart.inlineData.mimeType || 'image/png';
      return `data:${mime};base64,${imagePart.inlineData.data}`;
    } catch (err) {
      if (attempt === 2) throw err;
      await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 1000));
    }
  }
}

// ─── IMAGE ANALYSIS (for VSAP/SVIP validation) ───
export async function geminiAnalyzeImage({ apiKey, imageBase64, analysisPrompt }) {
  const base64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await rateLimitedFetch(
        `${API_BASE}/${MODELS.WORKHORSE}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                { inlineData: { mimeType: 'image/png', data: base64 } },
                { text: analysisPrompt }
              ]
            }],
            generationConfig: {
              responseMimeType: 'application/json',
              maxOutputTokens: 1024,
            },
          }),
        }
      );
      const data = await response.json();
      if (data.error) {
        if (attempt < 2) {
          await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 1000));
          continue;
        }
        throw new Error(`Analysis API Error: ${data.error.message}`);
      }
      const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
      return JSON.parse(raw.replace(/```json|```/g, '').trim());
    } catch (e) {
      if (attempt === 2) {
        return { allPassed: false, checks: {}, corrections: 'Analysis returned invalid response — regenerate.' };
      }
      await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 1000));
    }
  }
}

// ─── API KEY VALIDATION ───
export async function validateApiKey(apiKey) {
  try {
    const response = await fetch(
      `${API_BASE}/${MODELS.WORKHORSE}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Respond with just the word: connected' }] }],
          generationConfig: { maxOutputTokens: 10 },
        }),
      }
    );
    const data = await response.json();
    if (data.error) return { valid: false, error: data.error.message };
    return { valid: true };
  } catch (err) {
    return { valid: false, error: `Network error: ${err.message}` };
  }
}

export { MODELS };
