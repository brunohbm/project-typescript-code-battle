import type { Bot } from "../motor/tipos";

/** Sempre ataca. Perde para quem defende e pune. */
export const agressivo: Bot = () => "ataque";

/** Escolhe ao acaso, mas só pelo rng() que recebeu. */
export const aleatorio: Bot = (_visao, rng) => {
  const r = rng();
  if (r < 0.4) return "ataque";
  if (r < 0.7) return "agarrao";
  if (r < 0.9) return "defesa";
  return "esperar";
};

/** Startup do ataque. Repetido aqui porque o bot só enxerga a visão, não o motor. */
const STARTUP_DO_ATAQUE = 4;

/**
 * Defende; ataca só quando o oponente está em recovery e ainda vai ficar lá
 * tempo bastante para o ataque chegar (restante ≥ startup: na borda, acerta).
 */
export const punidor: Bot = ({ oponente }) => {
  if (oponente.fase === "recovery" && oponente.restante >= STARTUP_DO_ATAQUE) return "ataque";
  return "defesa";
};
