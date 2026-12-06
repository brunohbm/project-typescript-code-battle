import { Application } from "pixi.js";
import { montarDocs } from "./docs/docs";
import { campeao, novoDuelo, placar, proximoNumero, registrar, sementeDoRound, type Duelo } from "./duelo/duelo";
import { estadoInicial } from "./motor/passo";
import { simular } from "./motor/simular";
import type { Estado } from "./motor/tipos";
import { extrairEventos, type Evento } from "./replay/eventos";
import { Player } from "./replay/player";
import { ALTURA, Cena, LARGURA } from "./replay/render";
import { rodarLuta } from "./sandbox/rodar";
import type { Relatorio } from "./sandbox/sandbox";

const CODIGO_INICIAL = [
  `// decidir(visao) roda sempre que seu lutador está livre.
// Devolva "ataque", "agarrao", "defesa" ou "esperar".
function decidir(visao) {
  const { oponente, golpes } = visao;
  // Pune só quando o oponente ainda fica em recovery
  // tempo bastante para o ataque chegar.
  if (oponente.fase === "recovery" && oponente.restante >= golpes.ataque.startup) {
    return "ataque";
  }
  return "defesa";
}
`,
  `// Acaso só pelo rng(): mesma semente, mesma luta.
function decidir(visao) {
  const r = rng();
  if (r < 0.45) return "ataque";
  if (r < 0.8) return "agarrao";
  return "defesa";
}
`,
];

const $ = <T extends Element>(seletor: string, raiz: ParentNode = document) => {
  const el = raiz.querySelector<T>(seletor);
  if (!el) throw new Error(`Elemento não encontrado: ${seletor}`);
  return el;
};

const devs = [0, 1].map((i) => {
  const secao = $<HTMLElement>(`.dev[data-dev="${i}"]`);
  return {
    nome: $<HTMLInputElement>(".nome", secao),
    codigo: $<HTMLTextAreaElement>(".codigo", secao),
    relatorio: $<HTMLDivElement>(".relatorio", secao),
  };
}) as [Dev, Dev];
type Dev = { nome: HTMLInputElement; codigo: HTMLTextAreaElement; relatorio: HTMLDivElement };

const ui = {
  semente: $<HTMLInputElement>("#semente"),
  novoDuelo: $<HTMLButtonElement>("#novo-duelo"),
  placar: $<HTMLDivElement>("#placar"),
  lutar: $<HTMLButtonElement>("#lutar"),
  status: $<HTMLParagraphElement>("#status"),
  rounds: $<HTMLDivElement>("#rounds"),
  linha: $<HTMLInputElement>("#linha-do-tempo"),
  tocar: $<HTMLButtonElement>('[data-acao="tocar"]'),
};

interface Replay {
  estados: Estado[];
  eventos: Evento[];
  nomes: [string, string];
  player: Player;
}

let duelo: Duelo;
let nomesPorRound: [string, string][] = [];
let replay: Replay | null = null;
let roundVisto = 0;

function nomes(): [string, string] {
  return [devs[0].nome.value.trim() || "Dev 1", devs[1].nome.value.trim() || "Dev 2"];
}

function sementeAleatoria(): number {
  // Só escolhe a semente da partida, fora do motor. A luta em si nunca usa Math.random.
  return Math.floor(Math.random() * 1_000_000);
}

function iniciarDuelo(): void {
  const s = Number(ui.semente.value);
  duelo = novoDuelo(Number.isFinite(s) && ui.semente.value !== "" ? s : sementeAleatoria());
  ui.semente.value = String(duelo.sementeDaPartida);
  nomesPorRound = [];
  replay = null;
  roundVisto = 0;
  devs.forEach((d) => (d.relatorio.textContent = ""));
  ui.status.textContent = "Cole os códigos e clique em lutar.";
  atualizarUi();
}

