# GUIA-IA.md — Guia de 1 Página do Kit-Video (v5.2)

> Leia isto primeiro ao montar um vídeo. Catálogo completo: [`biblioteca/CATALOGO.md`](biblioteca/CATALOGO.md). Regras detalhadas: [`AGENTS.md`](AGENTS.md).

## 1. Golden Path v5 (Zero `x`/`y` — copie e adapte)

```js
import { presetCinema } from "../biblioteca/presets-cinema.mjs";

export default {
  ...presetCinema("documentario", "16:9"), // ou "9:16" · mundos: documentario, noir-tech, kinetic-pop, financas, ciencia, quadro-branco, retro, claro-tech
  titulo: "Meu Vídeo",
  slug: "meu-video",
  formato: "16:9",
  fala: [{ json: "montagem/fala-meu-video.json", em: 0 }],
  audio: [{ id: "vo-01", src: "assets/audio/01-gancho.wav", start: 0, vol: 1.2, lane: 2 }],
  cenas: [
    { id: "c01-gancho", bloco: "livre", dur: 5, valores: { layout: "palco", pecas: [
      { tipo: "fala-cinetica", texto: "O método **simples** e *direto* para ~~chutar~~ testar", at: 0.2 },
    ] } },
    { id: "c02-comp", bloco: "livre", dur: 6, transicao: "chicote", valores: { layout: "palco", pecas: [
      { tipo: "comparador-cinema", esq: { tag: "MITO", titulo: "Demora horas" }, dir: { tag: "REAL", titulo: "Leva 5 minutos" }, vencedor: "dir", at: "minutos" },
    ] } },
  ],
};
```
*(Gerador rápido: `node ferramentas\novo-video.mjs <slug> --formato 16:9 --mundo documentario`)*

## 2. Os 5 Layouts Automáticos em `livre` (Zero `x`/`y`)

| Layout | Quando usar | Comportamento |
| --- | --- | --- |
| `"palco"` | 1 peça protagonista cheia | Centraliza na safe zone (16:9 e 9:16) |
| `"split"` | 2 peças lado a lado (16:9) ou topo/base (9:16) | Flex centralizado + escalona `at` automaticamente |
| `"trio"` | 3 cards/estatísticas em linha | 3 colunas equilibradas + `at` escalonado |
| `"mural"` | 2–4 cards/fotos em grade | Grade 2×2 automática |
| `"pilha"` | Cabeçalho editorial (`tag` + `titulo` + `texto`) | Empilha verticalmente sem somar pixels |

Extras de posição sem matemática: `x: "centro"` (qualquer peça) e `canto: "tr"|"br"|"tl"|"bl"|"centro"` (em `carimbo-impacto`, com clamp automático na safe zone).

## 3. Tabela de `at` (Timing)

| Valor de `at` | Comportamento |
| --- | --- |
| `"palavra"` | Dispara no instante exato da palavra na transcrição (`film.fala`). Erro bloqueante se não existir! |
| `"palavra#2+0.3"` | 2ª ocorrência da palavra + 0,3 s (também aceita `-0.2`) |
| `0.4` (número) | Segundo exato relativo ao início da cena |
| `null` | **Desliga a animação** — renderiza direto no estado final visível (funciona em todas as peças) |

## 4. As 25 Peças Core (1 linha de exemplo cada)

- **Tipografia & Texto:**
  - `titulo`: `{ tipo: "titulo", linhas: ["TÍTULO", "DE EXEMPLO"], tamanho: 96, ajustar: true, at: 0.2 }` *(também aceita `\n` em `texto`)*
  - `texto`: `{ tipo: "texto", tom: "lead", texto: "Frase curta de apoio.", at: 0.6 }`
  - `tag`: `{ tipo: "tag", texto: "teste real", at: 0.1 }`
  - `fala-cinetica`: `{ tipo: "fala-cinetica", texto: "Ele **parou** e *checou* antes de ~~inventar~~", at: 0.2 }`
  - `citacao-cinema`: `{ tipo: "citacao-cinema", frase: "Clareza vem antes de complexidade.", autor: "Seu Canal", at: 0.2 }`
- **Dados & Comparação:**
  - `numero-impacto`: `{ tipo: "numero-impacto", valor: 95, sufixo: "%", rotulo: "PRECISÃO", at: 0.2 }`
  - `comparador-cinema`: `{ tipo: "comparador-cinema", esq: { tag: "ANTES", titulo: "Manual" }, dir: { tag: "DEPOIS", titulo: "Automático" }, vencedor: "dir", at: 0.2 }` *(aliases: `esquerda`/`direita`)*
  - `grafico-linha`: `{ tipo: "grafico-linha", titulo: "EVOLUÇÃO", variacao: "+340%", pontos: [{ rotulo: "2023", valor: 20 }, { rotulo: "2026", valor: 92 }], at: 0.2 }`
  - `medidor-cinema`: `{ tipo: "medidor-cinema", de: 10, para: 88, rotulo: "CONFIANÇA", at: 0.2 }`
  - `odometro`: `{ tipo: "odometro", de: 2020, para: 2026, rotulo: "ANO", at: 0.2 }`
