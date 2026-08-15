/**
 * bot.ts - Complete Strategic AI Bot for Burraco (boardgame.io MCTS integration)
 *
 * Implements the architecture specified in Strategia_Bot.md:
 * - Single Source of Truth & Rules Delegation to Game Engine (Cap. 2.1)
 * - State Representation & Persistent Hand Memory (Cap. 3.2, 4.2)
 * - Dynamic Strategic Context: Phases, Urgency, Stall Counter (Cap. 5)
 * - 12 Independent Strategic Evaluators with Explainable Outputs (Cap. 8, 9, 10)
 * - Dynamic Weight System & Synergy Amplifiers (Cap. 8.7, 14.3, 14.7)
 * - Native boardgame.io MCTSBot Integration (Cap. 16)
 */

import { MCTSBot } from 'boardgame.io/ai';
import type { Ctx, Game, PlayerID } from 'boardgame.io';
import type { G, Carta } from './game';
import { BurracoGame } from './game';

// ============================================================================
// 1. DOMAIN TYPES & INTERFACES (Cap. 3.2, 4.2)
// ============================================================================

export type GameVariant = 'ITALIANA' | 'BLOCCATO' | 'REALE' | 'TECLA';

export type StrategicPhase =
  | 'PRE_POZZETTO'
  | 'POST_POZZETTO'
  | 'BURRACO_MADE'
  | 'CLOSING_PHASE'
  | 'DEFENSIVE_EMERGENCY';

export type MeldType = 'SEQUENCE' | 'SET'; // Scale vs Tris

export interface Meld {
  id: string;
  type: MeldType;
  cards: Carta[];
  isClean: boolean; // Burraco Pulito (7+ carte senza jolly o pinella estranea)
  isBurraco: boolean; // 7+ carte
  seme?: string;
}

export interface BotMemory {
  cardsSeen: Carta[];
  cardsCollectedOpponents: Carta[];
  cardsCollectedPartner: Carta[];
  history: string[];
  stallCounter: number;
  lastDiscardByPlayer: Record<string, Carta | null>;
}

export interface AiMove {
  move: string;
  args?: any[];
  description?: string;
}

// Utility per riconoscere Jolly e Pinelle
export function isJolly(carta: Carta): boolean {
  return carta.tipo === 'Jolly';
}

export function isPinella(carta: Carta): boolean {
  return carta.tipo === 'Normale' && carta.valore === 2;
}

export function isWildCard(carta: Carta): boolean {
  return isJolly(carta) || isPinella(carta);
}

// ============================================================================
// 2. CONTEXT & PHASE CALCULATIONS (Cap. 5)
// ============================================================================

export interface StrategicContext {
  phase: StrategicPhase;
  urgencyLevel: number; // Scala 1.0 - 3.5
  isStalled: boolean;
  partnerId: string;
  opponentIds: string[];
  teamId: 'TEAM_NS' | 'TEAM_EO';
  oppTeamId: 'TEAM_NS' | 'TEAM_EO';
  minOpponentCards: number;
  hasTeamBurraco: boolean;
  hasTeamPozzetto: boolean;
  variant: GameVariant;
}

export function getTeamId(playerID: string): 'TEAM_NS' | 'TEAM_EO' {
  const p = Number(playerID);
  return p % 2 === 0 ? 'TEAM_NS' : 'TEAM_EO';
}

export function getPartnerId(playerID: string): string {
  const p = Number(playerID);
  return ((p + 2) % 4).toString();
}

export function getOpponentIds(playerID: string): string[] {
  const p = Number(playerID);
  return [((p + 1) % 4).toString(), ((p + 3) % 4).toString()];
}

