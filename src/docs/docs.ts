// Aba de documentação. As tabelas vêm da frame data do motor e do teste de trocas:
// se os números mudarem, a página muda junto.

import { OPCOES, troca } from "../motor/balanco";
import {
  FRAME_DATA,
  FRAMES_ESPERANDO,
  LIMITE_DE_FRAMES,
  LIMITE_DE_MEMORIA,
  LIMITE_DE_TICKS_POR_TURNO,
  FPS,
  VERSAO_MOTOR,
  VIDA_INICIAL,
  vantagemNoBloqueio,
} from "../motor/regras";
import type { Golpe } from "../motor/tipos";
import { EXEMPLOS } from "./exemplos";

const DESCRICAO: Record<Golpe, string> = {
  ataque: "Rápido. Acerta quem não está defendendo. A defesa bloqueia, e quem atacou fica exposto.",
  agarrao: "Passa pela defesa. Mais lento: o ataque acerta antes. Não pega quem está em hitstun ou blockstun.",
  defesa: "Bloqueia ataques enquanto está ativa. Não segura agarrão.",
};

const FASES: [string, string][] = [
  ["livre", "Pode agir. Só aqui o decidir(visao) é chamado."],
  ["startup", "O golpe está saindo. Ainda não acerta, e você pode levar golpe."],
  ["ativo", "O golpe acerta (ou a defesa bloqueia). Cada golpe acerta uma vez só."],
  ["recovery", "O golpe acabou, mas você ainda não pode agir. É aqui que você é punido."],
  ["esperando", `Escolheu "esperar": fica parado ${FRAMES_ESPERANDO} frames e decide de novo.`],
  ["hitstun", "Levou golpe. Não age até acabar."],
  ["blockstun", "Defendeu um ataque. Não age até acabar, mas sai antes de quem atacou."],
];

const VISAO: [string, string][] = [
  ["visao.frame", "Frame atual da luta (60 por segundo). Igual a Date.now()."],
  ["visao.eu / visao.oponente", "Cada um com vida, acao, fase e restante."],
  [".vida", `Começa em ${VIDA_INICIAL}. Chegou a 0, perdeu.`],
  [".acao", '"ataque", "agarrao", "defesa", "esperar" ou null (livre ou atordoado).'],
  [".fase", "Uma das fases da tabela acima."],
  [".restante", "Quantos frames faltam para sair da fase atual."],
  ["visao.golpes", "A frame data da tabela de golpes. Ex.: visao.golpes.ataque.startup."],
  ["rng()", "Número entre 0 e 1, com a semente do seu bot. Math.random() é o mesmo rng."],
  ["console.log(...)", "Aparece embaixo do seu código, com o frame."],
];

const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...filhos: (Node | string)[]
) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...filhos);
  return e;
};

const code = (t: string) => el("code", { textContent: t });

function tabela(cabecalho: string[], linhas: (Node | string)[][]): HTMLTableElement {
  return el(
    "table",
    {},
    el("thead", {}, el("tr", {}, ...cabecalho.map((c) => el("th", { textContent: c })))),
    el("tbody", {}, ...linhas.map((l) => el("tr", {}, ...l.map((c) => el("td", {}, c))))),
  );
}

function secao(titulo: string, ...conteudo: (Node | string)[]): HTMLElement {
  return el("section", { className: "doc-secao" }, el("h2", { textContent: titulo }), ...conteudo);
}

function sinal(n: number): string {
  return n > 0 ? `+${n}` : String(n);
}

