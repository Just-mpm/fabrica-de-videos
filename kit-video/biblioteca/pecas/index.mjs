/* Registro de peças: tudo que pode ser usado solto na cena `livre`.

   Cada peça é um módulo com:
     contrato  → o que ela é e o que aceita (vai para o CATALOGO.md)
     montar(p) → devolve { html, css? }

   O `css` que a peça devolve vale só para a cena onde ela foi montada: o
   compilador recolhe depois de montar cada cena (`cssDePecas`) e o injeta no
   `<style>` daquela composição. Assim uma peça com desenho próprio escreve
   classes em vez de repetir style inline.

   Documentação viva: o catálogo é gerado no build, não escrito à mão. */

import * as figura from "./figura.mjs";
import * as titulo from "./titulo.mjs";
import * as texto from "./texto.mjs";
import * as tag from "./tag.mjs";
import * as nota from "./nota.mjs";
import * as grupo from "./grupo.mjs";
import * as linha from "./linha.mjs";
import * as cartao from "./cartao.mjs";
import * as chip from "./chip.mjs";
import * as selo from "./selo.mjs";
import * as icone from "./icone.mjs";
import * as imagem from "./imagem.mjs";
import * as regua from "./regua.mjs";
import * as fundo from "./fundo.mjs";
import * as marcador from "./marcador.mjs";
import * as prompt from "./prompt.mjs";
import * as chat from "./chat.mjs";
import * as terminal from "./terminal.mjs";
import * as janela from "./janela.mjs";
import * as cursor from "./cursor.mjs";
import * as token from "./token.mjs";
import * as rede from "./rede.mjs";
import * as barra from "./barra.mjs";
import * as medidor from "./medidor.mjs";
import * as numero from "./numero.mjs";
import * as passos from "./passos.mjs";
import * as comparar from "./comparar.mjs";
import * as toast from "./toast.mjs";
import * as onda from "./onda.mjs";
import * as fluxo from "./fluxo.mjs";
import * as codigo from "./codigo.mjs";
import * as grafico from "./grafico.mjs";
import * as tabela from "./tabela.mjs";
import * as celular from "./celular.mjs";
import * as checklist from "./checklist.mjs";
import * as mitoVerdade from "./mito-verdade.mjs";
import * as linhaTempo from "./linha-tempo.mjs";
import * as camadas from "./camadas.mjs";
import * as alerta from "./alerta.mjs";
import * as fonte from "./fonte.mjs";
import * as campo from "./campo.mjs";
import * as modelo from "./modelo.mjs";
import * as ranking from "./ranking.mjs";
import * as captura from "./captura.mjs";
import * as estudio from "./estudio.mjs";
import * as artefato from "./artefato.mjs";
import * as fichario from "./fichario.mjs";
import * as sala from "./sala.mjs";
import * as produto from "./produto.mjs";
import * as barras from "./barras.mjs";
import * as fusao from "./fusao.mjs";
import * as mascara from "./mascara.mjs";
import * as fim from "./fim.mjs";
import * as feixeLuz from "./feixe-luz.mjs";
import * as auroraLiquida from "./aurora-liquida.mjs";
import * as formaViva from "./forma-viva.mjs";
import * as papelRasgado from "./papel-rasgado.mjs";
import * as recorteJornal from "./recorte-jornal.mjs";
import * as polaroid from "./polaroid.mjs";
import * as odometro from "./odometro.mjs";
import * as camadaProfunda from "./camada-profunda.mjs";
import * as citacaoCinema from "./citacao-cinema.mjs";
import * as comparadorCinema from "./comparador-cinema.mjs";
import * as numeroImpacto from "./numero-impacto.mjs";
import * as listaCinema from "./lista-cinema.mjs";
import * as mapaRota from "./mapa-rota.mjs";
import * as telaDevice from "./tela-device.mjs";
import * as spotlightFoto from "./spotlight-foto.mjs";
import * as capitulo from "./capitulo.mjs";
import * as linhaHistoria from "./linha-historia.mjs";
import * as notificacaoCinema from "./notificacao-cinema.mjs";
import * as medidorCinema from "./medidor-cinema.mjs";
import * as graficoLinha from "./grafico-linha.mjs";
import * as cardPerfil from "./card-perfil.mjs";
import * as clipeCitacao from "./clipe-citacao.mjs";
import * as provaTela from "./prova-tela.mjs";
import * as falaCinetica from "./fala-cinetica.mjs";
import * as carimboImpacto from "./carimbo-impacto.mjs";
import * as caminhoMenu from "./caminho-menu.mjs";
import * as quizComentarios from "./quiz-comentarios.mjs";
import { caixaDeProsa } from "../prosa.mjs";
import { posicionada } from "./base.mjs";

