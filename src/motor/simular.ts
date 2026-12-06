import { estadoInicial, passo } from "./passo";
import { decisaoValida, FRAME_DATA, VERSAO_MOTOR } from "./regras";
import { criarRng, sementeDoLutador } from "./rng";
import type { Bot, Decisao, DecisoesDoFrame, EntradaDoLog, Estado, Log } from "./tipos";

/**
 * Roda a luta com os bots e grava o log. Só aqui os bots são chamados.
 * Devolve o log (para guardar e reproduzir) e os estados de cada frame.
 */
export function lutar(
  bots: [{ nome: string; bot: Bot }, { nome: string; bot: Bot }],
  semente: number,
): { log: Log; estados: Estado[] } {
  const rngs = [criarRng(sementeDoLutador(semente, 0)), criarRng(sementeDoLutador(semente, 1))] as const;
  const decisoes: EntradaDoLog[] = [];
  const estados: Estado[] = [estadoInicial()];
  let estado = estados[0]!;

  while (estado.vencedor === null) {
    const doFrame: DecisoesDoFrame = [null, null];
    if (estado.hitstop === 0) {
      for (const i of [0, 1] as const) {
        const eu = estado.lutadores[i];
        if (eu.fase !== "livre") continue;
        const visao = structuredClone({
          frame: estado.frame,
          eu,
          oponente: estado.lutadores[i === 0 ? 1 : 0],
          golpes: FRAME_DATA,
        });
        const decisao = perguntar(bots[i].bot, visao, rngs[i]);
        doFrame[i] = decisao;
        decisoes.push({ frame: estado.frame, lutador: i, decisao });
      }
    }
    estado = passo(estado, doFrame);
    estados.push(estado);
  }

  const log: Log = { versaoMotor: VERSAO_MOTOR, semente, codigos: [bots[0].nome, bots[1].nome], decisoes };
  return { log, estados };
}

/**
 * Reproduz a luta só a partir do log, sem chamar bot nenhum.
 * Mesmo log, mesmos estados.
 */
export function simular(log: Log): Estado[] {
  if (log.versaoMotor !== VERSAO_MOTOR) {
    throw new Error(`Log da versão ${log.versaoMotor}, motor na versão ${VERSAO_MOTOR}`);
  }

  const porFrame = new Map<number, DecisoesDoFrame>();
  for (const { frame, lutador, decisao } of log.decisoes) {
    const doFrame = porFrame.get(frame) ?? [null, null];
    doFrame[lutador] = decisao;
    porFrame.set(frame, doFrame);
  }

  const estados: Estado[] = [estadoInicial()];
  let estado = estados[0]!;
  while (estado.vencedor === null) {
    estado = passo(estado, porFrame.get(estado.frame) ?? [null, null]);
    estados.push(estado);
  }
  return estados;
}

/** Bot que quebra ou devolve lixo perde o turno: vale "esperar". */
function perguntar(bot: Bot, visao: Parameters<Bot>[0], rng: () => number): Decisao {
  try {
    const d: unknown = bot(visao, rng);
    return decisaoValida(d) ? d : "esperar";
  } catch {
    return "esperar";
  }
}