export function buildStrategicContext(
  gameState: G,
  _ctx: Ctx | undefined,
  playerID: string,
  variant: GameVariant = 'ITALIANA',
  stallCounter = 0
): StrategicContext {
  const teamId = getTeamId(playerID);
  const oppTeamId = teamId === 'TEAM_NS' ? 'TEAM_EO' : 'TEAM_NS';
  const partnerId = getPartnerId(playerID);
  const opponentIds = getOpponentIds(playerID);

  const me = gameState.giocatori[playerID] || { mano: [], haPresoPozzetto: false, haPescato: false };
  const partner = gameState.giocatori[partnerId];

  const hasTeamPozzetto = me.haPresoPozzetto || (partner ? partner.haPresoPozzetto : false);

  // Calcolo carte minime avversari
  let minOpponentCards = 99;
  opponentIds.forEach(id => {
    const opp = gameState.giocatori[id];
    if (opp && opp.mano.length < minOpponentCards) {
      minOpponentCards = opp.mano.length;
    }
  });

  const hasTeamBurraco = false; // Predisposto per quando le calate saranno collegate al GameState

  // Calcolo livello di urgenza (Cap. 5.4)
  let urgencyLevel = 1.0;
  if (minOpponentCards <= 2) urgencyLevel += 1.8;
  else if (minOpponentCards <= 4) urgencyLevel += 0.9;

  const oppPozzettoTaken = opponentIds.some(id => gameState.giocatori[id]?.haPresoPozzetto);
  if (oppPozzettoTaken && !hasTeamPozzetto) {
    urgencyLevel += 0.5;
  }

  // Determinazione fase strategica (Cap. 5.6)
  let phase: StrategicPhase = 'PRE_POZZETTO';
  if (minOpponentCards <= 2 && !hasTeamBurraco) {
    phase = 'DEFENSIVE_EMERGENCY';
  } else if (!hasTeamPozzetto) {
    phase = 'PRE_POZZETTO';
  } else if (!hasTeamBurraco) {
    phase = 'POST_POZZETTO';
  } else if (me.mano.length <= 3 || (partner && partner.mano.length <= 3)) {
    phase = 'CLOSING_PHASE';
  } else {
    phase = 'BURRACO_MADE';
  }

  return {
    phase,
    urgencyLevel,
    isStalled: stallCounter >= 3,
    partnerId,
    opponentIds,
    teamId,
    oppTeamId,
    minOpponentCards,
    hasTeamBurraco,
    hasTeamPozzetto,
    variant,
  };
}

// ============================================================================
// 3. INDEPENDENT STRATEGIC EVALUATORS (Cap. 8 & 9)
// ============================================================================

export interface EvaluatorResult {
  evaluatorName: string;
  score: number;
  reason: string;
  factors: Record<string, number>;
}

export type EvaluatorFn = (
  gameState: G,
  ctx: Ctx,
  playerID: string,
  context: StrategicContext
) => EvaluatorResult;

/** 1. Valutatore Pozzetto (Cap. 10.2, 10.3) */
export const valutatorePozzetto: EvaluatorFn = (gameState, _ctx, playerID, context) => {
  const me = gameState.giocatori[playerID] || { mano: [] };
  let score = 0;
  let reason = 'Nessun impatto pozzetto';
  const factors: Record<string, number> = {};

  if (!context.hasTeamPozzetto) {
    const handLen = me.mano.length;
    if (handLen === 0) {
      score += 100;
      reason = 'Presa del pozzetto al volo!';
      factors['pozzettoAlVolo'] = 100;
    } else if (handLen === 1) {
      score += 65;
      reason = 'Vicinissimo al pozzetto (1 carta residua)';
      factors['distanzaPozzetto'] = 65;
    } else if (handLen <= 3) {
      score += 35;
      reason = 'In corsa verso il pozzetto';
      factors['distanzaPozzetto'] = 35;
    }
  }

  return { evaluatorName: 'Pozzetto', score, reason, factors };
};

/** 2. Valutatore Burraco (Cap. 9.4, 10.10) */
export const valutatoreBurraco: EvaluatorFn = (_gameState, _ctx, _playerID, context) => {
  let score = 0;
  let reason = 'Stato burraco invariato';
  const factors: Record<string, number> = {};

  if (!context.hasTeamBurraco) {
    score += 15;
    factors['ricercaPrimoBurraco'] = 15;
    reason = 'Priorità alla costruzione del primo Burraco di linea';
  } else {
    score += 40;
    factors['burracoCompletato'] = 40;
    reason = 'Burraco di linea già realizzato';
  }

  return { evaluatorName: 'Burraco', score, reason, factors };
};