export const PECAS = {
  figura,
  titulo,
  texto,
  tag,
  nota,
  grupo,
  linha,
  cartao,
  chip,
  selo,
  icone,
  imagem,
  regua,
  fundo,
  marcador,
  prompt,
  chat,
  terminal,
  janela,
  cursor,
  token,
  rede,
  barra,
  medidor,
  numero,
  passos,
  comparar,
  toast,
  onda,
  fluxo,
  codigo,
  grafico,
  tabela,
  celular,
  checklist,
  "mito-verdade": mitoVerdade,
  "linha-tempo": linhaTempo,
  camadas,
  alerta,
  fonte,
  campo,
  modelo,
  ranking,
  captura,
  estudio,
  artefato,
  fichario,
  sala,
  produto,
  barras,
  fusao,
  mascara,
  fim,
  "feixe-luz": feixeLuz,
  "aurora-liquida": auroraLiquida,
  "forma-viva": formaViva,
  "papel-rasgado": papelRasgado,
  "recorte-jornal": recorteJornal,
  polaroid,
  odometro,
  "camada-profunda": camadaProfunda,
  "citacao-cinema": citacaoCinema,
  "comparador-cinema": comparadorCinema,
  "numero-impacto": numeroImpacto,
  "lista-cinema": listaCinema,
  "mapa-rota": mapaRota,
  "tela-device": telaDevice,
  "spotlight-foto": spotlightFoto,
  capitulo,
  "linha-historia": linhaHistoria,
  "notificacao-cinema": notificacaoCinema,
  "medidor-cinema": medidorCinema,
  "grafico-linha": graficoLinha,
  "card-perfil": cardPerfil,
  "clipe-citacao": clipeCitacao,
  "prova-tela": provaTela,
  "fala-cinetica": falaCinetica,
  "carimbo-impacto": carimboImpacto,
  "caminho-menu": caminhoMenu,
  "quiz-comentarios": quizComentarios,
};

/* CSS e scripts das peças, por cena: cada `montar` acrescenta aqui e o compilador
   esvazia ao terminar a cena. */
let cssPendente = new Map();
let scriptsPendentes = [];

export function cssDePecas() {
  const saida = [...cssPendente.values()].join("\n");
  cssPendente = new Map();
  return saida;
}

export function scriptsDePecas() {
  const saida = scriptsPendentes.join("\n");
  scriptsPendentes = [];
  return saida;
}

/* Contexto leve da cena/estação atual (formato 16:9|9:16 e largura útil)
   herdado automaticamente por peças e subpeças sem quebrar assinaturas. */
let contextoAtual = { formato: "16:9", larguraUtil: null };

export function contextoDePecas() {
  return contextoAtual;
}

/* Toda peça passa por aqui: é o ponto único em que a caixa das frases é
   corrigida (primeira letra maiúscula) antes de medir e desenhar. Ver
   biblioteca/prosa.mjs para as isenções. */
export function montarPeca(tipo, props = {}) {
  const mod = PECAS[tipo];
  if (!mod) {
    throw new Error(
      `peça "${tipo}" não existe. Disponíveis: ${Object.keys(PECAS).join(", ")}`,
    );
  }
  const comContexto = {
    ...props,
    formato: props.formato ?? contextoAtual.formato,
    _larguraUtil: props._larguraUtil ?? contextoAtual.larguraUtil,
  };
  const saida = mod.montar(caixaDeProsa(tipo, comContexto));
  if (!saida || typeof saida.html !== "string") {
    throw new Error(`peça "${tipo}" não devolveu html`);
  }
  if (saida.css) cssPendente.set(tipo, saida.css);
  if (saida.script) scriptsPendentes.push(saida.script);

  const zVal = Number(props.z);
  if (Number.isFinite(zVal) && zVal !== 0) {
    const pos = posicionada(props);
    const idAttr = props.id != null && String(props.id).trim()
      ? ` data-camada-id="${String(props.id).trim().replace(/"/g, "&quot;")}"`
      : "";
    const htmlComZ = pos
      ? `<div class="cv-camada-z" data-camada-z="${zVal}"${idAttr} style="position:absolute;inset:0;transform:translateZ(${zVal}px);transform-style:preserve-3d;pointer-events:none"><div style="pointer-events:auto">${saida.html}</div></div>`
      : `<div class="cv-camada-z" data-camada-z="${zVal}"${idAttr} style="transform:translateZ(${zVal}px);transform-style:preserve-3d">${saida.html}</div>`;
    return { ...saida, html: htmlComZ };
  }

  return saida;
}

export function htmlDePecas(pecas = [], ctx = null) {
  const anterior = contextoAtual;
  if (ctx) {
    contextoAtual = {
      formato: ctx.formato ?? anterior.formato,
      larguraUtil: ctx.larguraUtil !== undefined ? ctx.larguraUtil : anterior.larguraUtil,
    };
  }
  try {
    return pecas.map((p) => montarPeca(p.tipo, p).html).join("\n");
  } finally {
    contextoAtual = anterior;
  }
}
