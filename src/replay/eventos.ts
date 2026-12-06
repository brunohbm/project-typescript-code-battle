// Eventos derivados dos estados (acertos e bloqueios). Função pura: o render usa isto
// para efeitos, sem nunca mexer no estado.

import type { Estado } from "../motor/tipos";

export interface Evento {
  /** Índice do estado em que o evento aparece (igual a estado.frame). */
  frame: number;
  tipo: "acerto" | "bloqueio";
  /** Quem levou o golpe. */
  alvo: 0 | 1;
  dano: number;
}

export function extrairEventos(estados: Estado[]): Evento[] {
  const eventos: Evento[] = [];
  for (let f = 1; f < estados.length; f++) {
    const antes = estados[f - 1]!;
    const agora = estados[f]!;
    for (const alvo of [0, 1] as const) {
      const a = antes.lutadores[alvo];
      const b = agora.lutadores[alvo];
      if (b.vida < a.vida) eventos.push({ frame: f, tipo: "acerto", alvo, dano: a.vida - b.vida });
      else if (b.fase === "blockstun" && (a.fase !== "blockstun" || b.restante > a.restante)) {
        eventos.push({ frame: f, tipo: "bloqueio", alvo, dano: 0 });
      }
    }
  }
  return eventos;
}

/** Eventos que começaram até `frame` e ainda estão "vivos" (para efeitos com duração). */
export function eventosRecentes(eventos: Evento[], frame: number, duracao: number): Evento[] {
  return eventos.filter((e) => e.frame <= frame && frame - e.frame < duracao);
}