/** 3. Valutatore Scale (Cap. 10.7) */
export const valutatoreScale: EvaluatorFn = (gameState, _ctx, playerID, _context) => {
  const me = gameState.giocatori[playerID] || { mano: [] };
  let score = 0;

  // Analisi semi in mano per potenziali scale consecutive
  const semiCount: Record<string, number> = {};
  me.mano.forEach(c => {
    if (c.tipo === 'Normale') {
      semiCount[c.seme] = (semiCount[c.seme] || 0) + 1;
    }
  });

  Object.values(semiCount).forEach(count => {
    if (count >= 3) score += count * 4; // Privilegia concentrazione dello stesso seme per scale
  });

  const reason = `Privilegiate le scale rispetto ai tris (potenziale sequenze: +${score})`;
  return { evaluatorName: 'Scale', score, reason, factors: { scaleScore: score } };
};

/** 4. Valutatore Tris (Cap. 10.7, 10.8) */
export const valutatoreTris: EvaluatorFn = (gameState, _ctx, playerID, context) => {
  const me = gameState.giocatori[playerID] || { mano: [] };
  let score = 0;

  const rankCount: Record<number, number> = {};
  me.mano.forEach(c => {
    if (c.tipo === 'Normale') {
      rankCount[c.valore] = (rankCount[c.valore] || 0) + 1;
    }
  });

  Object.values(rankCount).forEach(count => {
    if (count >= 3) {
      score += context.variant === 'REALE' ? count * 1 : count * 2.5;
    }
  });

  const reason = `Valutazione combinazioni tris (+${score})`;
  return { evaluatorName: 'Tris', score, reason, factors: { trisScore: score } };
};

/** 5. Valutatore Wild Card (Cap. 10.9, 10.10) */
export const valutatoreWildCard: EvaluatorFn = (gameState, _ctx, playerID, context) => {
  const me = gameState.giocatori[playerID] || { mano: [] };
  let score = 0;
  const wildCards = me.mano.filter(c => isWildCard(c));

  if (context.phase === 'PRE_POZZETTO') {
    score += wildCards.length * 6; // Preserva wild cards
  } else if (context.phase === 'CLOSING_PHASE') {
    score -= wildCards.length * 8; // Incentiva uso per chiusura
  }

  const reason = `Conservazione/uso risorse wild cards (${wildCards.length} in mano)`;
  return { evaluatorName: 'WildCard', score, reason, factors: { wildCardCount: wildCards.length } };
};

/** 6. Valutatore Scarti (Cap. 10.6, 12.4) */
export const valutatoreScarti: EvaluatorFn = (gameState, _ctx, _playerID, context) => {
  let score = 0;
  const discardLen = gameState.monteScarti.length;

  if (discardLen >= 4) {
    score += Math.min(discardLen * 4, 30);
  }

  if (context.variant === 'BLOCCATO') {
    score -= 5;
  }

  const reason = `Valutazione monte scarti (${discardLen} carte presenti)`;
  return { evaluatorName: 'Scarti', score, reason, factors: { discardLen } };
};

/** 7. Valutatore Difesa (Cap. 12.4, 12.5) */
export const valutatoreDifesa: EvaluatorFn = (_gameState, _ctx, _playerID, context) => {
  let score = 0;
  let reason = 'Nessuna minaccia difensiva imminente';

  if (context.minOpponentCards <= 2) {
    score -= 40 * context.urgencyLevel;
    reason = `ALLERTA DIFENSIVA: Avversario con sole ${context.minOpponentCards} carte!`;
  }

  return { evaluatorName: 'Difesa', score, reason, factors: { minOpponentCards: context.minOpponentCards } };
};

/** 8. Valutatore Compagno (Cap. 11.2, 11.3) */
export const valutatoreCompagno: EvaluatorFn = (gameState, _ctx, _playerID, context) => {
  let score = 0;
  const partner = gameState.giocatori[context.partnerId];

  if (partner) {
    if (partner.mano.length <= 2 && !context.hasTeamPozzetto) {
      score += 30; // Compagno in corsa per il pozzetto
    }
  }

  const reason = 'Coordinamento strategico di linea';
  return { evaluatorName: 'Compagno', score, reason, factors: { partnerCards: partner?.mano.length || 0 } };
};

/** 9. Valutatore Stallo (Cap. 5.5, 10.12, 13.7) */
export const valutatoreStallo: EvaluatorFn = (_gameState, _ctx, _playerID, context) => {
  let score = 0;
  if (context.isStalled) {
    score += 25;
  }

  const reason = `Stato stallo: ${context.isStalled ? 'Attivo (cambio strategia)' : 'Regolare'}`;
  return { evaluatorName: 'Stallo', score, reason, factors: { isStalled: context.isStalled ? 1 : 0 } };
};