- **Listas, Estrutura & Narrativa:**
  - `lista-cinema`: `{ tipo: "lista-cinema", titulo: "3 PASSOS", itens: [{ titulo: "Abrir", sub: "Menu inicial" }, { titulo: "Conferir", sub: "Dados reais" }], at: 0.2 }`
  - `linha-historia`: `{ tipo: "linha-historia", titulo: "LINHA DO TEMPO", marcos: [{ ano: "2024", titulo: "Lançamento" }, { ano: "2026", titulo: "Hoje", destaque: true }], at: 0.2 }`
  - `capitulo`: `{ tipo: "capitulo", numero: "01", titulo: "O TESTE REAL", at: 0.1 }`
  - `card-perfil`: `{ tipo: "card-perfil", nome: "Modelo Alpha", sub: "Visão geral", fatos: ["Alta velocidade", "Baixo custo"], at: 0.2 }`
  - `caminho-menu`: `{ tipo: "caminho-menu", passos: ["Configurações", "Geral", "Detalhes"], at: 0.3 }`
- **Mídia, Prova & UI:**
  - `clipe-citacao`: `{ tipo: "clipe-citacao", src: "assets/videos/demo.mp4", durVideo: 6, credito: "Fonte: Referência", titulo: "Prova real", at: 0.15 }`
  - `prova-tela`: `{ tipo: "prova-tela", src: "assets/imagens/print.png", tituloJanela: "Tela real", passos: [{ at: 1.0, zoom: 1.5, cursor: true, caixa: { x: 0.2, y: 0.3, w: 0.4, h: 0.2, rotulo: "AQUI" } }] }`
  - `spotlight-foto`: `{ tipo: "spotlight-foto", src: "assets/imagens/foto.jpg", focoX: 50, focoY: 45, rotulo: "Detalhe", at: 0.2 }`
  - `tela-device`: `{ tipo: "tela-device", modo: "celular", titulo: "App", src: "assets/imagens/app.png", at: 0.2 }`
  - `imagem`: `{ tipo: "imagem", src: "assets/imagens/logo.png", w: 480, at: 0.2 }`
  - `notificacao-cinema`: `{ tipo: "notificacao-cinema", app: "ALERTA", titulo: "Limite atingido", mensagem: "Confira os detalhes.", at: 0.25 }`
- **Impacto, Interação & Fechamento:**
  - `carimbo-impacto`: `{ tipo: "carimbo-impacto", texto: "CONFIRMADO", tom: "ok", canto: "tr", at: 1.2 }` *(toms: `alerta|red`, `ok|lime`, `ciano|cyan`, `amber`, `neutro`)*
  - `quiz-comentarios`: `{ tipo: "quiz-comentarios", pergunta: "Qual venceu?", opcoes: [{ letra: "A", texto: "Opção 1" }, { letra: "B", texto: "Opção 2" }], cta: "COMENTA A LETRA", at: 0.2 }`
  - `figura`: `{ tipo: "figura", pose: "apresentando", lado: "right", altura: 780, at: 0.2 }` *(use só quando a expressão somar à cena)*
  - `fim`: `{ tipo: "fim", x: 0, y: 0, at: 0.2, titulo: "SEU CANAL", sub: "seu slogan aqui", inscrever: "Inscreva-se" }`

## 5. Os 3 Comandos Exatos de Validação

```powershell
node motor\build.mjs montagem\<slug>.mjs --strict
node ferramentas\auditar.mjs montagem\<slug>.mjs
node motor\hf.mjs check
```
*(Render final: `node motor\hf.mjs render --quality delivery -o renders\<slug>.mp4`)*

## 6. Mídia Web (Wikimedia · Download · Captura — `ferramentas/midia-web.mjs`)

```powershell
node ferramentas\midia-web.mjs search "consulta" --type image --limit 8
node ferramentas\midia-web.mjs wikimedia "consulta" --index 1 --to-png --max-width 1920
node ferramentas\midia-web.mjs download https://exemplo.com/foto.jpg --to-png --max-width 1920
node ferramentas\midia-web.mjs capture https://exemplo.com/artigo --viewport desktop --scale 2
```
*(Salva em `assets/imagens/web/` com créditos em `sources.json`; vídeos com `--trim-start`/`--trim-duration` saem seek-safe para HyperFrames.)*
