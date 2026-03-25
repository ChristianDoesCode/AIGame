/* ═══════════════════════════════════════════════════════════ */
/* COMBAT SYSTEM — Turn-based combat engine (Part 4.3)       */
/* ═══════════════════════════════════════════════════════════ */

import { geminiJsonCall, selectModel } from '../services/geminiService.js';

// ─── COMBAT STATE ───
export function initCombat(player, enemies, location) {
  const participants = [
    {
      id: 'player',
      name: player.name,
      type: 'player',
      hp: player.health,
      maxHp: player.maxHealth,
      se: player.soulEnergy,
      stats: {
        strength: player.strength, agility: player.agility,
        spirit: player.spirit, willpower: player.willpower, luck: player.luck,
      },
      weapon: player.weapon,
      abilities: player.abilities || [],
      statusEffects: [],
      isAlive: true,
    },
    ...enemies.map((e, i) => ({
      id: e.id || `enemy_${i}`,
      name: e.name,
      type: 'enemy',
      hp: e.stats?.hp || 50 + (e.level || 1) * 10,
      maxHp: e.stats?.hp || 50 + (e.level || 1) * 10,
      stats: e.stats || { strength: 8, agility: 8, spirit: 5 },
      abilities: e.abilities || [],
      element: e.element || null,
      lootTable: e.lootTable || [],
      statusEffects: [],
      isAlive: true,
    })),
  ];

  // Initiative order (by agility with random variance)
  const initiative = participants
    .map(p => ({ ...p, init: (p.stats.agility || 8) + Math.random() * 10 }))
    .sort((a, b) => b.init - a.init);

  return {
    participants: initiative,
    round: 1,
    currentTurnIndex: 0,
    log: [],
    isOver: false,
    victor: null,
    location: location?.name || 'Unknown',
    battlefieldDescription: location?.description || 'A contested area in the spiritual realm.',
  };
}

// ─── DAMAGE CALCULATION ───
export function calculateDamage(attacker, defender, action) {
  const basePower = action.power || 10;
  const statMod = action.type === 'physical'
    ? (attacker.stats.strength || 10) / 10
    : (attacker.stats.spirit || 10) / 10;

  const weaponBonus = attacker.weapon?.stats?.damage
    ? attacker.weapon.stats.damage / 10
    : 1.0;

  // Elemental multiplier
  let elementalMult = 1.0;
  if (action.element && defender.element) {
    const advantages = {
      fire: 'nature', nature: 'water', water: 'fire',
      light: 'dark', dark: 'light',
      spirit: 'corruption', corruption: 'spirit',
    };
    if (advantages[action.element] === defender.element) elementalMult = 1.5;
    else if (advantages[defender.element] === action.element) elementalMult = 0.5;
  }

  // Critical hit
  const critChance = 5 + (attacker.stats.luck || 0);
  const isCrit = Math.random() * 100 < critChance;
  const critMult = isCrit ? 1.5 : 1.0;

  // Defense
  const defense = (defender.stats.willpower || 0) * 0.3;

  const rawDamage = (basePower * statMod * weaponBonus) * elementalMult * critMult;
  const finalDamage = Math.max(1, Math.round(rawDamage - defense));

  return { damage: finalDamage, isCrit, elementalMult, wasEffective: elementalMult > 1 };
}

// ─── GENERATE COMBAT ACTIONS VIA AI ───
export async function generateCombatActions(apiKey, combatState) {
  const player = combatState.participants.find(p => p.type === 'player');
  const enemies = combatState.participants.filter(p => p.type === 'enemy' && p.isAlive);

  try {
    const result = await geminiJsonCall({
      apiKey,
      model: selectModel('standard'),
      systemPrompt: 'You are the combat narrator for a spiritual realm RPG. Generate tactical, contextual combat actions.',
      userPrompt: `Combat Round ${combatState.round}. Battlefield: ${combatState.battlefieldDescription}.
Player: ${player.name} (HP:${player.hp}/${player.maxHp}, SE:${player.se}). Weapon: ${player.weapon?.name || 'fists'}.
Enemies: ${enemies.map(e => `${e.name} (HP:${e.hp}/${e.maxHp})`).join(', ')}.
Recent: ${combatState.log.slice(-3).join(' ')}

Generate 4-8 combat actions. Include: 1 basic attack, 1 defensive, 1 ability (if player has abilities), 1 creative/environmental, 1 diplomatic (if possible). Return JSON:
{
  "battleDescription": "1-2 sentences describing the current battlefield state",
  "actions": [
    {"id":"a1","text":"Action description (max 10 words)","type":"physical|magical|defensive|creative|diplomatic|flee","power":1-20,"seCost":0,"riskLevel":"safe|moderate|dangerous","element":null}
  ]
}`,
      temperature: 0.85,
      maxTokens: 800,
    });

    return result;
  } catch (err) {
    return {
      battleDescription: 'The battle rages on around you.',
      actions: [
        { id: 'a1', text: 'Strike with your weapon', type: 'physical', power: 10, seCost: 0, riskLevel: 'safe' },
        { id: 'a2', text: 'Dodge and observe', type: 'defensive', power: 0, seCost: 0, riskLevel: 'safe' },
        { id: 'a3', text: 'Channel soul energy into an attack', type: 'magical', power: 15, seCost: 10, riskLevel: 'moderate' },
        { id: 'a4', text: 'Attempt to flee', type: 'flee', power: 0, seCost: 0, riskLevel: 'moderate' },
      ],
    };
  }
}