export function montarDocs(raiz: HTMLElement, usarCodigo: (dev: 0 | 1, codigo: string) => void): void {
  const golpes = tabela(
    ["Ação", "O que faz", "Startup", "Ativo", "Recovery", "Dano", "Hitstun", "Blockstun", "No bloqueio"],
    [
      ...OPCOES.map((g) => {
        const fd = FRAME_DATA[g];
        const bloqueio = g === "defesa" ? "—" : g === "agarrao" ? "não bloqueável" : sinal(vantagemNoBloqueio(g));
        return [code(`"${g}"`), DESCRICAO[g], String(fd.startup), String(fd.ativo), String(fd.recovery), String(fd.dano), String(fd.hitstun || "—"), String(fd.blockstun || "—"), bloqueio];
      }),
      [code('"esperar"'), `Fica parado ${FRAMES_ESPERANDO} frames e decide de novo.`, "—", "—", "—", "—", "—", "—", "—"],
    ],
  );

  const nomes: Record<Golpe, string> = { ataque: "ataque", agarrao: "agarrão", defesa: "defesa" };
  const matriz = tabela(
    ["Você \\ Oponente", ...OPCOES.map((g) => nomes[g])],
    OPCOES.map((a) => [
      el("strong", { textContent: nomes[a] }),
      ...OPCOES.map((b) => {
        const s = troca(a, b);
        return el("span", { className: s > 0 ? "ganha" : s < 0 ? "perde" : "", textContent: sinal(s) });
      }),
    ]),
  );

  const exemplos = EXEMPLOS.map((ex) =>
    el(
      "article",
      { className: "doc-exemplo" },
      el("h3", { textContent: ex.nome }),
      el("p", { textContent: ex.ideia }),
      el("pre", {}, code(ex.codigo)),
      el(
        "div",
        { className: "doc-botoes" },
        ...([0, 1] as const).map((dev) => {
          const bt = el("button", { type: "button", textContent: `Usar no Dev ${dev + 1}` });
          bt.onclick = () => usarCodigo(dev, ex.codigo);
          return bt;
        }),
      ),
    ),
  );

  raiz.replaceChildren(
    secao(
      "Como funciona",
      el(
        "ol",
        {},
        el("li", {}, "Seu código define ", code("function decidir(visao)"), ". Ele roda sempre que seu lutador está ", el("strong", { textContent: "livre" }), "."),
        el("li", {}, "Devolva uma ação: ", code('"ataque"'), ", ", code('"agarrao"'), ", ", code('"defesa"'), " ou ", code('"esperar"'), "."),
        el("li", {}, "A ação passa por fases: startup → ativo → recovery. Só no fim você decide de novo."),
        el("li", {}, "Quando os dois estão livres no mesmo frame, as decisões são simultâneas: ninguém vê a escolha do outro."),
        el("li", {}, `Vence quem zerar a vida do outro. Em ${LIMITE_DE_FRAMES / FPS} s (${LIMITE_DE_FRAMES} frames), vence quem tiver mais vida.`),
      ),
    ),
    secao(
      "Triângulo",
      el("p", {}, el("strong", { textContent: "Ataque vence agarrão" }), " (chega antes). ", el("strong", { textContent: "Agarrão vence defesa" }), " (ignora o bloqueio). ", el("strong", { textContent: "Defesa vence ataque" }), " (bloqueia e pune)."),
      el("p", { className: "doc-nota", textContent: "Saldo de vida da primeira troca, quando os dois escolhem no mesmo frame e depois só defendem e punem. Verde: você ganha a troca." }),
      matriz,
    ),
    secao(
      "Golpes (frame data)",
      el("p", { className: "doc-nota", textContent: "Tudo em frames (60 = 1 segundo). Startup: frames até o golpe ficar ativo. No bloqueio: vantagem de quem atacou; negativo = quem atacou sai depois e pode ser punido." }),
      golpes,
      el(
        "p",
        {},
        el("strong", { textContent: "Punir: " }),
        "um golpe bloqueado é punível quando o startup do seu golpe ≤ ativo + recovery − blockstun dele. Com igual, ainda pune. Ex.: ataque bloqueado deixa o atacante ",
        code(sinal(vantagemNoBloqueio("ataque"))),
        `, e seu ataque tem startup ${FRAME_DATA.ataque.startup}: punível.`,
      ),
    ),
    secao("Fases", tabela(["Fase", "O que significa"], FASES.map(([f, d]) => [code(f), d]))),
    secao("O que seu bot enxerga", tabela(["Nome", "O que é"], VISAO.map(([n, d]) => [code(n), d]))),
    secao(
      "Limites",
      el(
        "ul",
        {},
        el("li", {}, `CPU: cerca de ${(LIMITE_DE_TICKS_POR_TURNO * 10_000).toLocaleString("pt-BR")} operações por turno. Passou, o turno vale "esperar".`),
        el("li", {}, `Memória: ${LIMITE_DE_MEMORIA / 1024 / 1024} MB por bot.`),
        el("li", {}, 'Erro, exceção ou valor inválido: o turno vale "esperar". A mensagem aparece embaixo do código.'),
        el("li", {}, "Não existe fetch, window, process nem relógio real. Date.now() devolve o frame."),
        el("li", {}, "Variáveis globais duram a luta toda (memória entre turnos), mas começam do zero a cada round."),
      ),
    ),
    secao("Exemplos de bots", el("div", { className: "doc-exemplos" }, ...exemplos)),
    el("p", { className: "doc-nota", textContent: `Motor versão ${VERSAO_MOTOR}.` }),
  );
}
