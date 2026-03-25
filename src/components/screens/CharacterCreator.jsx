/* ═══════════════════════════════════════════════════════════ */
/* CHARACTER CREATOR — 6-Step AI-Powered Character Creation  */
/* ═══════════════════════════════════════════════════════════ */

import { useState, useEffect, useCallback } from 'react';
import { useGame } from '../../context/GameContext';
import { geminiJsonCall, geminiImageCall, selectModel } from '../../services/geminiService';
import ParticleField from '../ui/ParticleField';
import CharacterPreview from './CharacterPreview';
import './CharacterCreator.css';

const BODY_TYPES = ['Lean', 'Athletic', 'Average', 'Broad'];
const SKIN_TONES = [
  { name: 'Ivory', hex: '#FDEBD0' }, { name: 'Peach', hex: '#F5CBA7' },
  { name: 'Warm Sand', hex: '#D4A574' }, { name: 'Warm Amber', hex: '#C68642' },
  { name: 'Golden Bronze', hex: '#A67B5B' }, { name: 'Rich Sienna', hex: '#8D5524' },
  { name: 'Deep Umber', hex: '#6F4E37' }, { name: 'Deep Mahogany', hex: '#4A2C2A' },
  { name: 'Espresso', hex: '#3B2219' }, { name: 'Obsidian Glow', hex: '#2C1A0E' },
];
const HAIR_STYLES = ['Short Cropped', 'Long Flowing', 'Braided', 'Tied Back', 'Wild & Untamed', 'Shaved', 'Curly', 'Wavy'];
const HAIR_COLORS = [
  { name: 'Raven Black', hex: '#0a0a0a' }, { name: 'Chestnut', hex: '#6F4E37' },
  { name: 'Auburn', hex: '#A0522D' }, { name: 'Golden Blonde', hex: '#DAA520' },
  { name: 'Silver White', hex: '#C0C0C0' }, { name: 'Crimson', hex: '#DC143C' },
  { name: 'Ethereal Violet', hex: '#8B5CF6' }, { name: 'Spirit Blue', hex: '#60A5FA' },
  { name: 'Forest Green', hex: '#2D6A4F' }, { name: 'Flame Orange', hex: '#EA580C' },
];
const FACE_SHAPES = ['Oval', 'Angular', 'Round', 'Square', 'Heart', 'Long'];
const EYE_COLORS = [
  { name: 'Storm Grey', hex: '#808B96' }, { name: 'Forest Green', hex: '#2D6A4F' },
  { name: 'Ocean Blue', hex: '#2980B9' }, { name: 'Warm Brown', hex: '#7B5B3A' },
  { name: 'Hazel', hex: '#8B7355' }, { name: 'Golden', hex: '#DAA520' },
  { name: 'Silver', hex: '#C0C0C0' }, { name: 'Violet', hex: '#8B5CF6' },
  { name: 'Ember Red', hex: '#B22222' }, { name: 'Amber', hex: '#FFBF00' },
];
const FEATURES = ['Scar', 'Freckles', 'Beauty mark', 'Heterochromia', 'Tattoo', 'Piercing', 'Birthmark', 'None'];