function atualizarUi(): void {
  const [a, b] = placar(duelo);
  const [n0, n1] = nomes();
  const fim = campeao(duelo);
  ui.placar.textContent = `${n0} ${a} × ${b} ${n1}`;

  if (fim !== null) {
    ui.lutar.textContent = fim === "empate" ? "Duelo empatado" : `Duelo encerrado: ${nomesPorRound.at(-1)![fim]} vence`;
    ui.lutar.disabled = true;
  } else {
    ui.lutar.textContent = `Lutar round ${proximoNumero(duelo)}`;
    ui.lutar.disabled = false;
  }
  devs.forEach((d) => (d.codigo.disabled = fim !== null));

  ui.rounds.replaceChildren(
    ...duelo.rounds.map((r, i) => {
      const bt = document.createElement("button");
      bt.type = "button";
      const v = r.vencedor === "empate" ? "empate" : nomesPorRound[i]![r.vencedor as 0 | 1];
      bt.textContent = `Round ${r.numero}: ${v}`;
      bt.classList.toggle("ativa", i === roundVisto);
      bt.onclick = () => verRound(i);
      return bt;
    }),
  );
}

function mostrarRelatorio(dev: Dev, r: Relatorio): void {
  const linhas: { texto: string; erro?: boolean }[] = [];
  if (r.erroDeCarga) linhas.push({ texto: `Erro ao carregar: ${r.erroDeCarga}`, erro: true });
  if (r.turnosPerdidos) linhas.push({ texto: `Turnos perdidos: ${r.turnosPerdidos}`, erro: true });
  r.erros.forEach((e) => linhas.push({ texto: e, erro: true }));
  r.saidas.forEach((s) => linhas.push({ texto: s }));
  if (!linhas.length) linhas.push({ texto: "Sem erros." });
  dev.relatorio.replaceChildren(
    ...linhas.map((l) => {
      const div = document.createElement("div");
      div.textContent = l.texto;
      if (l.erro) div.className = "erro";
      return div;
    }),
  );
}

function carregarReplay(estados: Estado[], nomesDoRound: [string, string]): void {
  const velocidade = replay?.player.velocidade ?? 1;
  replay = { estados, eventos: extrairEventos(estados), nomes: nomesDoRound, player: new Player(estados.length) };
  replay.player.velocidade = velocidade;
  ui.linha.max = String(replay.player.ultimo);
}

function verRound(i: number): void {
  const r = duelo.rounds[i];
  if (!r) return;
  roundVisto = i;
  carregarReplay(simular(r.log), nomesPorRound[i]!);
  r.relatorios.forEach((rel, j) => mostrarRelatorio(devs[j]!, rel));
  replay!.player.tocar();
  atualizarUi();
}

async function lutarRound(): Promise<void> {
  const numero = proximoNumero(duelo);
  const codigos: [string, string] = [devs[0].codigo.value, devs[1].codigo.value];
  ui.lutar.disabled = true;
  ui.status.textContent = `Simulando o round ${numero}…`;
  try {
    const { log, relatorios } = await rodarLuta(codigos, sementeDoRound(duelo.sementeDaPartida, numero));
    const estados = simular(log); // o replay vem só do log
    duelo = registrar(duelo, { log, vencedor: estados.at(-1)!.vencedor, relatorios });
    nomesPorRound.push(nomes());
    verRound(duelo.rounds.length - 1);
    const fim = campeao(duelo);
    ui.status.textContent =
      fim === null
        ? `Round ${numero} pronto. Veja o replay, ajuste o código e lute o próximo.`
        : "Fim do duelo. Reveja os rounds acima ou comece um novo duelo.";
  } catch (e) {
    ui.status.textContent = `Erro: ${e instanceof Error ? e.message : String(e)}`;
  } finally {
    atualizarUi();
  }
}

