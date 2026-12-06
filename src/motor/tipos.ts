// Tipos do motor. Tudo aqui é dado puro: números inteiros e strings.
// Nada de relógio, nada de float acumulado: o tempo é `Estado.frame`.

export type Golpe = "ataque" | "agarrao" | "defesa";

/** O que um bot pode escolher quando está livre. */
export type Decisao = Golpe | "esperar";

export type Fase =
  | "livre" // pode decidir
  | "startup" // golpe saindo, ainda não acerta
  | "ativo" // golpe acerta (ou defesa bloqueia)
  | "recovery" // golpe terminou, ainda não pode agir
  | "esperando" // escolheu "esperar"
  | "hitstun" // levou golpe
  | "blockstun"; // defendeu golpe

export interface FrameData {
  startup: number;
  ativo: number;
  recovery: number;
  dano: number;
  hitstun: number;
  blockstun: number;
  hitstop: number;
}

export interface Lutador {
  vida: number;
  acao: Decisao | null;
  fase: Fase;
  /** Frames que faltam para sair da fase atual. */
  restante: number;
  /** O golpe atual já acertou ou foi bloqueado (acerta uma vez só). */
  acertou: boolean;
}

export type Vencedor = 0 | 1 | "empate" | null;

export interface Estado {
  frame: number;
  /** Frames de congelamento restantes. Os dois lutadores congelam juntos. */
  hitstop: number;
  lutadores: [Lutador, Lutador];
  vencedor: Vencedor;
}

/** Decisão de cada lutador neste frame. `null` = não decidiu (não estava livre). */
export type DecisoesDoFrame = [Decisao | null, Decisao | null];

/** O que o bot enxerga. É uma cópia: mexer nela não muda a luta. */
export interface Visao {
  frame: number;
  eu: Lutador;
  oponente: Lutador;
  /** Tabela de frame data, para o bot calcular punições. */
  golpes: Record<Golpe, FrameData>;
}

/** Um bot fixo. Recebe a visão e o próprio rng, devolve a decisão. */
export type Bot = (visao: Visao, rng: () => number) => Decisao;

export interface EntradaDoLog {
  frame: number;
  lutador: 0 | 1;
  decisao: Decisao;
}

/** Tudo o que é preciso para reproduzir a luta. */
export interface Log {
  versaoMotor: string;
  semente: number;
  /** Código-fonte de cada bot (para bots fixos, o nome). */
  codigos: [string, string];
  decisoes: EntradaDoLog[];
}
