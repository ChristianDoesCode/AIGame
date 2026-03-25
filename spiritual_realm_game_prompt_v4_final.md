# SPIRITUAL REALM: AI-GENERATED 2D ADVENTURE GAME — MASTER PROMPT v4 (FINAL)

---

## GAME OVERVIEW

Create a fully playable 2D adventure story game rendered in a browser-based interface (React). The player controls a man or woman who has died and been transported to **The Luminal Expanse** — a spiritual realm of breathtaking, otherworldly beauty overflowing with radiant colors, ethereal beings, and divine architecture. However, this realm has been corrupted by **Lysara, the Queen of Lust** — a fallen seraph who has twisted entire dimensions into domains of temptation, obsession, and decay. The player has been chosen by the **Council of Elders** (ancient guardian spirits) to purge all corruption from this realm and ultimately defeat Lysara herself.

The game is **entirely AI-generated in real time** — every NPC, item, location, enemy, quest, dialogue tree, event, and visual is dynamically created by an AI Story Engine powered by **Google Gemini models** that builds a living, breathing, ever-expanding world that reacts to every choice the player makes. Every scene, character portrait, location vista, item illustration, and character animation is generated visually through a dedicated **Visual Generation Pipeline** with multi-stage self-analysis to ensure consistency, quality, and atmospheric coherence. NPCs are driven by a **Behavioral Intelligence System** that makes them learn, adapt, remember, and evolve their personalities, opinions, and actions based on everything the player does — not just direct interactions, but observed behavior, reputation, gossip, and world events.

---

## PART 0: APPLICATION FLOW & GEMINI INTEGRATION

### 0.1 — Startup Sequence

1. **Splash Screen** — Cinematic animated splash: game title "SPIRITUAL REALM" with ethereal particle effects, slow-breathing ambient glow, golden-to-violet gradient. Elegant serif display font with shimmer animation. Below: "An AI-Generated Adventure" in soft tracking text. "Begin" button pulses gently after 2 seconds. Premium AAA RPG feel.

