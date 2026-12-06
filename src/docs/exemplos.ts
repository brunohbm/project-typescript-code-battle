// Bots de exemplo para a aba de documentação. Cada um mostra uma ideia diferente.
// Os testes rodam todos na sandbox: se um quebrar, o teste avisa.

export interface ExemploDeBot {
  nome: string;
  ideia: string;
  codigo: string;
}

export const EXEMPLOS: ExemploDeBot[] = [
  {
    nome: "Punidor",
    ideia: "Defende sempre e ataca quando o oponente fica preso em recovery.",
    codigo: `function decidir(visao) {
  const { oponente, golpes } = visao;
  // Só pune se o ataque chega antes de o oponente sair do recovery.
  if (oponente.fase === "recovery" && oponente.restante >= golpes.ataque.startup) {
    return "ataque";
  }
  return "defesa";
}
`,
  },
  {
    nome: "Aleatório",
    ideia: "Sorteia a ação. Difícil de ler, mas não aprende nada.",
    codigo: `function decidir(visao) {
  const r = rng(); // acaso só pelo rng(): mesma semente, mesma luta
  if (r < 0.45) return "ataque";
  if (r < 0.8) return "agarrao";
  return "defesa";
}
`,
  },
  {
    nome: "Reativo",
    ideia: "Vê o golpe do oponente saindo (startup) e escolhe o contra, se der tempo.",
    codigo: `function decidir(visao) {
  const { oponente, golpes } = visao;
  if (oponente.fase === "startup") {
    // Defesa fica ativa em golpes.defesa.startup frames: bloqueia se chegar antes.
    if (oponente.acao === "ataque" && oponente.restante >= golpes.defesa.startup) return "defesa";
    // Ataque acerta o agarrão ainda saindo, se chegar antes.
    if (oponente.acao === "agarrao" && oponente.restante >= golpes.ataque.startup) return "ataque";
  }
  if (oponente.fase === "recovery" && oponente.restante >= golpes.ataque.startup) return "ataque";
  // Oponente parado na defesa: agarrão passa pela defesa.
  if (oponente.acao === "defesa" && oponente.fase === "ativo" && oponente.restante > golpes.agarrao.startup) {
    return "agarrao";
  }
  return rng() < 0.5 ? "ataque" : "defesa";
}
`,
  },
  {
    nome: "Leitor",
    ideia: "Guarda o que o oponente mais faz e escolhe o golpe que vence isso.",
    codigo: `// Variáveis globais duram a luta toda: é a memória do bot.
const vistos = { ataque: 0, agarrao: 0, defesa: 0 };
const CONTRA = { ataque: "defesa", agarrao: "ataque", defesa: "agarrao" };
let ultimaAnotada = -1;

function decidir(visao) {
  const { oponente, golpes, frame } = visao;
  // Anota a ação em andamento do oponente (uma vez por ação).
  if (oponente.acao in vistos && oponente.fase === "startup" && frame - ultimaAnotada > 4) {
    vistos[oponente.acao]++;
    ultimaAnotada = frame;
  }
  if (oponente.fase === "recovery" && oponente.restante >= golpes.ataque.startup) return "ataque";

  const favorito = Object.keys(vistos).sort((a, b) => vistos[b] - vistos[a])[0];
  // 30% de acaso para não ficar previsível.
  if (vistos[favorito] === 0 || rng() < 0.3) return ["ataque", "agarrao", "defesa"][Math.floor(rng() * 3)];
  return CONTRA[favorito];
}
`,
  },
  {
    nome: "Depurador",
    ideia: "Mostra o uso de console.log: a saída aparece embaixo do código, com o frame.",
    codigo: `function decidir(visao) {
  const { eu, oponente } = visao;
  console.log("vida", eu.vida, "| oponente:", oponente.acao, oponente.fase, oponente.restante);
  return "defesa";
}
`,
  },
];