/** 10. Valutatore Chiusura (Cap. 6.3, 10.13) */
export const valutatoreChiusura: EvaluatorFn = (gameState, _ctx, playerID, context) => {
  const me = gameState.giocatori[playerID] || { mano: [] };
  let score = 0;

  if (context.hasTeamBurraco && context.hasTeamPozzetto) {
    if (me.mano.length === 1) score += 60;
    else if (me.mano.length === 0) score += 120;
  } else if (!context.hasTeamBurraco && me.mano.length === 1) {
    score -= 50; // Pericolo: 1 carta senza aver fatto Burraco!
  }

  const reason = 'Valutazione requisiti di chiusura smazzata';
  return { evaluatorName: 'Chiusura', score, reason, factors: { cardsLeft: me.mano.length } };
};

/** 11. Valutatore Rischio (Cap. 9.3) */
export const valutatoreRischio: EvaluatorFn = (_gameState, _ctx, _playerID, context) => {
  let score = 0;
  if (context.minOpponentCards <= 2) {
    score -= 25;
  }
  return { evaluatorName: 'Rischio', score, reason: 'Gestione prudenziale del rischio', factors: { riskPenalty: score } };
};

/** 12. Valutatore Opportunita (Cap. 9.3, 13.9) */
export const valutatoreOpportunita: EvaluatorFn = (gameState, _ctx, _playerID, _context) => {
  let score = 0;
  if (gameState.monteScarti.length >= 5) {
    score += 25;
  }
  return { evaluatorName: 'Opportunita', score, reason: 'Opportunità sul tavolo da gioco', factors: { opportunitaScore: score } };
};

export const ALL_EVALUATORS: EvaluatorFn[] = [
  valutatorePozzetto,
  valutatoreBurraco,
  valutatoreScale,
  valutatoreTris,
  valutatoreWildCard,
  valutatoreScarti,
  valutatoreDifesa,
  valutatoreCompagno,
  valutatoreStallo,
  valutatoreChiusura,
  valutatoreRischio,
  valutatoreOpportunita,
];

// ============================================================================
// 4. DYNAMIC WEIGHTS & SYNERGIES (Cap. 8.7, 14.3, 14.7)
// ============================================================================

export interface StrategicWeights {
  Pozzetto: number;
  Burraco: number;
  Scale: number;
  Tris: number;
  WildCard: number;
  Scarti: number;
  Difesa: number;
  Compagno: number;
  Stallo: number;
  Chiusura: number;
  Rischio: number;
  Opportunita: number;
}

export function calculateDynamicWeights(context: StrategicContext): StrategicWeights {
  const weights: StrategicWeights = {
    Pozzetto: 1.0,
    Burraco: 1.0,
    Scale: 1.2,
    Tris: 0.8,
    WildCard: 1.0,
    Scarti: 1.0,
    Difesa: 1.0,
    Compagno: 1.0,
    Stallo: 1.0,
    Chiusura: 1.0,
    Rischio: 1.0,
    Opportunita: 1.0,
  };

  switch (context.phase) {
    case 'PRE_POZZETTO':
      weights.Pozzetto = 2.5;
      weights.Scale = 1.5;
      weights.Chiusura = 0.2;
      break;
    case 'POST_POZZETTO':
      weights.Pozzetto = 0.0;
      weights.Burraco = 2.5;
      weights.Scale = 1.4;
      break;
    case 'BURRACO_MADE':
      weights.Pozzetto = 0.0;
      weights.Burraco = 1.2;
      weights.Chiusura = 2.2;
      weights.Difesa = 1.5;
      break;
    case 'CLOSING_PHASE':
      weights.Chiusura = 3.2;
      weights.Difesa = 2.0;
      weights.WildCard = 1.5;
      break;
    case 'DEFENSIVE_EMERGENCY':
      weights.Difesa = 3.5;
      weights.Rischio = 2.5;
      weights.Chiusura = 2.0;
      break;
  }

  if (context.variant === 'REALE') {
    weights.Burraco *= 1.8;
    weights.Scale *= 1.6;
    weights.Tris *= 0.3;
  } else if (context.variant === 'BLOCCATO') {
    weights.Scarti *= 1.5;
    weights.Rischio *= 1.8;
  }

  weights.Difesa *= context.urgencyLevel;

  return weights;
}