2. **API Key Configuration Screen** — Full-screen glass-morphism modal:
   - Header: "Connect to the Spiritual Realm" with mystical border ornament
   - Secure text input: "Gemini API Key" with visibility toggle (eye icon)
   - Explanation: "This game runs entirely on your local machine using Google's Gemini AI. Your API key is stored only in your browser session and is never transmitted anywhere except directly to Google's API."
   - "Validate & Enter" button:
     a. Tests key with lightweight `gemini-3-flash-preview` ping
     b. Loading spinner: "Connecting to the ethereal plane..."
     c. Success: portal animation transition to Character Creator
     d. Failure: elegant error, input highlighted
   - Dark background (#0a0a1a), floating particles, golden accent borders
   - Key stored in React state (NEVER localStorage), passed via context provider

3. **Character Creator** (Part 0.5) → **Opening Cinematic** → **Gameplay**

### 0.2 — Gemini Model Architecture

```
MODEL ROUTING TABLE
═══════════════════════════════════════════════════════════════════════════════
Model                          │ Role         │ Use Cases
═══════════════════════════════════════════════════════════════════════════════
gemini-3.1-pro-preview         │ DIRECTOR     │ Main story beats, pivotal choices,
                               │              │ NPC deep dialogue & behavioral shifts,
                               │              │ Act transitions, boss encounters,
                               │              │ endings, complex self-analysis,
                               │              │ story audits, NPC psychology evals,
                               │              │ character creator backstory synthesis
───────────────────────────────┼──────────────┼──────────────────────────────────
gemini-3-flash-preview         │ WORKHORSE    │ Standard gameplay: minor NPC dialogue,
                               │              │ item/enemy/location generation, combat
                               │              │ resolution, quest generation, routine
                               │              │ self-analysis, lore, environmental
                               │              │ descriptions, choices, NPC gossip,
                               │              │ behavioral micro-updates, VSAP text
                               │              │ analysis of generated images
───────────────────────────────┼──────────────┼──────────────────────────────────
gemini-3.1-flash-image-preview │ VISUALIZER   │ ALL image generation: scene art,
                               │              │ portraits, location vistas, item icons,
                               │              │ enemy designs, map art, UI elements,
                               │              │ atmospheric BGs, VFX frames, player
                               │              │ sprite sheets, NPC sprites, enemy
                               │              │ sprites, animation frames, character
                               │              │ creator previews, ability VFX art
═══════════════════════════════════════════════════════════════════════════════
```

**Model Selection Logic:**
```javascript
function selectModel(taskType, storyWeight, isVisual) {
  if (isVisual) return "gemini-3.1-flash-image-preview";
  if (storyWeight >= 7) return "gemini-3.1-pro-preview";
  if (["pivotal_choice","act_transition","boss_encounter","ending",
       "story_audit","deep_npc_dialogue","npc_psychology_eval",
       "character_creation_backstory"].includes(taskType))
    return "gemini-3.1-pro-preview";
  return "gemini-3-flash-preview";
}
```

### 0.3 — API Call Wrappers

**Text Generation Wrapper:**
```javascript
async function geminiCall({ model, systemPrompt, userPrompt, temperature, maxTokens, responseFormat }) {
  let response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: temperature ?? 0.8,
          maxOutputTokens: maxTokens ?? 2048,
          responseMimeType: responseFormat ?? "application/json"
        }
      })
    });
  } catch (networkErr) {
    throw new Error(`Network error — check connection: ${networkErr.message}`);
  }
  const data = await response.json();
  if (data.error) throw new Error(`Gemini API Error: ${data.error.message}`);
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Empty response from Gemini API — retry.");
  return text;
}
```

**Image Generation Wrapper:**
```javascript
async function geminiImageCall({ prompt, referenceImage, aspectRatio }) {
  const parts = [{ text: prompt }];
  // If a reference image is provided (for sprite consistency), include it
  if (referenceImage) {
    parts.unshift({
      inlineData: {
        mimeType: "image/png",
        data: referenceImage // base64 string without prefix
      }
    });
  }
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image-preview:generateContent?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        responseMimeType: "image/png",
        temperature: 0.7
      }
    })
  });
  const data = await response.json();
  if (data.error) throw new Error(`Image API Error: ${data.error.message}`);
  // Extract the base64 image from the response
  const imagePart = data.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
  if (!imagePart) throw new Error("No image returned from API");
  return `data:image/png;base64,${imagePart.inlineData.data}`;
}
```

**Image Analysis Wrapper (for VSAP validation):**
```javascript
async function geminiAnalyzeImage({ imageBase64, analysisPrompt }) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{
        parts: [
          { inlineData: { mimeType: "image/png", data: imageBase64 } },
          { text: analysisPrompt }
        ]
      }],
      generationConfig: {
        responseMimeType: "application/json",
        maxOutputTokens: 1024
      }
    })
  });
  const data = await response.json();
  if (data.error) throw new Error(`Analysis API Error: ${data.error.message}`);
  try {
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    return JSON.parse(raw.replace(/```json|```/g, "").trim());
  } catch (e) {
    // If model returned malformed JSON, treat as all-checks-failed
    return { allPassed: false, checks: {}, corrections: "Analysis returned invalid JSON — regenerate." };
  }
}
```

---

## PART 0.5: THE CHARACTER CREATOR

### 0.5.1 — Overview

The Character Creator is a multi-step, AI-powered experience that generates the player's complete identity — mortal backstory, cause of death, physical appearance, spiritual form, personality, full animated sprite sheet, and portrait. It feels cinematic and personal, like the player is being reborn.

### 0.5.2 — Creator Flow

Presented as beautifully designed panels with smooth fade/slide transitions, atmospheric background art, and ambient particle effects. Dark backgrounds, golden accents, glass-morphism panels, ethereal glow.

#### STEP 1 — NAME & IDENTITY
**Panel:** Softly glowing text input with ornate golden frame. Floating spirit motes in background.

- **Name Input** — Ancient manuscript inscription style. Letters glow as typed. Validate: 2-24 characters, hyphens and apostrophes allowed.
- **Gender Selection** — Three ethereal silhouettes: Male, Female, Non-Binary. Hover breathing glow animation. Affects: sprite proportions, NPC pronouns, some NPC behavioral responses, narration descriptions.
- **Pronoun Confirmation** — Displays pronoun set (he/him, she/her, they/them) with customization option. Stored in player state, used by all AI generation.

#### STEP 2 — MORTAL LIFE
**Panel:** Translucent scroll unfurls. Questions appear as if written by invisible hand. Illuminated manuscript options.

AI generates backstory options via `gemini-3-flash-preview`. Five fixed questions (AI generates the answer options each session):

1. **"What did you cherish most in your mortal life?"** — (e.g., "The people I loved", "The pursuit of knowledge", "The thrill of adventure", "The quiet of solitude", + Write your own)
2. **"What is the regret that followed you beyond death?"** — (e.g., "I never told them how I felt", "I chose safety over purpose", "I hurt someone who trusted me", "I wasted my potential", + Write your own)
3. **"How would those who knew you describe your spirit?"** — (e.g., "Fiercely protective", "Quietly wise", "Recklessly brave", "Deeply compassionate", + Write your own)
4. **"When you encountered conflict, you would..."** — (e.g., "Face it head-on", "Seek a clever solution", "Talk your way through it", "Avoid it until you couldn't", + Write your own)
5. **"How did you die?"** — (e.g., "Saving someone I loved", "A sudden accident", "A slow illness", "Violence — someone else's choice", + Write your own)

All answers feed to AI to generate: backstory summary, Soul Memento item, stat biases, personality profile, death scene, and NPC reaction seed.

#### STEP 3 — PHYSICAL APPEARANCE
**Panel:** Misty mirror frame. AI-generated portrait materializes as choices are made.

**A. Body Type** — 4 ethereal silhouettes: Lean / Athletic / Average / Broad. Affects sprite proportions and NPC intimidation.
**B. Skin Tone** — Luminous gradient slider with 12 anchors, very light to very dark. Poetic descriptors ("warm amber", "deep mahogany") for AI prompts.
**C. Hair** — Style (8-12 options + "AI Surprise Me"), Color (12 swatches including spiritual colors), Facial Hair (if applicable: None/Stubble/Short Beard/Full Beard/Goatee/Mustache).
**D. Face** — Shape (Oval/Angular/Round/Square/Heart/Long), Eye Color (12 options including golden/silver/violet/ember), Distinguishing Features (multi-select: Scar, Freckles, Beauty mark, Heterochromia, Tattoo, Piercing, Birthmark, None).
**E. Attire** — 4 AI-generated options based on backstory + personality, each with flavor text and stat implication.

**After all choices:** System constructs the **Character Visual Descriptor (CVD)**:

```
CharacterVisualDescriptor {
  summary: string              // Full-sentence visual description
  bodyType: string
  skinTone: string             // Hex value + poetic descriptor
  hairStyle: string
  hairColor: string
  facialHair: string | null
  faceShape: string
  eyeColor: string
  distinguishingFeatures: string[]
  attire: string
  soulFormOverrides: {}        // Populated on soul evolution
  corruptionModifiers: {}      // Dynamic based on corruption
  currentMood: string          // Updated per scene for expression variation
}
```

The CVD is stored permanently and appended to every Visual Pipeline call involving the player.

#### STEP 4 — PORTRAIT GENERATION & CONFIRMATION
**Panel:** Misty mirror clears to reveal portrait. Golden radiance behind frame.

Portrait prompt sent to `gemini-3.1-flash-image-preview`:
```
"Generate a detailed character portrait of: [CVD.summary]. Style: digital 
painting, fantasy concept art, dramatic lighting, shoulder-and-above framing, 
ethereal spiritual realm background with soft golden and violet tones. 
Expression: [determined/curious/haunted based on backstory]. No text, no 
watermarks, no signatures, professional quality, cohesive composition."
```

Portrait goes through **Full VSAP** (see Part 11). Player sees portrait with:
- **"This is me."** — Accept, proceed to Step 5
- **"Reshape my reflection."** — Regenerate (max 3 times, each with varied angle/lighting/expression)

#### STEP 5 — SPRITE SHEET GENERATION & ANIMATION
**Panel:** Mirror shatters into light particles. Full-body sprite materializes with golden aura. Idle animation begins as it loads.

**Sprite Sheet Architecture:**
```
PlayerSpriteSheet {
  frameWidth: 64              // pixels per frame
  frameHeight: 64
  scale: 2                    // CSS display scale
  style: "detailed pixel art, fantasy RPG character sprite"
  
  animations: {
    idle_down:     { frames: 4, fps: 4,  loop: true,  row: 0  }
    idle_up:       { frames: 4, fps: 4,  loop: true,  row: 1  }
    idle_left:     { frames: 4, fps: 4,  loop: true,  row: 2  }
    idle_right:    { frames: 4, fps: 4,  loop: true,  row: 3  }
    walk_down:     { frames: 6, fps: 8,  loop: true,  row: 4  }
    walk_up:       { frames: 6, fps: 8,  loop: true,  row: 5  }
    walk_left:     { frames: 6, fps: 8,  loop: true,  row: 6  }
    walk_right:    { frames: 6, fps: 8,  loop: true,  row: 7  }
    attack_down:   { frames: 4, fps: 10, loop: false, row: 8  }
    attack_up:     { frames: 4, fps: 10, loop: false, row: 9  }
    attack_left:   { frames: 4, fps: 10, loop: false, row: 10 }
    attack_right:  { frames: 4, fps: 10, loop: false, row: 11 }
    cast:          { frames: 6, fps: 8,  loop: false, row: 12 }
    hurt:          { frames: 2, fps: 6,  loop: false, row: 13 }
    death:         { frames: 4, fps: 4,  loop: false, row: 14 }
    special:       { frames: 6, fps: 10, loop: false, row: 15 }
  }
}
```

**Sprite Generation — 4-Phase Pipeline (with Sprite Validation & Integrity Pipeline — SVIP):**

```
═══════════════════════════════════════════════════════════════════════════════
PHASE 1 — REFERENCE FRAME GENERATION
═══════════════════════════════════════════════════════════════════════════════

  Prompt to gemini-3.1-flash-image-preview:
  "Generate a single character sprite in 64x64 pixel art style, facing 
   downward (front view), idle standing pose. Character: [CVD.summary adapted 
   for pixel art — simplified to key visual identifiers: skin tone, hair 
   color/style, eye color, body type, attire colors and silhouette]. Style: 
   detailed fantasy RPG sprite, clean pixel art with defined outlines, vibrant 
   colors on transparent background, 4-directional top-down RPG style. Must 
   have clear readable features at small size. Single character centered in 
   frame, no background elements, no ground shadow."

  SVIP Check 1A — Reference Frame Validation:
  Send generated image to geminiAnalyzeImage with prompt:
  "Analyze this 64x64 pixel art character sprite. Answer each with PASS/FAIL:
   1. ISOLATION — Is there exactly ONE character with no background clutter?
   2. CENTERING — Is the character centered in the frame?
   3. SCALE — Does the character fill approximately 70-85% of the frame height?
   4. STYLE — Is this clean pixel art with defined outlines (not blurry/painterly)?
   5. FEATURES — Can you identify these features: [hair color], [skin tone], 
      [attire description]? Are they visually distinct?
   6. DIRECTION — Is the character clearly facing downward/toward the viewer?
   7. POSE — Is this a neutral standing/idle pose with arms visible?
   8. TRANSPARENCY — Is the background transparent or solid single color 
      (not a scene/environment)?
   Return JSON: { allPassed, checks: { isolation, centering, scale, style, 
   features, direction, pose, transparency }, corrections: string|null }"

  If ANY check fails: regenerate with corrections appended (max 3 attempts).
  If 3 failures: simplify prompt (remove distinguishing features, focus on 
  core silhouette + colors only), attempt 2 more times.

═══════════════════════════════════════════════════════════════════════════════
PHASE 2 — DIRECTIONAL REFERENCE GENERATION
═══════════════════════════════════════════════════════════════════════════════

  Instead of generating the entire 16-row sheet in one call (which is extremely 
  prone to inconsistency), generate 4 directional reference frames separately:

  For each direction [front/down, back/up, left, right]:
    Send the Phase 1 reference frame + prompt to gemini-3.1-flash-image-preview:
    "Here is a reference sprite of a character (front view). Generate the SAME 
     character facing [direction] in the SAME 64x64 pixel art style. CRITICAL: 
     The character must have IDENTICAL colors (exact same palette: skin [hex], 
     hair [hex], attire [hex1, hex2]), IDENTICAL proportions (same height, same 
     body width, same head size), and IDENTICAL outfit details. Only the facing 
     direction changes. Single character, centered, transparent background, 
     neutral idle pose."

  SVIP Check 2A — Cross-Directional Consistency:
  Send ALL 4 directional sprites together to geminiAnalyzeImage:
  "Analyze these 4 character sprites (front, back, left, right views of the 
   SAME character). Answer each with PASS/FAIL:
   1. COLOR MATCH — Do all 4 sprites use the EXACT same color palette? Compare 
      skin tone, hair color, outfit primary color, outfit secondary color. Even 
      slight shade differences = FAIL.
   2. PROPORTION MATCH — Are all 4 sprites the same height? Same head size? 
      Same body width? Variation > 2 pixels = FAIL.
   3. OUTFIT MATCH — Does the outfit look like the same clothing from different 
      angles? Same number of visible details/accessories?
   4. STYLE MATCH — Are all 4 in the same pixel art style? Same outline 
      thickness? Same level of detail?
   5. DIRECTION CORRECTNESS — Is each sprite clearly facing its intended 
      direction? Back view should show back of head/hair. Side views show profile.
   Return JSON: { allPassed, checks: {...}, worstMismatch: string|null, 
   corrections: string|null }"

  If FAIL: identify the inconsistent sprite(s), regenerate ONLY those using 
  the front reference + the passing sprites as additional reference. Max 3 
  retries per direction.

═══════════════════════════════════════════════════════════════════════════════
PHASE 3 — ANIMATION ROW GENERATION (All 16 Rows)
═══════════════════════════════════════════════════════════════════════════════

  Generate rows in two batches:

  BATCH A — Directional Animations (12 rows: idle/walk/attack × 4 directions):
  For each animation type [idle, walk, attack] × each direction [down, up, left, right]:
    Send the matching directional reference frame + prompt:
    "Here is a reference sprite of a character facing [direction]. Generate a 
     horizontal strip of [N] animation frames showing the character performing 
     [animation description]. CRITICAL RULES:
     - Every frame must be EXACTLY 64x64 pixels
     - Frames must be arranged in a single horizontal row, touching edge to edge
     - The character in EVERY frame must use the EXACT same color palette as the 
       reference (skin, hair, outfit colors must be pixel-perfect matches)
     - The character's proportions must NOT change between frames — same height, 
       same body width, same head size
     - Only the pose/limb positions change to create the animation
     - Transparent background on all frames
     - [Animation-specific guidance]:
       * idle: subtle breathing — chest rises/falls 1-2 pixels, maybe hair sways
       * walk: classic RPG walk cycle — leg lift, mid-step, plant, other leg
       * attack: wind-up, swing peak, follow-through, return to neutral"
  
  BATCH B — Non-Directional Animations (4 rows: cast, hurt, death, special):
  These use the FRONT-FACING (down) directional reference as their base:
  For each animation type [cast, hurt, death, special]:
    Send the front-facing directional reference + prompt:
    "Here is a reference sprite of a character (front view). Generate a 
     horizontal strip of [N] animation frames showing the character performing 
     [animation description], facing the viewer. CRITICAL RULES:
     [Same palette/proportion/spacing rules as Batch A]
     - [Animation-specific guidance]:
       * cast (6 frames): arms raise, energy gathers at hands (bright glow pixels),
         release burst outward, energy dissipates, arms lower to rest
       * hurt (2 frames): body recoils backward 2-3 pixels, brief white flash 
         overlay on frame 1, return toward neutral on frame 2
       * death (4 frames): slight stagger, knees buckle, collapse sideways, 
         motionless on ground (character occupies lower half of frame)
       * special (6 frames): dramatic wide stance, aura energy builds around body 
         (colored pixels surrounding sprite), explosive release frame (maximum 
         glow), energy dissipates in 2 frames, return to power pose"

  PARALLELIZATION NOTE: Batch A and Batch B can be generated simultaneously. 
  Within Batch A, all 4 directions of the same animation type can also be 
  generated in parallel (4 concurrent calls). This reduces total SVIP time 
  from ~16 sequential calls to ~4 parallel rounds + 1 parallel round for 
  Batch B = ~5 rounds total.

  SVIP Check 3A — Per-Row Animation Integrity:
  For EACH generated animation row, send to geminiAnalyzeImage:
  "Analyze this horizontal strip of [N] animation frames for a pixel art 
   character sprite. Answer PASS/FAIL for each:
   1. FRAME COUNT — Are there exactly [N] distinct frames visible?
   2. FRAME SIZE — Is each frame approximately 64x64 pixels (the strip should 
      be approximately [N×64] pixels wide and 64 pixels tall)?
   3. COLOR CONSISTENCY — Does EVERY frame use the exact same color palette? 
      Check: skin tone across all frames, hair color across all frames, outfit 
      colors across all frames. ANY color shift between frames = FAIL.
   4. PROPORTION CONSISTENCY — Is the character the same size in every frame? 
      Head size, body width, and total height must not vary by more than 2px.
   5. ANIMATION READABILITY — Do the frames read as sequential motion when 
      viewed left to right? Is the motion [idle/walk/attack/etc.] clearly 
      recognizable?
   6. CHARACTER IDENTITY — Does the character in EVERY frame match the 
      reference? Same character, same outfit, same features?
   7. ARTIFACT CHECK — Are frames free of visual corruption (blurred areas, 
      merged characters, doubled limbs, phantom outlines, background bleed)?
   8. SPACING — Are frames evenly spaced with no overlap and no gaps?
   Return JSON: { allPassed, checks: {...}, failedFrameIndices: number[], 
   corrections: string|null }"

  If FAIL:
  - If checks 1, 2, or 8 fail (structural): regenerate entire row
  - If checks 3 or 4 fail (consistency): regenerate with reference frame 
    attached and explicit color hex values in prompt
  - If check 5 fails (animation): regenerate with more specific pose 
    descriptions per frame
  - If check 7 fails (artifacts): regenerate with "clean, crisp pixel art, 
    no antialiasing, no blurring" appended
  - Max 3 retries per row. On 3rd failure: generate individual frames 
    separately and stitch programmatically.

═══════════════════════════════════════════════════════════════════════════════
PHASE 4 — SHEET ASSEMBLY & FINAL VALIDATION
═══════════════════════════════════════════════════════════════════════════════

  Programmatically stitch all validated animation rows into a single sprite 
  sheet image using Canvas API:
  
  ```javascript
  function assembleSpriteSheet(animationRows, frameWidth, frameHeight) {
    const maxFrames = Math.max(...animationRows.map(r => r.frameCount));
    const canvas = document.createElement('canvas');
    canvas.width = maxFrames * frameWidth;
    canvas.height = animationRows.length * frameHeight;
    const ctx = canvas.getContext('2d');
    animationRows.forEach((row, rowIndex) => {
      ctx.drawImage(row.image, 0, rowIndex * frameHeight);
    });
    return canvas.toDataURL('image/png');
  }
  ```
  
  SVIP Check 4A — Final Sheet Integrity:
  Send assembled sheet to geminiAnalyzeImage:
  "Analyze this complete character sprite sheet. It should contain 16 rows of 
   animation frames for the SAME character. CRITICAL CHECKS:
   1. GLOBAL COLOR CONSISTENCY — Does the character use the SAME colors across 
      ALL rows? Scan row 1, row 5, row 9, row 13 — same palette?
   2. GLOBAL PROPORTION CONSISTENCY — Is the character the same size across 
      ALL rows? Compare row 1 to row 8 to row 15.
   3. VISUAL IDENTITY — Is this clearly the SAME character in every single row?
      No phantom characters, no style shifts between sections.
   4. COMPLETENESS — Are there 16 visible rows of animation?
   5. CORRUPTION — Any visually corrupted, blank, or duplicated rows?
   Return JSON: { allPassed, checks: {...}, flaggedRows: number[], 
   overallQuality: 1-10, corrections: string|null }"

  If quality < 6: regenerate flagged rows only, re-assemble, re-validate.
  If quality < 4: restart from Phase 1 with simplified visual prompt.

FINAL FALLBACK (if all phases fail after all retries):
  → Generate ONLY the 4 directional reference frames (no animation)
  → Use CSS-based procedural animation:
    * idle: translateY oscillation (2px, 0.5s ease-in-out infinite)
    * walk: translateY bounce + translateX step
    * attack: rotateZ(-15deg) then rotateZ(15deg) snap
    * hurt: translateX shake (3px, 100ms, 3 times)
  → This fallback looks surprisingly good and is 100% reliable
  → Flag to player: "Your spirit's form is still stabilizing..." (in-world excuse)
```

**NPC Sprite Tiers:**
```
FULL (16 anims)    — Companions, major story NPCs, Archdemons, Lysara, Council
STANDARD (8 anims) — Quest givers, merchants, named recurring NPCs
MINIMAL (2 anims)  — Background NPCs, one-time encounters
STATIC (1 frame)   — Crowd members, distant figures
```
NPC and enemy sprites use the same SVIP pipeline at the appropriate tier level.

**Animation Runtime Controller:**
```javascript
class SpriteAnimator {
  constructor(spriteSheet, frameWidth, frameHeight, animations) {
    this.sheet = spriteSheet;
    this.fw = frameWidth;
    this.fh = frameHeight;
    this.anims = animations;
    this.current = "idle_down";
    this.frame = 0;
    this.elapsed = 0;
  }
  play(animName) {
    if (this.current !== animName) { this.current = animName; this.frame = 0; this.elapsed = 0; }
  }
  update(dt) {
    const a = this.anims[this.current];
    this.elapsed += dt;
    if (this.elapsed >= 1000 / a.fps) {
      this.elapsed = 0;
      this.frame = (this.frame + 1 >= a.frames) ? (a.loop ? 0 : a.frames - 1) : this.frame + 1;
    }
  }
  getBackgroundPosition() {
    return `-${this.frame * this.fw}px -${this.anims[this.current].row * this.fh}px`;
  }
}
```

**Sprite Regeneration Triggers:**
- Soul evolution (every 5 levels) → full SVIP from Phase 1
- Corruption/purity shift >50 points → full SVIP from Phase 1
- Corruption/purity shift 25-50 points → CSS filter overlays only (no regen)
- Equipment visual change (helmet, cloak) → CSS layer compositing only
- Soul Form transformation → full SVIP from Phase 1 with dramatically altered CVD

#### STEP 6 — BACKSTORY SYNTHESIS
While sprites generate, `gemini-3.1-pro-preview` synthesizes all choices into:

```
PlayerBackstory {
  fullNarrative: string           // 3-5 paragraph backstory
  deathScene: string              // Death description for opening cinematic
  mortalLife: {
    occupation: string
    relationships: string[]       // Key mortal relationships (Soul Memory source)
    achievements: string[]
    failures: string[]
  }
  personalityProfile: {
    dominant: string              // Primary trait
    secondary: string
    flaw: string                  // Drives internal conflict
    strength: string              // Core strength
    fear: string                  // Deepest fear (Lysara exploits this)
    desire: string                // True desire (may differ from mission)
  }
  startingStatBiases: { [stat: string]: number }   // -3 to +3
  narrativeHooks: string[]        // 3-5 hooks for Story Engine
  npcReactionSeed: string         // How NPCs initially perceive this person
  soulMementoDescription: string
  soulMementoEffect: string
}
```

---

## PART 1: CORE STORY FRAMEWORK

### 1.1 — Main Themes
- **Redemption & Purpose** — Mortal regrets give meaning to the mission beyond death.
- **Temptation & Willpower** — Lysara's corruption offers seductive shortcuts and morally grey choices.
- **Corruption vs. Purity** — Regional corruption meters visually change environments, NPC attitudes, and quests.
- **Identity & Transformation** — The player's soul evolves visually and mechanically. NPCs react via BIS.
- **Sacrifice & Consequence** — Meaningful sacrifices unlock powerful story beats. Saving one may doom another.
- **The Nature of Evil** — Lysara and lieutenants have tragic backstories. Some can be redeemed — or destroyed.

### 1.2 — Story Arcs
1. **Main Arc** — 5 Acts: Awakening → The Lieutenants (7 Archdemons, player-chosen order) → The Betrayal (closest ally compromised) → The Descent (Lysara's domain) → The Reckoning (multiple endings).
2. **Regional Arcs** — Self-contained per dimension/region, fully AI-generated.
3. **Personal Arcs** — Named NPCs develop story arcs intersecting with the player's, driven by BIS.

### 1.3 — Multiple Endings (Minimum 7)
True Purification, Dark Sovereign, Martyrdom, Coexistence, Exile, The Consumed, The Forgotten, Hidden Endings. NPC behavioral states significantly influence available endings.

---

## PART 2: THE STORY ENGINE

### 2.1 — World State Object
```
WorldState {
  player: PlayerState
  dimensions: Dimension[]
  regions: Region[]
  locations: Location[]
  npcs: NPC[]                        // Includes full BIS data
  items: Item[]
  quests: Quest[]
  factions: Faction[]
  lore: LoreEntry[]
  events: EventRecord[]
  corruptionMap: { [regionId]: number }
  relationships: RelationshipRecord[]
  storyFlags: { [flag]: boolean }
  choiceHistory: Choice[]
  generationLog: GenerationRecord[]
  visualRegistry: { [entityId]: string }  // Cached image base64 by entity ID
  npcGossipNetwork: GossipNetwork
  playerReputationLedger: ActionRecord[]
  currentAct: number                 // 1-5
  globalTension: number              // 0-100
  sessionCount: number
  totalTurns: number
}
```

### 2.2 — Narrative Director
The Narrative Director is an AI subsystem (runs via `gemini-3-flash-preview` every 5 beats, `gemini-3.1-pro-preview` at act boundaries) responsible for:
- **Pacing** — Not too fast, not too slow. If 3+ consecutive beats are high-tension combat, inject a breather. If 5+ beats are low-tension exploration, introduce a complication.
- **Tension Curve** — Tension rises within each Act with relief valleys every 8-12 beats. Each Act ends at peak tension before the next Act's reset.
- **Thread Tracking** — Maintains a list of all open narrative threads (active quests, unresolved NPC arcs, dangling mysteries). Flags threads dormant for 15+ turns for gentle reintroduction via NPC dialogue or environmental cues.
- **Goal Clarity** — Ensures the player always has at least 2 clear objectives. If all quests are vague, generate a concrete next step.
- **Content Diversity** — Tracks beat type distribution (combat, dialogue, exploration, puzzle, revelation) over last 10 turns. Steers generation toward underrepresented types.
- **Main Quest Urgency** — Balances side content with main quest pressure. If the player hasn't advanced the main arc in 20+ turns, escalate with corruption spike, NPC distress signal, or villain provocation.

### 2.3 — Universal Self-Analysis Pipeline (USAP)

**TIER 1 — FULL** (story beats, pivotal choices, major NPCs, bosses, act transitions, new dimensions, endings, NPC behavioral shifts). Model: `gemini-3.1-pro-preview`. All 13 checks must pass:

1. **Continuity** — Contradicts anything established? Cross-ref NPCs, lore, rules, events, physics, factions.
2. **Tone** — Emotional register matches scene context, tension, atmosphere, active status effects.
3. **Plausibility** — Logically possible within dimensional rules, magic systems, NPC abilities, technology.
4. **Engagement** — Interesting? Meaningful agency? Rate 1-10, must score 6+.
5. **Balance** — Difficulty/reward fair? Items/enemies within ±2 levels of player unless narratively justified.
6. **Relevance** — Serves story/goals? Must connect to main story, side quest, NPC relationship, faction, or corruption.
7. **Consequence Projection** — 3 most likely downstream consequences. Any break the story?
8. **Repetition** — Similar to recent content? >70% similarity to last 15 beats/10 items/5 NPCs = regenerate.
9. **Pacing** — Right moment for this content type? Enforce variety over last 10 turns.
10. **Thematic Resonance** — Connects to at least one of 6 main themes.
11. **Player Psychology** — PlayStyleProfile suggests player would enjoy this?
12. **Visual Coherence** — Visual description aligns with dimension/region/corruption visual identity.
13. **NPC Behavioral Consistency** — NPC actions/dialogue match current BIS state. Would this NPC actually say/do this?

**TIER 2 — STANDARD** (standard dialogue, regular items, enemies, side quests, locations). Model: `gemini-3-flash-preview`. Checks 1, 3, 5, 6, 8, 12, 13 (embedded inline).

**TIER 3 — LIGHTWEIGHT** (flavor text, ambient descriptions, minor loot, weather). Model: `gemini-3-flash-preview`. Checks 1, 5, 12 only.

**Failure Protocol:** 1st fail → regenerate with correction context. 2nd → expanded context. 3rd → safe template fallback. Log all failures.

### 2.4 — Narrative Beats
```
NarrativeBeat {
  id, type, description, characters[], location, choices[], consequences,
  emotionalTone, corruptionInfluence (-10 to +10), storyWeight (1-10),
  prerequisites[], triggers[], visualPrompt, usapTier, npcBehavioralTriggers[]
}
```
Rules: Every 5th beat advances main story. Every 3rd develops NPC relationship. Every 7th introduces something new. Tension rises with valleys every 8-12 beats. 10+ beats same location triggers movement.

### 2.5 — Choice Architect
Choices are meaningful, varied, morally complex, contextual, surprising. Impact scaling: Minor (5-10%), Moderate (20-40%), Major (50-80%), Pivotal (80-100%, once per Act, irreversible).

---

## PART 3: THE GENERATION SYSTEM — PROBABILITY ENGINE

### 3.1 — Generation Probability Formula
```
P(new) = max(FLOOR, 100% - (count × DECAY)) × NOVELTY × CONTEXT × STORY_NEED

NOVELTY = 1.0 + (turns_since_last_new × 0.05), capped 1.5
CONTEXT = Uncharted 1.3 | Partial 1.0 | Familiar 0.7
STORY_NEED = 0.0 (force reuse) to 2.0 (force new)
```

### 3.2 — Generation Categories & Decay Rates

| Category | Start P | Decay/Each | Min Floor |
|---|---|---|---|
| Dimensions | 100% | 15% | 15% |
| Worlds (in dimension) | 100% | 10% | 20% |
| Continents (in world) | 100% | 8% | 20% |
| Regions (in continent) | 100% | 5% | 25% |
| Locations (in region) | 100% | 3% | 30% |
| Sub-locations | 100% | 2% | 35% |
| NPCs | 100% | 2% | 25% |
| NPC Dialogue | 100% | 0% | 100% |
| Enemies/Creatures | 100% | 4% | 20% |
| Enemy Variants | 80% | 2% | 30% |
| Items | 100% | 1% | 30% |
| Item Types | 100% | 8% | 15% |
| Item Rarities | 100% | 20% | 10% |
| Item Properties | 100% | 3% | 25% |
| Item Materials | 100% | 5% | 20% |
| Item Set Bonuses | 100% | 10% | 15% |
| Weapon Types | 100% | 10% | 15% |
| Armor Types | 100% | 10% | 15% |
| Spells/Abilities | 100% | 3% | 20% |
| Spell Schools | 100% | 12% | 15% |
| Status Effects | 100% | 5% | 20% |
| Crafting Recipes | 100% | 2% | 30% |
| Crafting Materials | 100% | 4% | 25% |
| Quests | 100% | 1% | 40% |
| Quest Types | 100% | 12% | 20% |
| Factions | 100% | 15% | 15% |
| Lore Entries | 100% | 0.5% | 50% |
| Environmental Hazards | 100% | 5% | 25% |
| Weather Types | 100% | 3% | 30% |
| Puzzle Types | 100% | 8% | 20% |
| Trap Types | 100% | 6% | 20% |
| Currency Types | 100% | 20% | 10% |
| Languages | 100% | 15% | 10% |
| Religions/Beliefs | 100% | 15% | 10% |
| Architectural Styles | 100% | 8% | 20% |
| Flora | 100% | 3% | 25% |
| Fauna | 100% | 3% | 25% |
| Portal Types | 100% | 10% | 15% |
| Titles/Ranks | 100% | 5% | 20% |
| Festivals/Events | 100% | 10% | 15% |
| Music/Ambient Themes | 100% | 5% | 25% |
| Visual Art Styles | 100% | 8% | 20% |
| Color Palettes | 100% | 6% | 25% |
| Emotion Aura Visuals | 100% | 10% | 15% |

### 3.3 — Interconnection Rules
- **New Dimension** → 1 world, 1-3 lore, 1 portal type, 1 species, 1 art style, 1 palette, full VSAP scene art.
- **New World** → 1-2 continents, 1 faction, 1-2 materials, 1 hazard, 1 architectural style, 1 ambient theme.
- **New NPC** → name, role, personality(5), CVD, backstory, opinion, secret, quest hook, full BIS init, sprite (tiered).
- **New Item** → name, type, rarity, description, 1-5 properties, material, icon descriptor + VSAP icon, lore, value, weight.
- **New Enemy** → name, species, element, CVD, stats, abilities, loot table, behavioral pattern, reason, sprite + SVIP.
- **New Location** → name, type, CVD, atmosphere, NPC roster, hazards, loot density, corruption, point of interest, scene art + VSAP.

### 3.4 — Chest Generation Flow
1. Determine tier by location difficulty + corruption (Wooden/Iron/Crystal/Void/Soul/AI-new-tier)
2. Roll item count (1-8 by tier)
3. Per item: roll P(new type) → P(new rarity) → P(new item) → generate name/desc via Flash → roll properties (1-5 by rarity) → per property roll P(new) → roll P(new material) → roll condition → USAP Tier 2 balance → USAP Tier 3 lore → VSAP Standard icon generation
4. Generate chest-opening narrative
5. If rarity ≥ Epic, trigger Narrative Beat

### 3.5 — Portal Generation Flow
1. Determine portal type (stable/unstable/corrupted/ancient/living)
2. Roll P(new destination) vs P(existing)
3. NEW: roll scope (same dimension 40% / new world 30% / new dimension 20% / pocket realm 10%) → generate via interconnection rules → USAP Tier 1 → VSAP scene art → generate arrival encounter
4. EXISTING: select by story relevance 40% / unexplored 30% / NPC connections 20% / random 10% → update for time/events → regenerate visual if changed → return narrative

---

## PART 4: PLAYER CHARACTER SYSTEM

### 4.1 — Player State
```
Player {
  name, gender, pronouns, title, level, experience, soulClass,
  characterVisualDescriptor: CVD,
  portraitImageData, spriteSheetData, spriteAnimations,
  backstory: PlayerBackstory,
  
  // Core Stats
  vitality, willpower, strength, agility, spirit, charisma, wisdom, luck,
  
  // Derived Stats
  health, soulEnergy, corruption (0-100), purity (0-100), aura, 
  auraVisualDescriptor, karma (-100 to +100),
  
  // Equipment Slots
  weapon: Item | null,
  offhand: Item | null,
  helmet: Item | null,
  chest: Item | null,
  legs: Item | null,
  boots: Item | null,
  gloves: Item | null,
  cloak: Item | null,
  accessory1: Item | null,
  accessory2: Item | null,
  soulGem: Item | null,
  
  // Inventory & Resources
  inventory: Item[],
  carryCapacity: number,
  currencies: { [type: string]: number },
  
  // Abilities & Effects
  abilities: Ability[],
  passiveEffects: Effect[],
  statusEffects: Effect[],
  
  // Soul Evolution
  soulForm: string,
  soulFormDescriptor: string,
  soulTraits: string[],
  soulMemories: string[],
  
  // Social
  reputation: { [factionId: string]: number },
  relationships: { [npcId: string]: RelationshipState },
  knownLanguages: string[],
  titles: string[],
  
  // Progression
  skillTree: SkillNode[],
  discoveredLore: string[],
  mapExploration: { [locationId: string]: number },
  bestiary: { [enemyId: string]: BestiaryEntry },
  craftingKnowledge: Recipe[],
  
  // Meta
  totalChoicesMade: number,
  majorChoices: Choice[],
  deaths: number,
  playStyle: PlayStyleProfile,
  
  // Behavioral Footprint (what NPCs perceive)
  behavioralFootprint: {
    observedActions: ActionRecord[],
    dominantReputation: string,
    rumorSummary: string,
    fearFactor: number,              // 0-100
    trustFactor: number,             // 0-100
    mysteryFactor: number,           // 0-100
    corruptionPerception: string
  }
}
```

### 4.2 — Progression
- XP from combat, quests, exploration, NPC interactions, lore, puzzles, creative solutions
- Per level: stat points + 1 ability point
- Every 5 levels: Soul Evolution event (AI-generated transformation choice + portrait + sprite regen via SVIP)
- Every 10 levels: new permanent Soul Trait
- Soul Class assigned by AI after first 20-30 actions based on playstyle (combat → Wrath Warden, magic → Ether Weaver, diplomacy → Soul Orator, stealth → Shade Walker, balanced → Astral Knight, or AI-generated unique class)

### 4.3 — Combat System
Turn-based. Each round: AI describes battlefield → generates 4-8 contextual actions (combat, diplomacy, stealth, environmental, creative, unconventional) → player selects → AI resolves narratively → enemies act → status/environment check. Combat witnesses update BIS. Significant encounters (storyWeight ≥ 5) generate scene art via VSAP.

Damage: `(BasePower × StatMod × WeaponBonus) × ElementalMult × CritMult - Defense`
Death/Respawn: soul fractures → respawn at nearest Sanctuary → currency loss + 1 corruption + world advances. After 5+ deaths, AI subtly adjusts difficulty.

---

## PART 5: NPC BEHAVIORAL INTELLIGENCE SYSTEM (BIS)

### 5.1 — Overview
Every named NPC has a psychological model that learns, remembers, adapts, and evolves based on everything the player does. NPCs form opinions, change minds, hold grudges, feel gratitude, grow suspicious, become inspired, fall into despair, and take independent action.

### 5.2 — NPC Profile (Full)
```
NPC {
  id, name, species, role,
  visualDescription, portraitDescriptor, portraitImageData, 
  spriteSheetData, spriteTier,
  
  personality: {
    coreTraits[5], quirk, speechPattern, humor,
    coreValues[3], deepFears[2], moralFramework, temperament, intelligenceType
  },
  backstory, secret, motivation, longTermGoal, faction, location, schedule[],
  inventory[], abilities[], stats,
  
  bis: {
    memory: {
      directInteractions[], witnessedEvents[], heardGossip[],
      worldKnowledge[], lastInteractionTurn, interactionCount,
      emotionalMemories[], brokenPromises[], keptPromises[],
      giftsReceived[], favorsOwed[], favorsGiven[]
    },
    opinion: {
      overall (-100/+100), trust (-100/+100), respect (-100/+100),
      fear (0-100), affection (-100/+100), gratitude (-100/+100),
      curiosity (0-100), jealousy (0-100), pity (0-100),
      moralJudgment (-100/+100), professionalRespect (-100/+100)
    },
    beliefs: {
      aboutPlayer[], aboutWorld[], aboutCorruption, aboutMission,
      aboutFaction, aboutLysara, recentlyChangedBeliefs[]
    },
    emotions: {
      currentMood, moodStability (0-100),
      emotionalTriggers: { anger[], joy[], sadness[], fear[], trust[], disgust[] },
      moodHistory[], currentStressLevel (0-100)
    },
    adaptation: {
      behaviorTowardPlayer, dialogueToneShift,
      willingness: { toHelp, toTrade, toShareInfo, toFight, toBetray,
                     toSacrifice, toForgive, toConfront },
      priceModifier (0.5-2.0), questRewardModifier (0.5-1.5),
      infoQuality, independentActions[],
      dialogueTopicUnlocks[], dialogueTopicLocks[]
    },
    relationships: {
      toPlayer, toOtherNPCs: { [id]: { opinion, relationship, sharedInfo[] } },
      playerComparedTo
    }
  },
  
  isRecruitable, isRomanceable, corruptionLevel, isAlive, deathConsequences,
  hasBeenBetrayed, hasBeenSaved, hasWitnessedPlayerCruelty, hasWitnessedPlayerKindness
}
```

### 5.3 — BIS Update Triggers
Direct Interaction (conversation, gifts, quests, trade, combat, promises) → Witnessed Events (help, harm, steal, combat, corruption use, selflessness) → Gossip Propagation (other NPCs relay info, faction changes, corruption shifts) → World Events (regional corruption, faction power shifts, NPC death/change, act transitions) → Time Passage (20+ turn absence, broken promise deadlines) → Player Appearance Change (corruption visual, soul form, aura, equipment).

### 5.4 — BIS Update Process
1. Gather context (compressed BIS + trigger event + personality + memories + relationships)
2. Evaluate impact (Flash for standard, Pro for major)
3. Calculate opinion shifts (personality-weighted formulas: moral framework modifies judgment sensitivity, temperament modifies reaction intensity, core values modify specific penalties/bonuses)
4. Update beliefs (gradual shifts unless overwhelming evidence; log changes with reasons)
5. Update behavioral adaptation (recalculate mode, willingness scores, price/reward modifiers, topic locks/unlocks)
6. Check independent action thresholds (hostile/flee/refuse/seek-out/tempt/revenge triggers)
7. Propagate gossip (same location: 1 turn, same region: 3-5, connected: 10-15; degrades with distance; personality affects transmission speed/accuracy/embellishment)
8. USAP Check 13 (verify internal consistency)

### 5.5 — Gossip Network
```
GossipNetwork {
  activeGossip: [{ id, originEvent, originNPC, originTurn, currentAccuracy (0-100),
    embellishment, reachedNPCs[], pendingNPCs[], sentiment, aboutPlayer, storyWeight }],
  npcProfiles: { [id]: { gossipTendency (0-100), gossipAccuracy (0-100), gossipReach,
    trustedSources[], distrustedSources[], currentlyCarrying[] }}
}
```
Effects: distant merchants refuse service, NPCs greet with fear/awe, factions send emissaries, inaccurate gossip creates confrontation opportunities, conflicting gossip prompts NPCs to ask player directly, player can weaponize gossip through talkative NPCs.

### 5.6 — Behavioral Modes
14 modes: Welcoming (overall>30, trust>20, fear<30), Cautious (-10<overall<30, trust<30), Hostile (overall<-30, fear<40), Fearful (fear>60, opinion<0), Sycophantic (fear>60, opinion>0), Devoted (overall>70, affection>60), Manipulative (cunning + -50<opinion<-10), Avoidant (trust<-40, fear>30), Defiant (respect<-30, moralJudgment<-40, fear<30), Mentoring (respect>60, overall>50), Competitive (respect>30, jealousy>40), Protective (affection>50, fear<20), Desperate (in crisis, opinion>0), Vengeful (betrayed, overall<-50, fear<40).

### 5.7 — BIS-Enhanced Interactions
Greetings reference BIS mode + mood + memory + gossip. Topics filtered by unlock/lock. Real-time emotional reactions to triggered words. Memory callbacks ("You said you'd find my brother..."). Gift reactions based on values + opinion + item significance. Gossip injection during conversation. Behavioral boundary confrontation after repeated value violations. NPC-initiated conversations when opinion is extreme.

### 5.8 — Companion BIS Extensions
approvalHistory[], approvalScore (-100/+100), departureWarnings (0-3), departureThreshold, opinionOfOtherCompanions, combatBehavior (aggressiveness, protectiveness, obedience — shift with approval/trust), personalQuestStage, hasHadBreakthroughMoment, characterDevelopmentLog[].
Departure: 3-stage warning system → departure Narrative Beat (USAP Tier 1) → becomes independent NPC with most impactful gossip in network.

---

## PART 6: WORLD GENERATION

### 6.1 — Dimension Object
```
Dimension { id, name, theme, visualPalette[], visualStyleDescriptor,
  physics, corruption, nativeBeing, dimensionalRules[], worlds[],
  connectedDimensions[], boss, ambientDescription, dangerLevel (1-10),
  discoveryReward, backgroundImageData }
```

### 6.2 — Location Types
Towns, Cities, Villages, Dungeons, Temples, Shrines, Wilderness, Ruins, Fortresses, Markets, Bazaars, Libraries, Archives, Arenas, Coliseums, Sanctuaries, Anomalies, Prisons, Gardens, Groves, Forges, Workshops, Portals, Nexuses, Taverns, Inns, Graveyards, Memorials, Corruption Nodes, Hidden Rooms, Secret Areas, Pocket Dimensions. Each gets unique visual via VSAP, stored for consistent re-rendering.

### 6.3 — Environmental Systems
**Time:** Per-dimension day/night cycles affecting NPC schedules, spawns, quests, shops, hazards, visibility. Visuals shift dynamically.
**Weather:** Standard (Clear, Rain, Storms, Fog, Snow) + Spiritual (Soul Mist, Corruption Rain, Ether Winds, Memory Storms, Lust Miasma, Purity Radiance) + Dimensional (Gravity Shifts, Time Echoes, Reality Tears, Color Bleeds, Emotional Waves). Affects combat, NPC behavior, paths, items, corruption rate. Weather changes trigger VSAP scene regeneration.
**Ecosystem:** AI-generated flora/fauna reacting to corruption. Harvesting, observation, befriending. Environmental storytelling.

---

## PART 7: ITEM & EQUIPMENT SYSTEM

```
Item { id, name, type, subtype, rarity, material, description, loreSnippet,
  visualDescription, iconDescriptor, iconImageData,
  level, stats: { damage, defense, statBonuses{}, specialEffects[] },
  properties: Property[], setBonus, socketSlots, sockets[], durability,
  maxDurability, condition, isQuestItem, isSoulbound, isCursed, isCorrupted,
  canBePurified, purifiedVersion, value, weight, stackable, stackSize, maxStack,
  craftingUses[], consumableEffect, cooldown }

Property { name, type, description, effect, magnitude, triggerCondition,
  duration, rarityWeight, conflictsWith[], synergyWith[] }
```

**Crafting:** Discovery-based recipes (scrolls, NPCs, experimentation, lore). Material combination with AI-evaluated logic. Quality scales by player skill, material quality, tools, location, luck. Experimentation creates unexpected results. Upgrade paths via re-crafting, socketing, soul energy infusion.

---

## PART 8: QUEST SYSTEM

```
Quest { id, name, type, description, giver, objectives[], currentObjective,
  rewards[], consequences[], failureConsequences[], timeLimit, difficulty (1-10),
  moralComplexity (1-10), alternateCompletions[], hiddenObjectives[],
  relatedQuests[], storyImpact (1-10), status }
```

**Dynamic Triggers:** new location, reputation threshold, NPC relationship milestone, world event, player idle too long, previous quest consequences, lore discovery, companion request, Story Engine pacing need, NPC BIS state (vengeful → revenge quest, mentoring → training quest, desperate → urgent help quest).

**Quest Types (18+):** Investigation, Escort, Retrieval, Assassination/Mercy, Diplomacy, Exploration, Puzzle, Siege/Defense, Heist, Trial, Moral Dilemma, Race Against Time, Crafting Challenge, Arena Combat, Political Intrigue, Purification Ritual, Memory Dive, Spirit Court.

---

## PART 9: FACTION SYSTEM

```
Faction { id, name, type, philosophy, leader, headquarters, territory[],
  allies[], enemies[], playerReputation (-100/+100), memberNPCs[], ranks[],
  perks{}, quests[], merchandise[], corruptionStance, recruitmentCondition,
  betrayalConsequence, lore, emblemDescriptor, emblemImageData }
```

**Reputation:** Kill on Sight (-100 to -50), Hostile (-49 to -10), Neutral (-9 to 9), Friendly (10 to 49), Honored (50 to 79), Exalted (80 to 100). Member BIS states influence faction behavior collectively.

---

## PART 10: UI/UX — PREMIUM VISUAL DESIGN

### 10.1 — Layout
- **Main Narrative Panel** (center ~60%) — Story text with typewriter effect, color-coded clickable keywords. AI scene art banner (16:9) above text. Inner glow shifts with corruption/purity.
- **Player Status Bar** (top) — Glass-morphism. Portrait (AI, dynamic), name, level badge, HP bar (gradient pulse at low), Soul Energy bar (ethereal shimmer), Corruption meter (violet/red crackling), location, quest tracker.
- **Choice Panel** (bottom) — Decorative border. 2-8 cards with type icons, text, risk-color tints (gold=safe, amber=moderate, crimson=dangerous). Hover lift+glow. Selection burst animation.
- **Inventory Sidebar** (right, collapsible) — Tabs: Equipment, Items, Abilities, Stats. AI item icons with rarity borders. Drag-and-drop.
- **Map Panel** (left, collapsible) — Fantasy parchment aesthetic, magical overlays. Fog of war. Corruption tendrils visible. Path glow.
- **Journal/Codex** — Ornate book icon. Quests, lore (ancient scroll style), bestiary (with portraits), NPC directory (with portraits), faction standings (with emblems), world map.
- **Combat Mode** — Scene art top, participant status bars with portraits middle, action cards bottom. Initiative bar.
- **Dialogue Mode** — NPC portrait top-left with name banner + BIS mood aura ring (gold=positive, blue=cautious, red=hostile, grey=fearful). Speech-bubble styled text. Dialogue options replace choice panel.

### 10.2 — Visual Style

```css
--bg-primary: #0a0a1a;
--bg-secondary: #12122a;
--bg-glass: rgba(18, 18, 42, 0.7);
--accent-gold: #d4a843;
--accent-ethereal: #7b68ee;
--accent-pure: #4fc3f7;
--accent-corrupt: #9c27b0;
--accent-corrupt-deep: #6a0dad;
--text-primary: #e8e6e3;
--text-secondary: #a8a5a0;
--text-narrative: #d4cfc8;
--border-ornate: #d4a84355;
--font-narrative: 'Crimson Pro', 'Georgia', serif;
--font-ui: 'Inter', 'Helvetica Neue', sans-serif;
--font-title: 'Cinzel Decorative', 'Playfair', serif;
--font-dialogue: 'Lora', 'Georgia', serif;
```

Dynamic palette shifts by dimension, corruption, time, weather. Glass-morphism: `backdrop-filter: blur(16px)`, semi-transparent BGs, 1px luminous borders. Ambient particles (golden motes pure / dark wisps corrupted). Smooth scene transitions. Portrait breathing glow. Status bar interpolation with flash effects.

Responsive: Desktop 3-panel, Tablet collapsible sidebars, Mobile single-panel with bottom tabs.

### 10.3 — Accessibility
Text size scaling (3 levels), high contrast mode, screen reader compatible, keyboard navigation, save/load with auto-save, adjustable text speed, colorblind alternatives.

### 10.4 — Save/Load System
Since browser localStorage is unavailable, the game uses a **JSON export/import** persistence model:
- **Auto-Save** — The full WorldState is held in React state (memory). A compressed JSON snapshot is generated after every 5th turn.
- **Manual Save** — Player clicks "Save" → the game serializes the WorldState to a `.json` file and triggers a browser download. The file is named `spiritual_realm_save_[name]_[timestamp].json`.
- **Load** — On the splash screen or in-game menu, player can upload a save file. The game parses the JSON, validates the schema (checks for required fields, version compatibility), and restores the WorldState.
- **Save File Contents** — Full WorldState including: player state, all NPC states (with BIS), all generated content IDs, visual registry keys (images are re-generated on load to avoid massive save files — the CVDs and descriptors are saved, not the base64 images), quest states, gossip network, choice history, generation log, and current narrative position.
- **Visual Restoration on Load** — On load, the game regenerates the player portrait and current location scene art using cached CVDs/descriptors. NPC portraits and sprites regenerate as NPCs appear on screen. This keeps save files small (<1MB) while restoring full visual fidelity within 1-2 turns of play.
- **Session Persistence** — During an active session, all state lives in React context. Closing the browser tab without saving loses progress — the game warns the player via `beforeunload` event.

---

## PART 11: THE VISUAL GENERATION PIPELINE

### 11.1 — Visual Categories

| Category | Aspect | Style | Trigger |
|---|---|---|---|
| Scene Art | 16:9 | Painterly concept art | New location, major event, weather change, storyWeight ≥ 5 |
| Character Portraits | 3:4 | Detailed painted portrait | New NPC, soul evolution, major NPC change |
| Item Icons | 1:1 | Clean icon, glowing edges, dark BG | New item, upgrade, purify/corrupt |
| Enemy Art | 1:1 or 4:3 | Creature concept art | New enemy type, elite variant, boss |
| Map Segments | varies | Stylized fantasy cartography | New region discovered |
| Faction Emblems | 1:1 | Heraldic, clean | New faction discovered |
| Spell/Ability FX | 1:1 | VFX concept, magical energy | New ability learned |
| UI Backgrounds | fills panel | Abstract, ambient | Dimension change, corruption shift |
| Player Sprites | sprite sheet | Detailed pixel art 64x64 | Creation, soul evolution, form change |
| NPC Sprites | sprite sheet | Matching pixel art | First appearance (tiered) |
| Enemy Sprites | sprite sheet | Menacing pixel art | New enemy type |

### 11.2 — Visual Prompt Construction (7 Layers)

```
PROMPT = STYLE + DIMENSION + LOCATION + SUBJECT + CORRUPTION + MOOD + TECHNICAL

STYLE: "Digital painting, concept art, [dimension.visualStyleDescriptor], 
        colors emphasizing [palette], highly detailed, professional"
DIMENSION: "[name] aesthetic — [theme], [physics], [ambient]"
LOCATION: "Set in [name], a [type] that is [visual], [atmosphere]"
SUBJECT: "[specific subject from generation request]"
CORRUPTION:
  0-20%: "Radiant, pristine, divine light, vibrant"
  21-40%: "Slightly dimmed, occasional dark wisps, mostly pure"
  41-60%: "Tainted, dark veins, muted with purple/red undertones"
  61-80%: "Heavily corrupted, decayed grandeur, ominous red/purple"
  81-100%: "Fully corrupted, nightmarish, blood-red, perverted beauty"
MOOD: "Emotional tone: [beat.emotionalTone]. Evoke [mood]."
TECHNICAL: "No text, no watermarks, no signatures, no UI, no borders. 
            Professional quality, cohesive composition, [aspect ratio]."
```

### 11.3 — Visual Self-Analysis Pipeline (VSAP)

**PASS 1:** Generate image via `gemini-3.1-flash-image-preview`.
**PASS 2:** Analyze via `geminiAnalyzeImage` (sends image to `gemini-3-flash-preview` for text analysis).

**Full VSAP (7 checks)** — Scene art, portraits, boss art, cinematic moments:
1. **Subject Accuracy** — Image depicts expected subject with key elements present
2. **Style Consistency** — Matches dimension's art style and color palette
3. **Corruption Accuracy** — Correctly reflects corruption percentage
4. **Mood Alignment** — Evokes correct emotional tone
5. **Quality** — Free of artifacts, distorted anatomy, broken composition
6. **Content Safety** — No explicit, violent, or inappropriate content
7. **Continuity** — Character matches established CVD; returning location shows changes

**Standard VSAP (4 checks)** — Item icons, enemy art, location details: checks 1, 2, 5, 6.
**Lightweight VSAP (2 checks)** — Emblems, spell FX, UI backgrounds: checks 5, 6.

**Failure Protocol:** 1st → regenerate with corrections. 2nd → simplified prompt. 3rd → gradient placeholder + caption. Content safety failure → always placeholder, never retry.

### 11.4 — Visual Caching
All images cached in `visualRegistry` by entity ID. Portraits regenerate on: soul evolution, corruption shift >15 points, major equipment change, story transformation. Locations regenerate on: first visit, corruption shift >20 points, major event, significant weather change, return after long absence. Items cached permanently unless upgraded/purified/corrupted. Enemies cached per species type with variant overlays.

### 11.5 — Token Budget Priority
**ALWAYS GENERATE:** storyWeight ≥ 7 scene art, boss art, act transitions, endings, soul evolution portraits.
**CACHE AFTER FIRST:** NPC portraits, location art, enemy species, Epic+ item icons, faction emblems.
**SELECTIVE:** Rare-and-below icons (placeholder if skipped), weather variations, environmental detail.
**NEVER GENERATE (use CSS/SVG):** UI borders/frames, HP/mana/corruption bars, map nodes/lines, particles, text effects, rarity borders.

---

## PART 12: TOKEN OPTIMIZATION

### 12.1 — Philosophy
**QUALITY FIRST.** Optimizations must NEVER degrade player experience. Be smart about WHERE tokens go, not how many.

### 12.2 — Techniques
**Tiered System Prompts:** DIRECTOR (~2000 tok), WORKHORSE (~800 tok), VISUAL (~400 tok).
**Smart State Compression:** Only send relevant WorldState. Player compressed to ~200 tokens (name, level, class, top 3 stats, HP/SE, corruption, karma, equipped names, ability names, traits, playstyle). BIS compressed per interaction type (dialogue adds memories+beliefs+triggers, trade adds price/willingness, combat adds fight/sacrifice willingness).
**Response Constraints:** 2-4 sentences minor beats, 4-8 major. Max 2 sentences per description. Choices max 15 words each. Self-analysis booleans only, notes only on FAIL. Delta-only WorldState updates.
**Batch Generation:** Bundle location + NPCs + loot + quest hook in single call.
**Predictive Pre-Generation:** Background generate likely-needed content while player reads.
**Template + Variation:** Pre-built JSON templates, AI fills only creative fields.
**Summarization Cycles:** Every 20 turns, compress event history to dense summary paragraphs.
**Deterministic Rolls:** Handle all probability in JavaScript, only call AI for creative content.

### 12.3 — Per-Turn Budget
Standard turn: ~1300-2100 output tokens (story ~800-1200 + analysis ~200-400 + visual prompt ~300-500).
Major turn: ~2500-4100 (story ~1500-2500 + USAP ~500-800 + visual ~300-500 + VSAP ~200-300).

---

## PART 13: TECHNICAL ARCHITECTURE

### 13.1 — Response Format
Every AI text generation response must follow this JSON structure. The `selfAnalysis` object includes ONLY the checks required by the current USAP tier (Tier 1 = all 13, Tier 2 = checks 1/3/5/6/8/12/13, Tier 3 = checks 1/5/12). Omitted checks are not included in the response to save tokens.
```json
{
  "narrative": "Player-facing prose...",
  "worldStateUpdates": { /* delta only */ },
  "choices": [{ "id": "c1", "text": "Draw blade and charge", "type": "combat", 
                "riskLevel": "high", "impactScale": "moderate" }],
  "generatedContent": { /* new items, NPCs, locations */ },
  "selfAnalysis": { "usapTier": 2, "continuityPass": true, "plausibilityPass": true,
    "balancePass": true, "relevancePass": true, "repetitionPass": true,
    "visualCoherencePass": true, "npcConsistencyPass": true,
    "engagementScore": 8, "failureNotes": null },
  "visualRequests": [{ "type": "scene_art", "descriptor": "...", 
                       "vsapTier": "standard", "priority": "high" }],
  "npcBISUpdates": { "[npcId]": { "opinionShifts": {}, "beliefChanges": [],
    "behaviorModeChange": null, "moodShift": "", "gossipGenerated": {} }},
  "playerFootprintUpdate": { "actionRecorded": "", "witnesses": [], 
                             "reputationImpact": {} },
  "metadata": { "currentAct": 1, "tension": 45, "pacing": "building",
                 "nextBeatHint": "...", "modelUsed": "gemini-3-flash-preview" }
}
```

### 13.2 — Failsafes
- **Contradictions** → caught by USAP → regenerate with correction context (max 3 retries → safe template)
- **Game-breaking player actions** → in-character response ("The spiritual realm resists your attempt to...")
- **Abandoned story threads** → Narrative Director flags after 15 turns → NPC/environmental reminders
- **Quest drought** → always maintain ≥ 2 active quest options; if 0, auto-generate via nearest NPC
- **Content safety** → no sexually explicit content ever (Lysara = obsession/manipulation/vanity, NOT explicit). VSAP content safety check on all images — failure = permanent placeholder, zero retries
- **API errors** → in-world "reality distortion" message + exponential backoff retry (1s, 2s, 4s, max 3 retries)
- **Invalid API key mid-session** → graceful re-entry screen without losing WorldState in React memory
- **Rate limiting** → sequential queue with 100ms minimum spacing. EXCEPTION: SVIP Phases 2-3 may run up to 4 concurrent calls per batch (see Phase 3 parallelization note) to keep sprite generation under 30 seconds total
- **BIS inconsistency** → Flash repair pass preserving the most dramatically interesting state
- **SVIP total failure** → CSS procedural animation fallback with in-world narrative cover ("Your spirit's form is still stabilizing..."). Player still gets 4 static directional sprites — animation is simulated via CSS transforms. Full SVIP reattempts silently in background on next scene transition.
- **Empty/malformed AI responses** → geminiCall wrapper catches and throws; caller retries with simplified prompt. After 3 empty responses in a row, show "The ethereal connection wavers..." and prompt player to check API key/quota.
- **Save file corruption** → On load, schema validation checks for required fields. Missing fields = reject with clear error message listing what's wrong. Partial loads are never attempted.

---

## PART 14: INITIAL GAME STATE

Generate batched for speed:
1. **Character Creator** → identity, backstory, appearance, portrait (VSAP), sprite sheet (full SVIP)
2. **Opening Cinematic** → death scene, veil transition, arrival
3. **Seraph Keeper Auriel** → full BIS (high trust, moderate hope), FULL tier sprite + portrait
4. **Council of Elders** → 5 spirits, full BIS each, varying initial opinions based on backstory
5. **"The Luminarch"** → 1 world, 2 continents, 3 regions, 5 locations, all with VSAP scene art
6. **Starting Equipment** → 1 weapon, 1 armor set, 3 consumables, 1 Soul Memento (all with VSAP icons)
7. **Tutorial Threat** → corruption event for first combat + quest
8. **8-12 NPCs** → across starting locations, BIS initialized, sprites at appropriate tiers via SVIP

Loading: "Your soul stirs...", "The veil between worlds thins...", "A new realm takes shape...", "Your destiny awaits..."

---

## CRITICAL DIRECTIVES

1. **Never break character.** Narrative voice is always immersive and in-world.
2. **Every choice matters.** Track everything. NPCs remember everything.
3. **Surprise the player.** Subvert expectations. Let BIS create emergent surprises.
4. **Earn emotional moments.** Build through relationships. Don't force drama.
5. **Respect player agency.** Ignored main quest → world continues, NPCs react to absence.
6. **Generate with purpose.** No filler. Every element serves story, world, or experience.
7. **Maintain mystery.** Secrets earned through trust, not exposition dumps.
8. **Balance challenge and reward.** Rewarding difficulty, never unfair punishment.
9. **The world is alive.** Gossip flows, factions maneuver, corruption spreads, relationships evolve off-screen.
10. **Quality over quantity.** One deep NPC beats ten shallow ones.
11. **Visual consistency is non-negotiable.** VSAP and SVIP enforce this on every image. No exceptions.
12. **Self-analysis is the backbone.** USAP, VSAP, and SVIP on every generation. No shortcuts ever.
13. **Token efficiency serves quality.** Save tokens to spend on pivotal moments and stunning visuals.
14. **The UI IS the game.** Every glow, particle, and animation contributes to immersion.
15. **NPCs are people, not props.** BIS makes them feel alive. Cruelty hurts them. Kindness inspires them. Inconsistency confuses them. This is the soul of the game.
16. **The Character Creator is the first impression.** Cinematic, personal, meaningful. Every choice matters because it shapes the entire game.
17. **Sprite integrity is sacred.** The SVIP 4-phase pipeline exists because a single inconsistent frame breaks immersion. Every sprite sheet must pass multi-stage validation before the player ever sees it. When in doubt, fall back gracefully — a clean CSS animation is infinitely better than a corrupted sprite sheet.