// ─── PROCESS PLAYER ACTION ───
export function processPlayerAction(combatState, action) {
  const player = combatState.participants.find(p => p.type === 'player');
  const enemies = combatState.participants.filter(p => p.type === 'enemy' && p.isAlive);
  const log = [...combatState.log];
  let updated = { ...combatState };

  if (action.type === 'flee') {
    const fleeChance = 40 + player.stats.agility * 2;
    if (Math.random() * 100 < fleeChance) {
      log.push(`${player.name} escapes the battle!`);
      updated.isOver = true;
      updated.victor = 'fled';
    } else {
      log.push(`${player.name} tries to flee but is blocked!`);
    }
  } else if (action.type === 'defensive') {
    player.statusEffects.push({ name: 'Defending', duration: 1, effect: 'defense+50%' });
    log.push(`${player.name} takes a defensive stance.`);
  } else if (action.type === 'diplomatic') {
    log.push(`${player.name} attempts diplomacy...`);
    // Diplomacy success based on charisma
    // Handled by AI in narrative resolution
  } else {
    // Attack
    const target = enemies[0]; // Primary target
    if (!target) return updated;

    // Check SE cost
    if (action.seCost && player.se < action.seCost) {
      log.push(`Not enough Soul Energy for ${action.text}!`);
      return { ...updated, log };
    }

    if (action.seCost) player.se -= action.seCost;

    const { damage, isCrit, wasEffective } = calculateDamage(player, target, action);
    target.hp = Math.max(0, target.hp - damage);

    let damageMsg = `${player.name} deals ${damage} damage to ${target.name}`;
    if (isCrit) damageMsg += ' (CRITICAL!)';
    if (wasEffective) damageMsg += ' (Super effective!)';
    log.push(damageMsg);

    if (target.hp <= 0) {
      target.isAlive = false;
      log.push(`${target.name} is defeated!`);
    }
  }

  // Check victory
  if (enemies.every(e => !e.isAlive)) {
    updated.isOver = true;
    updated.victor = 'player';
    log.push('Victory! All enemies have been defeated.');
  }

  updated.log = log;
  return updated;
}

// ─── PROCESS ENEMY TURNS ───
export function processEnemyTurns(combatState) {
  const player = combatState.participants.find(p => p.type === 'player');
  const enemies = combatState.participants.filter(p => p.type === 'enemy' && p.isAlive);
  const log = [...combatState.log];
  let updated = { ...combatState };

  enemies.forEach(enemy => {
    // Simple AI: attack player
    const action = {
      type: 'physical',
      power: 8 + Math.floor(Math.random() * 8),
      element: enemy.element,
    };

    const { damage, isCrit } = calculateDamage(enemy, player, action);
    player.hp = Math.max(0, player.hp - damage);

    let msg = `${enemy.name} attacks for ${damage} damage`;
    if (isCrit) msg += ' (CRITICAL!)';
    log.push(msg);

    if (player.hp <= 0) {
      player.isAlive = false;
      updated.isOver = true;
      updated.victor = 'enemy';
      log.push(`${player.name} has fallen!`);
    }
  });

  updated.log = log;
  updated.round += 1;
  return updated;
}

// ─── COMBAT REWARDS ───
export function calculateRewards(combatState, playerLevel) {
  const defeatedEnemies = combatState.participants
    .filter(p => p.type === 'enemy' && !p.isAlive);

  const xp = defeatedEnemies.reduce((sum, e) => sum + (10 + (e.stats?.level || 1) * 5), 0);
  const soulFragments = defeatedEnemies.reduce((sum) => sum + Math.floor(Math.random() * 5) + 1, 0);

  return {
    xp,
    currencies: { soulFragments },
    loot: defeatedEnemies.flatMap(e => e.lootTable || []),
  };
}

// ─── DEATH / RESPAWN ───
export function processPlayerDeath(player) {
  const currencyLoss = Math.floor((player.currencies?.soulFragments || 0) * 0.1);

  return {
    ...player,
    health: Math.floor(player.maxHealth * 0.5),
    soulEnergy: Math.floor(player.maxSoulEnergy * 0.5),
    corruption: Math.min(100, player.corruption + 1),
    deaths: (player.deaths || 0) + 1,
    currencies: {
      ...player.currencies,
      soulFragments: Math.max(0, (player.currencies?.soulFragments || 0) - currencyLoss),
    },
  };
}
