/**
 * @fileoverview Shared Sensory Pacing & Reward Governor.
 * Prevents visual fatigue / habituation via global & per-entity emote cooldowns,
 * a Deep-Focus Shield during active Pomodoro sprints, and diminishing poke decay.
 */

export const GLOBAL_EMOTE_COOLDOWN_MS = 15000;
export const ENTITY_EMOTE_COOLDOWN_MS = 30000;
export const ACTIVE_EMOTE_WINDOW_MS = 2200;
export const POKE_WINDOW_MS = 3000;
export const CALM_REST_COOLDOWN_MS = 45000;
export const TIER1_EMOTE_PROB = 0.28;

const state = {
  lastEmoteAt: 0,
  activeEmoteUntil: 0,
  /** @type {Record<string, number>} */
  perEntityCooldowns: {},
  /** @type {Record<string, { count: number, lastAt: number }>} */
  pokes: {},
  suppressedCount: 0,
  grantedByTier: { 0: 0, 1: 0, 2: 0, 3: 0 }
};

export function resetRewardPacing() {
  state.lastEmoteAt = 0;
  state.activeEmoteUntil = 0;
  state.perEntityCooldowns = {};
  state.pokes = {};
  state.suppressedCount = 0;
  state.grantedByTier = { 0: 0, 1: 0, 2: 0, 3: 0 };
}

export function getRewardPacingState() {
  return {
    lastEmoteAt: state.lastEmoteAt,
    activeEmoteUntil: state.activeEmoteUntil,
    perEntityCooldowns: { ...state.perEntityCooldowns },
    suppressedCount: state.suppressedCount,
    grantedByTier: { ...state.grantedByTier }
  };
}

/**
 * Gate pixel emotes and sparkle bursts by reward tier & cooldowns.
 * Physical micro-acknowledgements remain allowed while repetitive bubbles are suppressed.
 * @param {{ source?: string, entityId?: string, tier?: number, focusActive?: boolean, now?: number, roll?: number }} [opts]
 */
export function requestSensoryReward(opts = {}) {
  const tier = Math.max(0, Math.min(3, Number(opts.tier ?? 1)));
  const entityId = String(opts.entityId || 'global');
  const now = Number.isFinite(opts.now) ? opts.now : Date.now();
  const focusActive = Boolean(opts.focusActive);

  if (tier === 0) {
    state.suppressedCount++;
    return { allowed: true, showEmote: false, showSparkle: false, reason: 'ambient_quiet' };
  }

  // Tier 2 (Milestone Lift) & Tier 3 (Peak Capstone) always grant clean celebratory lift
  if (tier >= 2) {
    state.lastEmoteAt = now;
    state.activeEmoteUntil = now + ACTIVE_EMOTE_WINDOW_MS;
    state.perEntityCooldowns[entityId] = now + ENTITY_EMOTE_COOLDOWN_MS;
    state.grantedByTier[tier] = (state.grantedByTier[tier] || 0) + 1;
    return {
      allowed: true,
      showEmote: true,
      showSparkle: true,
      reason: tier >= 3 ? 'peak_capstone' : 'milestone_lift'
    };
  }

  // Tier 1 (Routine micro-tactile)
  if (focusActive) {
    state.suppressedCount++;
    return { allowed: true, showEmote: false, showSparkle: false, reason: 'deep_focus_shield' };
  }

  const entityCooldownUntil = state.perEntityCooldowns[entityId] || 0;
  if (
    now < state.activeEmoteUntil
    || (state.lastEmoteAt > 0 && now - state.lastEmoteAt < GLOBAL_EMOTE_COOLDOWN_MS)
    || now < entityCooldownUntil
  ) {
    state.suppressedCount++;
    return { allowed: true, showEmote: false, showSparkle: false, reason: 'cooldown' };
  }

  const roll = typeof opts.roll === 'number' ? opts.roll : Math.random();
  if (roll > TIER1_EMOTE_PROB) {
    state.suppressedCount++;
    return { allowed: true, showEmote: false, showSparkle: false, reason: 'prob_restraint' };
  }

  state.lastEmoteAt = now;
  state.activeEmoteUntil = now + ACTIVE_EMOTE_WINDOW_MS;
  state.perEntityCooldowns[entityId] = now + ENTITY_EMOTE_COOLDOWN_MS;
  state.grantedByTier[1] = (state.grantedByTier[1] || 0) + 1;
  return { allowed: true, showEmote: true, showSparkle: false, reason: 'micro_tactile' };
}

/**
 * Diminishing-returns poke decay: rapid repeated pokes de-escalate cleanly
 * ('first' -> 'trip' -> 'calm_rest' with 45s quiet cooldown).
 * @param {string} entityId
 * @param {number} [now]
 */
export function recordPoke(entityId, now = Date.now()) {
  const key = String(entityId || 'npc');
  const prev = state.pokes[key];
  const count = (prev && now - prev.lastAt <= POKE_WINDOW_MS) ? prev.count + 1 : 1;
  state.pokes[key] = { count, lastAt: now };

  if (count === 1) {
    const res = requestSensoryReward({ source: 'poke', entityId: key, tier: 1, now, roll: 0 });
    return { count: 1, stage: 'first', showEmote: res.showEmote };
  }
  if (count === 2) {
    return { count: 2, stage: 'trip', showEmote: false };
  }
  state.perEntityCooldowns[key] = now + CALM_REST_COOLDOWN_MS;
  return { count, stage: 'calm_rest', showEmote: false };
}