export default function CharacterCreator() {
  const { state, setScreen, setPlayer, setLoading, cacheVisual } = useGame();
  const [step, setStep] = useState(1);
  const [transitioning, setTransitioning] = useState(false);

  // Step 1 — Identity
  const [name, setName] = useState('');
  const [gender, setGender] = useState('');
  const [pronouns, setPronouns] = useState('');

  // Step 2 — Mortal Life
  const [mortalQuestions, setMortalQuestions] = useState(null);
  const [mortalAnswers, setMortalAnswers] = useState({});
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // Step 3 — Appearance
  const [bodyType, setBodyType] = useState('');
  const [skinTone, setSkinTone] = useState(null);
  const [hairStyle, setHairStyle] = useState('');
  const [hairColor, setHairColor] = useState(null);
  const [faceShape, setFaceShape] = useState('');
  const [eyeColor, setEyeColor] = useState(null);
  const [features, setFeatures] = useState([]);

  // Step 4 — Portrait
  const [portrait, setPortrait] = useState(null);
  const [portraitRetries, setPortraitRetries] = useState(0);
  const [generatingPortrait, setGeneratingPortrait] = useState(false);

  // Step 5 — Sprite (simplified — use CSS fallback for initial build)
  const [spriteReady, setSpriteReady] = useState(false);

  // Step 6 — Backstory
  const [backstory, setBackstory] = useState(null);
  const [generatingBackstory, setGeneratingBackstory] = useState(false);

  // Auto-set pronouns when gender changes
  useEffect(() => {
    if (gender === 'Male') setPronouns('he/him');
    else if (gender === 'Female') setPronouns('she/her');
    else if (gender === 'Non-Binary') setPronouns('they/them');
  }, [gender]);

  // Load mortal life questions
  const loadMortalQuestions = useCallback(async () => {
    setLoadingQuestions(true);
    try {
      const result = await geminiJsonCall({
        apiKey: state.apiKey,
        model: selectModel('standard'),
        systemPrompt: 'You are generating character backstory options for a spiritual realm fantasy game. Return creative, emotionally resonant options.',
        userPrompt: `Generate options for these 5 character backstory questions. Each should have 4 options plus allow custom. Return JSON:
{
  "questions": [
    { "question": "What did you cherish most in your mortal life?", "options": ["option1", "option2", "option3", "option4"] },
    { "question": "What is the regret that followed you beyond death?", "options": [...] },
    { "question": "How would those who knew you describe your spirit?", "options": [...] },
    { "question": "When you encountered conflict, you would...", "options": [...] },
    { "question": "How did you die?", "options": [...] }
  ]
}`,
        temperature: 0.9,
      });
      setMortalQuestions(result.questions || []);
    } catch (err) {
      // Fallback questions
      setMortalQuestions([
        { question: "What did you cherish most in your mortal life?", options: ["The people I loved", "The pursuit of knowledge", "The thrill of adventure", "The quiet of solitude"] },
        { question: "What is the regret that followed you beyond death?", options: ["I never told them how I felt", "I chose safety over purpose", "I hurt someone who trusted me", "I wasted my potential"] },
        { question: "How would those who knew you describe your spirit?", options: ["Fiercely protective", "Quietly wise", "Recklessly brave", "Deeply compassionate"] },
        { question: "When you encountered conflict, you would...", options: ["Face it head-on", "Seek a clever solution", "Talk your way through it", "Avoid it until you couldn't"] },
        { question: "How did you die?", options: ["Saving someone I loved", "A sudden accident", "A slow illness", "Violence — someone else's choice"] },
      ]);
    }
    setLoadingQuestions(false);
  }, [state.apiKey]);

  const buildCVD = () => ({
    summary: `A ${bodyType?.toLowerCase()} ${gender?.toLowerCase()} with ${skinTone?.name?.toLowerCase()} skin, ${hairStyle?.toLowerCase()} ${hairColor?.name?.toLowerCase()} hair, ${faceShape?.toLowerCase()} face, and ${eyeColor?.name?.toLowerCase()} eyes. ${features.filter(f => f !== 'None').length ? 'Distinguishing features: ' + features.filter(f => f !== 'None').join(', ') + '.' : ''}`,
    bodyType, skinTone: skinTone?.hex, skinToneName: skinTone?.name,
    hairStyle, hairColor: hairColor?.hex, hairColorName: hairColor?.name,
    faceShape, eyeColor: eyeColor?.hex, eyeColorName: eyeColor?.name,
    distinguishingFeatures: features.filter(f => f !== 'None'),
    currentMood: 'determined',
  });

  const generatePortrait = async () => {
    setGeneratingPortrait(true);
    try {
      const cvd = buildCVD();
      const img = await geminiImageCall({
        apiKey: state.apiKey,
        prompt: `Generate a detailed character portrait of: ${cvd.summary} Style: digital painting, fantasy concept art, dramatic lighting, shoulder-and-above framing, ethereal spiritual realm background with soft golden and violet tones. Expression: determined. No text, no watermarks, no signatures, professional quality, cohesive composition.`,
      });
      setPortrait(img);
    } catch (err) {
      console.error('Portrait generation failed:', err);
    }
    setGeneratingPortrait(false);
  };

  const generateBackstory = async () => {
    setGeneratingBackstory(true);
    try {
      const cvd = buildCVD();
      const result = await geminiJsonCall({
        apiKey: state.apiKey,
        model: selectModel('character_creation_backstory'),
        systemPrompt: 'You are crafting a rich character backstory for a spiritual realm adventure game. The character has died and been transported to The Luminal Expanse, a spiritual realm corrupted by Lysara, the Queen of Lust.',
        userPrompt: `Create a complete backstory for this character:
Name: ${name}, Gender: ${gender}, Pronouns: ${pronouns}
Appearance: ${cvd.summary}
Mortal Life Answers: ${JSON.stringify(mortalAnswers)}

Return JSON:
{
  "fullNarrative": "3-5 paragraph backstory",
  "deathScene": "Death description for opening cinematic",
  "mortalLife": { "occupation": "", "relationships": [], "achievements": [], "failures": [] },
  "personalityProfile": { "dominant": "", "secondary": "", "flaw": "", "strength": "", "fear": "", "desire": "" },
  "startingStatBiases": { "vitality": 0, "willpower": 0, "strength": 0, "agility": 0, "spirit": 0, "charisma": 0, "wisdom": 0, "luck": 0 },
  "narrativeHooks": ["hook1", "hook2", "hook3"],
  "npcReactionSeed": "How NPCs initially perceive this person",
  "soulMementoDescription": "A personal item from mortal life",
  "soulMementoEffect": "Gameplay effect of the memento"
}`,
        temperature: 0.85,
        maxTokens: 3000,
      });
      setBackstory(result);
    } catch (err) {
      console.error('Backstory generation failed:', err);
      setBackstory({
        fullNarrative: 'Your mortal life is a fading dream. Fragments linger — faces, places, feelings — but the details dissolve like morning mist. What remains is your essence: who you were at your core.',
        deathScene: 'The last thing you remember is a blinding light, then... peace. And then this place.',
        mortalLife: { occupation: 'Unknown', relationships: [], achievements: [], failures: [] },
        personalityProfile: { dominant: 'Determined', secondary: 'Curious', flaw: 'Impulsive', strength: 'Resilience', fear: 'Being forgotten', desire: 'Purpose' },
        startingStatBiases: {},
        narrativeHooks: ['A familiar face in the crowd', 'A song from the mortal world', 'A debt unpaid'],
        npcReactionSeed: 'A newly arrived soul, untested but full of potential.',
        soulMementoDescription: 'A simple trinket that pulses with faint warmth.',
        soulMementoEffect: '+2 Willpower when HP drops below 25%',
      });
    }
    setGeneratingBackstory(false);
  };

  const goToStep = (targetStep) => {
    setTransitioning(true);
    setTimeout(() => {
      setStep(targetStep);
      setTransitioning(false);
    }, 300);
  };

  const finalizeCharacter = () => {
    const cvd = buildCVD();
    const baseStats = {
      vitality: 10, willpower: 10, strength: 10, agility: 10,
      spirit: 10, charisma: 10, wisdom: 10, luck: 10,
    };
    // Apply biases from backstory
    if (backstory?.startingStatBiases) {
      Object.entries(backstory.startingStatBiases).forEach(([stat, bias]) => {
        if (baseStats[stat] !== undefined) baseStats[stat] += bias;
      });
    }

    const player = {
      name, gender, pronouns,
      title: 'Awakened Soul',
      level: 1,
      experience: 0,
      soulClass: null,
      characterVisualDescriptor: cvd,
      portraitImageData: portrait,
      spriteSheetData: null,
      backstory,
      ...baseStats,
      health: 100, maxHealth: 100,
      soulEnergy: 50, maxSoulEnergy: 50,
      corruption: 0, purity: 100,
      aura: 'faint golden shimmer',
      karma: 0,
      weapon: null, offhand: null, helmet: null, chest: null,
      legs: null, boots: null, gloves: null, cloak: null,
      accessory1: null, accessory2: null, soulGem: null,
      inventory: [],
      carryCapacity: 20,
      currencies: { soulFragments: 0, radiantEssence: 0 },
      abilities: [],
      passiveEffects: [],
      statusEffects: [],
      soulForm: 'Newly Awakened',
      soulFormDescriptor: 'A faint aura surrounds your form, barely visible.',
      soulTraits: [],
      soulMemories: [],
      reputation: {},
      relationships: {},
      knownLanguages: ['Common Tongue'],
      titles: ['Awakened Soul'],
      skillTree: [],
      discoveredLore: [],
      mapExploration: {},
      bestiary: {},
      craftingKnowledge: [],
      totalChoicesMade: 0,
      majorChoices: [],
      deaths: 0,
      playStyle: { combatActions: 0, dialogueActions: 0, explorationActions: 0, stealthActions: 0, magicActions: 0 },
      behavioralFootprint: {
        observedActions: [],
        dominantReputation: 'Unknown',
        rumorSummary: 'A newly arrived soul. Nothing is known of them yet.',
        fearFactor: 0, trustFactor: 50, mysteryFactor: 80,
        corruptionPerception: 'Pure',
      },
    };

    setPlayer(player);
    if (portrait) cacheVisual('player_portrait', portrait);
    goToStep(0);
    setTimeout(() => setScreen('cinematic'), 500);
  };

  const canProceedStep1 = name.trim().length >= 2 && gender && pronouns;
  const canProceedStep2 = mortalQuestions && Object.keys(mortalAnswers).length === 5;
  const canProceedStep3 = bodyType && skinTone && hairStyle && hairColor && faceShape && eyeColor;

  return (
    <div className="creator-screen">
      <ParticleField type="golden" count={20} />

      <div className="creator-progress">
        {[1,2,3,4,5,6].map(s => (
          <div key={s} className={`creator-step-dot ${s === step ? 'active' : s < step ? 'complete' : ''}`}>
            {s < step ? '✓' : s}
          </div>
        ))}
      </div>

      <div className="creator-main-layout">
        <div className={`creator-panel glass ${transitioning ? 'creator-panel-exit' : 'creator-panel-enter'}`}>

        {/* ═══ STEP 1: NAME & IDENTITY ═══ */}
        {step === 1 && (
          <div className="creator-step">
            <h2 className="creator-step-title">Who Were You?</h2>
            <p className="creator-step-desc">The spiritual realm remembers your name...</p>

            <div className="creator-field">
              <label className="creator-label">Name</label>
              <input
                id="character-name"
                className="input-field creator-name-input"
                placeholder="Enter your name..."
                value={name}
                onChange={e => setName(e.target.value)}
                maxLength={24}
                autoFocus
              />
            </div>

            <div className="creator-field">
              <label className="creator-label">Gender</label>
              <div className="creator-option-row">
                {['Male', 'Female', 'Non-Binary'].map(g => (
                  <button
                    key={g}
                    className={`creator-option-btn ${gender === g ? 'selected' : ''}`}
                    onClick={() => setGender(g)}
                  >
                    <span className="creator-option-icon">
                      {g === 'Male' ? '♂' : g === 'Female' ? '♀' : '⚧'}
                    </span>
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {gender && (
              <div className="creator-field" style={{ animation: 'fadeInUp 0.3s ease' }}>
                <label className="creator-label">Pronouns</label>
                <div className="creator-pronoun-display">{pronouns}</div>
              </div>
            )}

            <button
              className="btn btn-primary creator-next"
              onClick={() => { goToStep(2); if (!mortalQuestions) loadMortalQuestions(); }}
              disabled={!canProceedStep1}
            >
              Continue →
            </button>
          </div>
        )}

        {/* ═══ STEP 2: MORTAL LIFE ═══ */}
        {step === 2 && (
          <div className="creator-step">
            <h2 className="creator-step-title">Your Mortal Life</h2>
            <p className="creator-step-desc">Fragments of memory surface from beyond the veil...</p>

            {loadingQuestions ? (
              <div className="creator-loading">
                <div className="loading-spinner" />
                <p className="loading-text">The spirits are divining your past...</p>
              </div>
            ) : mortalQuestions?.map((q, i) => (
              <div key={i} className="creator-field creator-question">
                <label className="creator-label">{q.question}</label>
                <div className="creator-mortal-options">
                  {q.options.map((opt, j) => (
                    <button
                      key={j}
                      className={`creator-mortal-btn ${mortalAnswers[i] === opt ? 'selected' : ''}`}
                      onClick={() => setMortalAnswers(prev => ({ ...prev, [i]: opt }))}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div className="creator-nav-row">
              <button className="btn" onClick={() => goToStep(1)}>← Back</button>
              <button
                className="btn btn-primary"
                onClick={() => goToStep(3)}
                disabled={!canProceedStep2}
              >
                Continue →
              </button>
            </div>
          </div>
        )}

        {/* ═══ STEP 3: PHYSICAL APPEARANCE ═══ */}
        {step === 3 && (
          <div className="creator-step">
            <h2 className="creator-step-title">Your Reflection</h2>
            <p className="creator-step-desc">A misty mirror reveals your form...</p>

            <div className="creator-field">
              <label className="creator-label">Body Type</label>
              <div className="creator-option-row">
                {BODY_TYPES.map(bt => (
                  <button key={bt} className={`creator-option-btn ${bodyType === bt ? 'selected' : ''}`} onClick={() => setBodyType(bt)}>
                    {bt}
                  </button>
                ))}
              </div>
            </div>

            <div className="creator-field">
              <label className="creator-label">Skin Tone</label>
              <div className="creator-color-row">
                {SKIN_TONES.map(st => (
                  <button key={st.name} className={`creator-color-swatch ${skinTone?.name === st.name ? 'selected' : ''}`}
                    style={{ background: st.hex }} onClick={() => setSkinTone(st)} title={st.name} />
                ))}
              </div>
              {skinTone && <span className="creator-color-label">{skinTone.name}</span>}
            </div>

            <div className="creator-field">
              <label className="creator-label">Hair Style</label>
              <div className="creator-option-grid">
                {HAIR_STYLES.map(hs => (
                  <button key={hs} className={`creator-option-btn small ${hairStyle === hs ? 'selected' : ''}`} onClick={() => setHairStyle(hs)}>
                    {hs}
                  </button>
                ))}
              </div>
            </div>

            <div className="creator-field">
              <label className="creator-label">Hair Color</label>
              <div className="creator-color-row">
                {HAIR_COLORS.map(hc => (
                  <button key={hc.name} className={`creator-color-swatch ${hairColor?.name === hc.name ? 'selected' : ''}`}
                    style={{ background: hc.hex }} onClick={() => setHairColor(hc)} title={hc.name} />
                ))}
              </div>
              {hairColor && <span className="creator-color-label">{hairColor.name}</span>}
            </div>

            <div className="creator-field">
              <label className="creator-label">Face Shape</label>
              <div className="creator-option-row">
                {FACE_SHAPES.map(fs => (
                  <button key={fs} className={`creator-option-btn small ${faceShape === fs ? 'selected' : ''}`} onClick={() => setFaceShape(fs)}>
                    {fs}
                  </button>
                ))}
              </div>
            </div>

            <div className="creator-field">
              <label className="creator-label">Eye Color</label>
              <div className="creator-color-row">
                {EYE_COLORS.map(ec => (
                  <button key={ec.name} className={`creator-color-swatch ${eyeColor?.name === ec.name ? 'selected' : ''}`}
                    style={{ background: ec.hex }} onClick={() => setEyeColor(ec)} title={ec.name} />
                ))}
              </div>
              {eyeColor && <span className="creator-color-label">{eyeColor.name}</span>}
            </div>

            <div className="creator-field">
              <label className="creator-label">Distinguishing Features</label>
              <div className="creator-option-grid">
                {FEATURES.map(f => (
                  <button key={f} className={`creator-option-btn small ${features.includes(f) ? 'selected' : ''}`}
                    onClick={() => {
                      if (f === 'None') setFeatures(['None']);
                      else setFeatures(prev => prev.filter(x => x !== 'None').includes(f) ? prev.filter(x => x !== f) : [...prev.filter(x => x !== 'None'), f]);
                    }}>
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="creator-nav-row">
              <button className="btn" onClick={() => goToStep(2)}>← Back</button>
              <button className="btn btn-primary" onClick={() => { goToStep(4); generatePortrait(); }} disabled={!canProceedStep3}>
                Continue →
              </button>
            </div>
          </div>
        )}

        {/* ═══ STEP 4: PORTRAIT ═══ */}
        {step === 4 && (
          <div className="creator-step creator-step-portrait">
            <h2 className="creator-step-title">Your Visage</h2>
            <p className="creator-step-desc">The mirror clears, revealing your true form...</p>

            <div className="creator-portrait-frame">
              {generatingPortrait ? (
                <div className="creator-portrait-loading">
                  <div className="loading-spinner" />
                  <p className="loading-text">The mirror is focusing...</p>
                </div>
              ) : portrait ? (
                <img src={portrait} alt="Character portrait" className="creator-portrait-img" />
              ) : (
                <div className="creator-portrait-placeholder">
                  <p>Portrait will appear here</p>
                </div>
              )}
            </div>

            {portrait && !generatingPortrait && (
              <div className="creator-portrait-actions">
                <button className="btn btn-primary" onClick={() => goToStep(5)}>
                  This is me.
                </button>
                {portraitRetries < 3 && (
                  <button className="btn" onClick={() => { setPortraitRetries(p => p + 1); generatePortrait(); }}>
                    Reshape my reflection
                  </button>
                )}
              </div>
            )}

            {!portrait && !generatingPortrait && (
              <div className="creator-portrait-actions">
                <button className="btn btn-primary" onClick={generatePortrait}>Generate Portrait</button>
                <button className="btn" onClick={() => goToStep(5)}>Skip Portrait</button>
              </div>
            )}

            <button className="btn creator-back" onClick={() => goToStep(3)}>← Back to Appearance</button>
          </div>
        )}

        {/* ═══ STEP 5: SPRITE (Simplified — CSS Fallback) ═══ */}
        {step === 5 && (
          <div className="creator-step">
            <h2 className="creator-step-title">Your Spirit Form</h2>
            <p className="creator-step-desc">Your soul takes shape in this realm...</p>

            <div className="creator-sprite-preview">
              <div className="creator-sprite-character" style={{
                '--skin': skinTone?.hex || '#D4A574',
                '--hair': hairColor?.hex || '#0a0a0a',
              }}>
                <div className="sprite-body">
                  <div className="sprite-head">
                    <div className="sprite-hair" />
                    <div className="sprite-face">
                      <div className="sprite-eyes">
                        <div className="sprite-eye" style={{ background: eyeColor?.hex || '#2980B9' }} />
                        <div className="sprite-eye" style={{ background: eyeColor?.hex || '#2980B9' }} />
                      </div>
                    </div>
                  </div>
                  <div className="sprite-torso" />
                  <div className="sprite-legs" />
                </div>
                <div className="sprite-aura" />
              </div>
              <p className="creator-sprite-note">
                <em>Your spirit's form is stabilizing... Full sprite animation will manifest during your journey.</em>
              </p>
            </div>

            <div className="creator-nav-row">
              <button className="btn" onClick={() => goToStep(4)}>← Back</button>
              <button className="btn btn-primary" onClick={() => { goToStep(6); generateBackstory(); }}>
                Accept Form →
              </button>
            </div>
          </div>
        )}

        {/* ═══ STEP 6: BACKSTORY ═══ */}
        {step === 6 && (
          <div className="creator-step">
            <h2 className="creator-step-title">The Story of Your Soul</h2>

            {generatingBackstory ? (
              <div className="creator-loading">
                <div className="loading-spinner" />
                <p className="loading-text">Your story is being woven from the threads of memory...</p>
              </div>
            ) : backstory ? (
              <>
                <div className="creator-backstory-scroll">
                  <p className="creator-backstory-text">{backstory.fullNarrative}</p>

                  <div className="creator-backstory-section">
                    <h3>Soul Memento</h3>
                    <p className="creator-memento">{backstory.soulMementoDescription}</p>
                    <p className="creator-memento-effect">{backstory.soulMementoEffect}</p>
                  </div>

                  <div className="creator-backstory-section">
                    <h3>Personality</h3>
                    <div className="creator-trait-grid">
                      <div className="creator-trait"><strong>Strength:</strong> {backstory.personalityProfile?.strength}</div>
                      <div className="creator-trait"><strong>Flaw:</strong> {backstory.personalityProfile?.flaw}</div>
                      <div className="creator-trait"><strong>Fear:</strong> {backstory.personalityProfile?.fear}</div>
                      <div className="creator-trait"><strong>Desire:</strong> {backstory.personalityProfile?.desire}</div>
                    </div>
                  </div>
                </div>

                <button className="btn btn-primary creator-final-btn" onClick={finalizeCharacter}>
                  ✦ Enter the Spiritual Realm ✦
                </button>
              </>
            ) : (
              <button className="btn btn-primary" onClick={generateBackstory}>Generate Backstory</button>
            )}

            <button className="btn creator-back" onClick={() => goToStep(5)}>← Back</button>
          </div>
        )}
        </div>

        {/* Live Character Preview — always visible */}
        <div className="creator-preview-sidebar glass">
          <CharacterPreview
            name={name}
            gender={gender}
            bodyType={bodyType}
            skinTone={skinTone}
            hairStyle={hairStyle}
            hairColor={hairColor}
            faceShape={faceShape}
            eyeColor={eyeColor}
            features={features}
            portrait={portrait}
          />
        </div>
      </div>
    </div>
  );
}