function ligarControles(): void {
  const acoes: Record<string, () => void> = {
    inicio: () => replay?.player.irPara(0),
    voltar: () => replay?.player.passo(-1),
    avancar: () => replay?.player.passo(1),
    tocar: () => {
      if (!replay) return;
      if (replay.player.tocando) replay.player.pausar();
      else replay.player.tocar();
    },
  };
  document.querySelectorAll<HTMLButtonElement>("[data-acao]").forEach((bt) => {
    bt.onclick = () => acoes[bt.dataset.acao!]?.();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-velocidade]").forEach((bt, _, todos) => {
    bt.onclick = () => {
      if (replay) replay.player.velocidade = Number(bt.dataset.velocidade);
      todos.forEach((b) => b.classList.toggle("ativa", b === bt));
    };
  });
  ui.linha.oninput = () => {
    replay?.player.pausar();
    replay?.player.irPara(Number(ui.linha.value));
  };

  document.addEventListener("keydown", (ev) => {
    const alvo = ev.target as HTMLElement;
    if (alvo.matches("textarea, input:not([type=range])")) return;
    if (ev.key === " ") acoes.tocar!();
    else if (ev.key === "ArrowLeft") acoes.voltar!();
    else if (ev.key === "ArrowRight") acoes.avancar!();
    else return;
    ev.preventDefault();
  });

  // Tab no campo de código insere 2 espaços em vez de sair do campo.
  devs.forEach((d) =>
    d.codigo.addEventListener("keydown", (ev) => {
      if (ev.key !== "Tab" || ev.shiftKey) return;
      ev.preventDefault();
      d.codigo.setRangeText("  ", d.codigo.selectionStart, d.codigo.selectionEnd, "end");
    }),
  );
  devs.forEach((d) => (d.nome.oninput = atualizarUi));

  ligarAbas();
  ui.lutar.onclick = () => void lutarRound();
  // Semente digitada vale; se o campo ainda mostra a do duelo anterior, sorteia outra.
  ui.novoDuelo.onclick = () => {
    if (ui.semente.value === String(duelo.sementeDaPartida)) ui.semente.value = "";
    iniciarDuelo();
  };
}

function mostrarAba(aba: "arena" | "docs"): void {
  $<HTMLElement>("#aba-arena").hidden = aba !== "arena";
  $<HTMLElement>("#aba-docs").hidden = aba !== "docs";
  document.querySelectorAll<HTMLButtonElement>("[data-aba]").forEach((bt) => {
    bt.setAttribute("aria-selected", String(bt.dataset.aba === aba));
  });
}

function ligarAbas(): void {
  document.querySelectorAll<HTMLButtonElement>("[data-aba], [data-ir-aba]").forEach((bt) => {
    bt.onclick = () => mostrarAba((bt.dataset.aba ?? bt.dataset.irAba) as "arena" | "docs");
  });
  montarDocs($<HTMLElement>("#aba-docs"), (dev, codigo) => {
    devs[dev].codigo.value = codigo;
    mostrarAba("arena");
    ui.status.textContent =
      campeao(duelo) === null
        ? `Exemplo colado no Dev ${dev + 1}. Clique em lutar.`
        : `Exemplo colado no Dev ${dev + 1}. Este duelo acabou: clique em Novo duelo.`;
  });
}

async function iniciar(): Promise<void> {
  const app = new Application();
  await app.init({ width: LARGURA, height: ALTURA, background: "#1e1e2e", antialias: true });
  $<HTMLDivElement>("#arena").appendChild(app.canvas);
  const cena = new Cena(app);

  devs.forEach((d, i) => (d.codigo.value = CODIGO_INICIAL[i]!));
  ligarControles();
  iniciarDuelo();

  app.ticker.add((ticker) => {
    if (!replay) return;
    replay.player.avancar(ticker.deltaMS);
    const f = replay.player.frame;
    cena.desenhar(replay.estados, replay.eventos, f, replay.nomes);
    ui.linha.value = String(f);
    ui.tocar.textContent = replay.player.tocando ? "⏸" : "▶";
  });

  // Antes da primeira luta, mostra a arena com os dois parados.
  cena.desenhar([estadoInicial()], [], 0, nomes());
}

void iniciar();
