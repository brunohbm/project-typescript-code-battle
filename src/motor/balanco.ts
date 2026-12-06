// Ferramentas de balanceamento: quanto cada escolha rende contra cada resposta.

import { punidor } from "../bots/exemplos";
import { estadoInicial, passo } from "./passo";
import { FRAME_DATA } from "./regras";
import type { Decisao, DecisoesDoFrame, Estado, Golpe } from "./tipos";

export const OPCOES: readonly Golpe[] = ["ataque", "agarrao", "defesa"];

/** Depois da primeira escolha, os dois jogam como o punidor: defendem e punem o que dá. */
function depois(eu: 0 | 1, e: Estado): Decisao {
  const rngNaoUsado = () => 0;
  return punidor(
    { frame: e.frame, eu: e.lutadores[eu], oponente: e.lutadores[eu === 0 ? 1 : 0], golpes: FRAME_DATA },
    rngNaoUsado,
  );
}

/**
 * Uma troca a partir do neutro: A escolhe `a`, B escolhe `b`, no mesmo frame.
 * Depois os dois jogam "defende e pune". Devolve o saldo de A: dano causado − dano sofrido.
 */
export function troca(a: Decisao, b: Decisao, frames = 180): number {
  let e = estadoInicial();
  let primeira = true;
  for (let f = 0; f < frames && e.vencedor === null; f++) {
    const d: DecisoesDoFrame = [null, null];
    if (e.hitstop === 0) {
      for (const i of [0, 1] as const) {
        if (e.lutadores[i].fase !== "livre") continue;
        d[i] = primeira ? (i === 0 ? a : b) : depois(i, e);
      }
      if (d[0] || d[1]) primeira = false;
    }
    e = passo(e, d);
  }
  const [la, lb] = e.lutadores;
  return (100 - lb.vida) - (100 - la.vida);
}

/** Probabilidade de cada escolha do oponente. Soma 1. */
export type Perfil = Record<Golpe, number>;

export const PERFIS: Record<string, Perfil> = {
  "defende pouco": { ataque: 0.45, agarrao: 0.45, defesa: 0.1 },
  "defende muito": { ataque: 0.2, agarrao: 0.2, defesa: 0.6 },
};

/** Valor esperado de escolher `golpe` contra um oponente com esse perfil. */
export function valorEsperado(golpe: Golpe, perfil: Perfil): number {
  return OPCOES.reduce((soma, resposta) => soma + perfil[resposta] * troca(golpe, resposta), 0);
}

/** Golpes que rendem mais que zero contra TODOS os perfis: estratégia dominante. */
export function dominantes(perfis: Perfil[] = Object.values(PERFIS)): Golpe[] {
  return OPCOES.filter((g) => perfis.every((p) => valorEsperado(g, p) > 0));
}
