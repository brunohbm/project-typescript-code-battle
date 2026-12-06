import type { Decisao, FrameData, Golpe } from "./tipos";

export const VERSAO_MOTOR = "0.1.0";

export const FPS = 60;
export const VIDA_INICIAL = 100;
/** 99 segundos de luta, contados em frames. */
export const LIMITE_DE_FRAMES = 99 * FPS;
/** Quanto dura um "esperar". Sem isso o bot seria chamado em todo frame. */
export const FRAMES_ESPERANDO = 6;

// Triângulo: ataque vence agarrão (é mais rápido), agarrão vence defesa
// (ignora o bloqueio), defesa vence ataque (bloqueia e pune).
export const FRAME_DATA: Record<Golpe, FrameData> = {
  ataque: { startup: 4, ativo: 2, recovery: 14, dano: 10, hitstun: 16, blockstun: 6, hitstop: 8 },
  agarrao: { startup: 6, ativo: 2, recovery: 20, dano: 14, hitstun: 24, blockstun: 0, hitstop: 10 },
  defesa: { startup: 2, ativo: 18, recovery: 6, dano: 0, hitstun: 0, blockstun: 0, hitstop: 0 },
};

export const DECISOES_VALIDAS: readonly Decisao[] = ["ataque", "agarrao", "defesa", "esperar"];

export function decisaoValida(valor: unknown): valor is Decisao {
  return typeof valor === "string" && (DECISOES_VALIDAS as readonly string[]).includes(valor);
}

/**
 * Vantagem de quem ATACOU, em frames, quando o golpe é bloqueado no 1º frame ativo.
 * Negativa = o atacante sai depois de quem defendeu. Ex.: ataque = 6 − (2 + 14) = −10:
 * quem defendeu fica livre 10 frames antes.
 */
export function vantagemNoBloqueio(golpe: "ataque" | "agarrao"): number {
  const fd = FRAME_DATA[golpe];
  return fd.blockstun - (fd.ativo + fd.recovery);
}

/**
 * Punível quando defendido: startup ≤ −vantagem (com igual, pune).
 * No frame em que o atacante sairia do recovery, o golpe do defensor já acerta,
 * porque o passo avança os timers antes de verificar os acertos.
 */
export function punivel(golpe: "ataque" | "agarrao", startupDoPunidor: number): boolean {
  return startupDoPunidor <= -vantagemNoBloqueio(golpe);
}

// Limites da sandbox. Fazem parte das regras: mudar um deles muda o resultado das lutas,
// então muda também a VERSAO_MOTOR.

/**
 * Orçamento de CPU por turno, em "ticks" do QuickJS. O interpretador chama o
 * interrupt handler a cada ~10 mil operações; contamos as chamadas, não o tempo.
 * Assim o limite é igual em qualquer máquina.
 */
export const LIMITE_DE_TICKS_POR_TURNO = 100;
/** Orçamento para carregar o código (o topo do arquivo do dev). */
export const LIMITE_DE_TICKS_NA_CARGA = 200;
/** Memória fixa por bot. */
export const LIMITE_DE_MEMORIA = 16 * 1024 * 1024;
export const LIMITE_DE_PILHA = 256 * 1024;
