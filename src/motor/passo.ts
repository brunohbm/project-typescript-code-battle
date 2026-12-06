import { FRAME_DATA, FRAMES_ESPERANDO, LIMITE_DE_FRAMES, VIDA_INICIAL } from "./regras";
import type { DecisoesDoFrame, Estado, Lutador } from "./tipos";

export function estadoInicial(): Estado {
  const lutador = (): Lutador => ({ vida: VIDA_INICIAL, acao: null, fase: "livre", restante: 0, acertou: false });
  return { frame: 0, hitstop: 0, lutadores: [lutador(), lutador()], vencedor: null };
}

type Resultado = { atacante: 0 | 1; alvo: 0 | 1; golpe: "ataque" | "agarrao"; tipo: "acerto" | "bloqueado" };

/**
 * Avança a luta 1 frame. Função pura: devolve um estado novo e não toca no antigo.
 *
 * Ordem dentro do passo:
 * 1. hitstop: se a luta está congelada, só o frame anda;
 * 2. decisões: quem está livre começa a ação escolhida;
 * 3. timers: cada lutador anda 1 frame na fase atual;
 * 4. acertos: todos são verificados primeiro e aplicados depois.
 */
export function passo(estado: Estado, decisoes: DecisoesDoFrame): Estado {
  const novo = structuredClone(estado);
  if (novo.vencedor !== null) return novo;

  novo.frame += 1;

  if (novo.hitstop > 0) {
    novo.hitstop -= 1;
    return novo;
  }

  novo.lutadores.forEach((l, i) => {
    const d = decisoes[i];
    if (l.fase !== "livre" || d == null) return;
    l.acao = d;
    l.acertou = false;
    if (d === "esperar") {
      l.fase = "esperando";
      l.restante = FRAMES_ESPERANDO;
    } else {
      l.fase = "startup";
      l.restante = FRAME_DATA[d].startup;
    }
  });

  novo.lutadores.forEach(avancarTimer);

  // Verificar todos os acertos ANTES de aplicar: a ordem da lista não decide a troca.
  const resultados: Resultado[] = [];
  for (const atacante of [0, 1] as const) {
    const alvo = atacante === 0 ? 1 : 0;
    const l = novo.lutadores[atacante];
    const tipo = resolver(l, novo.lutadores[alvo]);
    // Guarda o golpe agora: na aplicação, uma troca apaga a `acao` do outro lado.
    if (tipo) resultados.push({ atacante, alvo, golpe: l.acao as Resultado["golpe"], tipo });
  }

  for (const r of resultados) {
    const atacante = novo.lutadores[r.atacante];
    const alvo = novo.lutadores[r.alvo];
    const fd = FRAME_DATA[r.golpe];
    atacante.acertou = true;
    alvo.acao = null;
    if (r.tipo === "acerto") {
      alvo.vida -= fd.dano;
      alvo.fase = "hitstun";
      alvo.restante = fd.hitstun;
    } else {
      alvo.fase = "blockstun";
      alvo.restante = fd.blockstun;
    }
    novo.hitstop = Math.max(novo.hitstop, fd.hitstop);
  }

  novo.vencedor = decidirVencedor(novo);
  return novo;
}

function avancarTimer(l: Lutador): void {
  if (l.fase === "livre") return;
  l.restante -= 1;
  if (l.restante > 0) return;

  if (l.fase === "startup" && l.acao && l.acao !== "esperar") {
    l.fase = "ativo";
    l.restante = FRAME_DATA[l.acao].ativo;
  } else if (l.fase === "ativo" && l.acao && l.acao !== "esperar") {
    l.fase = "recovery";
    l.restante = FRAME_DATA[l.acao].recovery;
  } else {
    l.fase = "livre";
    l.acao = null;
    l.restante = 0;
  }
}

/** O golpe do atacante pega no alvo neste frame? */
function resolver(atacante: Lutador, alvo: Lutador): "acerto" | "bloqueado" | null {
  if (atacante.fase !== "ativo" || atacante.acertou) return null;

  if (atacante.acao === "ataque") {
    const defendendo = alvo.acao === "defesa" && alvo.fase === "ativo";
    return defendendo ? "bloqueado" : "acerto";
  }

  if (atacante.acao === "agarrao") {
    // Agarrão ignora a defesa, mas não pega quem está em hitstun ou blockstun.
    const atordoado = alvo.fase === "hitstun" || alvo.fase === "blockstun";
    return atordoado ? null : "acerto";
  }

  return null;
}

function decidirVencedor(e: Estado): Estado["vencedor"] {
  const [a, b] = e.lutadores;
  const aCaiu = a.vida <= 0;
  const bCaiu = b.vida <= 0;
  if (aCaiu && bCaiu) return "empate";
  if (aCaiu) return 1;
  if (bCaiu) return 0;
  if (e.frame >= LIMITE_DE_FRAMES) {
    if (a.vida === b.vida) return "empate";
    return a.vida > b.vida ? 0 : 1;
  }
  return null;
}
