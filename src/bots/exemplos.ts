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

/** Defende; se o oponente está em recovery, ataca para punir. */
export const punidor: Bot = ({ oponente }) => {
  if (oponente.fase === "recovery") return "ataque";
  return "defesa";
};