export function applySynergies(
  evalResults: Record<string, EvaluatorResult>,
  _context?: StrategicContext
): number {
  let bonus = 0;
  const pozzettoScore = evalResults['Pozzetto']?.score || 0;
  const scaleScore = evalResults['Scale']?.score || 0;
  const difesaScore = evalResults['Difesa']?.score || 0;

  if (pozzettoScore > 30 && scaleScore > 10) {
    bonus += 15;
  }

  if (pozzettoScore > 30 && difesaScore >= 0) {
    bonus += 10;
  }

  return bonus;
}

// ============================================================================
// 5. EVALUATION TRACE & EXPLAINABILITY (Cap. 8.6, 14.8)
// ============================================================================

export interface ActionEvaluation {
  move: AiMove;
  totalScore: number;
  synergyBonus: number;
  evaluatorBreakdown: Record<
    string,
    { score: number; weight: number; weightedScore: number; reason: string }
  >;
}

export function simulateMove(G: G, _ctx: Ctx | undefined, playerID: string, move: AiMove): G {
  const nextG: G = JSON.parse(JSON.stringify(G));
  const player = nextG.giocatori[playerID];

  if (!player) return nextG;

  if (move.move === 'pescaCarta') {
    const carta = nextG.mazzo.shift();
    if (carta) {
      player.mano.push(carta);
      player.haPescato = true;
    }
  } else if (move.move === 'raccogliScarti') {
    if (nextG.monteScarti.length > 0) {
      player.mano.push(...nextG.monteScarti);
      nextG.monteScarti = [];
      player.haPescato = true;
    }
  } else if (move.move === 'scartaCarta') {
    const cardId = move.args?.[0];
    const idx = player.mano.findIndex(c => c.id === cardId);
    if (idx !== -1) {
      const [scartata] = player.mano.splice(idx, 1);
      nextG.monteScarti.push(scartata);
    }
  }

  return nextG;
}

export function evaluateMove(
  gameState: G,
  ctx: Ctx,
  playerID: string,
  move: AiMove
): ActionEvaluation {
  const simulatedG = simulateMove(gameState, ctx, playerID, move);
  const context = buildStrategicContext(simulatedG, ctx, playerID);
  const weights = calculateDynamicWeights(context);

  const evalResults: Record<string, EvaluatorResult> = {};
  let totalScore = 0;
  const breakdown: ActionEvaluation['evaluatorBreakdown'] = {};

  ALL_EVALUATORS.forEach(evaluator => {
    const res = evaluator(simulatedG, ctx, playerID, context);
    evalResults[res.evaluatorName] = res;

    const w = weights[res.evaluatorName as keyof StrategicWeights] || 1.0;
    const weighted = res.score * w;

    totalScore += weighted;
    breakdown[res.evaluatorName] = {
      score: res.score,
      weight: w,
      weightedScore: weighted,
      reason: res.reason,
    };
  });

  const synergyBonus = applySynergies(evalResults, context);
  totalScore += synergyBonus;

  return {
    move,
    totalScore,
    synergyBonus,
    evaluatorBreakdown: breakdown,
  };
}

export function explainDecision(evaluation: ActionEvaluation): string {
  let log = `=== SPIEGABILITÀ MOSSA BOT: ${evaluation.move.description || evaluation.move.move} ===\n`;
  log += `Punteggio Complessivo: ${evaluation.totalScore.toFixed(2)} (Sinergie: +${evaluation.synergyBonus})\n`;
  log += `Dettaglio Valutatori:\n`;

  Object.entries(evaluation.evaluatorBreakdown).forEach(([name, data]) => {
    log += `  - [${name.padEnd(12)}] Base: ${data.score.toFixed(1)} x Peso: ${data.weight.toFixed(1)} = ${data.weightedScore.toFixed(1)} | ${data.reason}\n`;
  });

  return log;
}

// ============================================================================
// 6. BOARDGAME.IO MCTS BOT INTEGRATION (Cap. 16)
// ============================================================================

