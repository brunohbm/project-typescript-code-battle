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

/**
 * Defende; ataca só quando o oponente está em recovery e ainda vai ficar lá
 * tempo bastante para o ataque chegar (restante ≥ startup: na borda, acerta).
 */
export const punidor: Bot = ({ oponente, golpes }) => {
  if (oponente.fase === "recovery" && oponente.restante >= golpes.ataque.startup) return "ataque";
  return "defesa";
};