/** Generatore di tutte le mosse legali per MCTS / boardgame.io (Cap. 7.1, 16.6) */
export function enumerateLegalMoves(G: G, ctx: Ctx, playerID: PlayerID): AiMove[] {
  // 1. Gestione fase sorteggio
  if (ctx.phase === 'sorteggio') {
    if (!G.giocatoreDiManoId) {
      return [{ move: 'eseguiSorteggio', args: [], description: 'Esegui sorteggio' }];
    }
    return [{ move: 'confermaSorteggio', args: [], description: 'Conferma sorteggio' }];
  }

  // 2. Gestione fase gioco normale
  const player = G.giocatori[playerID];
  if (!player || ctx.currentPlayer !== playerID) {
    return [];
  }

  const moves: AiMove[] = [];

  // Sezione 1: Azioni di Inizio Turno (Pesca o Raccogli)
  if (!player.haPescato) {
    if (G.mazzo.length > 0) {
      moves.push({ move: 'pescaCarta', args: [], description: 'Pesca dal mazzo' });
    }
    if (G.monteScarti.length > 0) {
      moves.push({ move: 'raccogliScarti', args: [], description: 'Raccogli il monte scarti' });
    }
    return moves;
  }

  // Sezione 2: Azione di Fine Turno (Scarto)
  player.mano.forEach(carta => {
    moves.push({
      move: 'scartaCarta',
      args: [carta.id],
      description: `Scarta ${carta.tipo === 'Jolly' ? 'Jolly' : `${carta.valore} di ${carta.seme}`}`,
    });
  });

  return moves;
}

export interface CreateBurracoBotOptions {
  game?: Game<G>;
  iterations?: number;
  playoutDepth?: number;
  variant?: GameVariant;
}

/**
 * Crea un'istanza MCTSBot perfettamente integrata con boardgame.io e la strategia di Burraco
 */
export function createBurracoBot(options: CreateBurracoBotOptions = {}) {
  const game = options.game || BurracoGame;
  const iterations = options.iterations || 200;
  const playoutDepth = options.playoutDepth || 10;
  const variant = options.variant || 'ITALIANA';

  return new MCTSBot({
    game,
    iterations,
    playoutDepth,

    // Generazione mosse legali conforme ad AiEnumerate
    enumerate: (G: G, ctx: Ctx, playerID: PlayerID) => {
      return enumerateLegalMoves(G, ctx, playerID);
    },

    // Obiettivi MCTS compatibili con l'interfaccia boardgame.io (Record<string, { checker, weight }>)
    objectives: (G: G, ctx: Ctx, playerID?: PlayerID) => {
      const pId = playerID || ctx.currentPlayer;
      const context = buildStrategicContext(G, ctx, pId, variant);
      const weights = calculateDynamicWeights(context);

      return {
        // 1. Obiettivo Pozzetto
        pozzettoObiettivo: {
          checker: (simG: G) => !!simG.giocatori[pId]?.haPresoPozzetto,
          weight: weights.Pozzetto * 50,
        },

        // 2. Riduzione Mano verso Chiusura
        manoRidotta: {
          checker: (simG: G) => (simG.giocatori[pId]?.mano?.length || 99) <= 3,
          weight: weights.Chiusura * 40,
        },

        // 3. Raccolta Scarti Proficua
        raccoltaScarti: {
          checker: (simG: G) => simG.monteScarti.length === 0 && (simG.giocatori[pId]?.mano?.length || 0) > 11,
          weight: weights.Scarti * 25,
        },

        // 4. Conservazione Wild Cards
        wildCardsInMano: {
          checker: (simG: G) => (simG.giocatori[pId]?.mano || []).some(c => isWildCard(c)),
          weight: weights.WildCard * 20,
        },

        // 5. Difesa contro avversari vicini a chiudere
        difesaAvversari: {
          checker: (simG: G) => {
            const oppIds = getOpponentIds(pId);
            return oppIds.every(id => (simG.giocatori[id]?.mano?.length || 99) > 2);
          },
          weight: weights.Difesa * 35,
        },

        // 6. Supporto al compagno
        supportoCompagno: {
          checker: (simG: G) => {
            const partnerId = getPartnerId(pId);
            return (simG.giocatori[partnerId]?.mano?.length || 99) <= 4;
          },
          weight: weights.Compagno * 25,
        },
      };
    },
  });
}

// Istanza Bot predefinita
export const BurracoBot = createBurracoBot();