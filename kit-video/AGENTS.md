# Kit-Video (template)

> **Regra de ouro — o kit é ponto de partida, nunca limite:** use as peças, poses e cenas prontas para ganhar velocidade e manter a identidade do canal, mas **nunca se restrinja ao catálogo**. Sempre que a história pedir algo melhor ou mais expressivo, crie livremente novas imagens, cenários, personagens, poses, peças (`biblioteca/pecas/`) ou cenas sob medida (`custom` + GSAP). O que existe se compõe; o que eleva o vídeo se cria.

> **Resumo rápido de 1 página (Golden Path v5, 5 layouts, 25 peças core e comandos):** leia [`GUIA-IA.md`](GUIA-IA.md) primeiro.
> **Para criar uma peça nova:** veja [`COMO-CRIAR.md`](COMO-CRIAR.md).
> **Catálogo vivo (gerado no build):** [`biblioteca/CATALOGO.md`](biblioteca/CATALOGO.md).

**Sobre a narração:** a voz padrão é a voz padrão do MCP de gerar TTS. Pode ajustar o estilo para encaixar melhor, mas a voz não muda sem o usuário pedir.

---

## Golden Path v5 (Comece por aqui — Zero `x`/`y`)

```js
import { presetCinema } from "../biblioteca/presets-cinema.mjs";

export default {
  ...presetCinema("documentario", "16:9"), // mundos: documentario, noir-tech, kinetic-pop, financas, ciencia, quadro-branco, retro, claro-tech (ou aliases: editorial, noir-luz, kinetic)
  titulo: "Nome do vídeo",
  slug: "nome-do-video",
  formato: "16:9", // ou "9:16"
  fala: [{ json: "montagem/fala-nome-do-video.json", em: 0 }],
  audio: [{ id: "vo-01", src: "assets/audio/01-gancho.wav", start: 0, vol: 1.2, lane: 2 }],
  cenas: [
    { id: "c01-gancho", bloco: "livre", dur: 5, valores: { layout: "palco", pecas: [
      { tipo: "fala-cinetica", texto: "O método **simples** e *direto* para ~~chutar~~ testar", at: 0.2 },
    ] } },
  ],
};
```

Valide em 3 comandos:

```powershell
node motor\build.mjs montagem\<slug>.mjs --strict
node ferramentas\auditar.mjs montagem\<slug>.mjs
node motor\hf.mjs check
```

---

## O que é

Um kit de vídeo narrado em HyperFrames. A montagem é dados; a biblioteca é código; o build transforma um no outro.

```
montagem/*.mjs        ← o vídeo (única coisa que muda por vídeo)
biblioteca/
  cenas/livre.mjs     ← cena 2D ágil no quadro fixo (peças posicionadas)
  cenas/canvas.mjs    ← cena 2.5D / Infinite Canvas (estações, conectores SVG, câmera 3D)
  cenas/custom.mjs    ← escape hatch: composição HTML/CSS/GSAP sob medida
  pecas/*.mjs         ← 80 peças: 25 core em GUIA-IA.md + 55 especializadas (inclui `fim`)
  transicoes/*.mjs    ← 13 transições (5 clássicas + 8 cinema: chicote, explosao-forma, fita-corte, zoom-corte, flash-luz, rasgo, persiana, flash-tema)
  overlays/*.mjs      ← 9 overlays (barra-progresso, canto, marca, carimbo, rabisco, faisca, legenda, cinema-look, trilha-capitulos)
  presets-cinema.mjs  ← presets de 1 linha para os 8 temas alternativos (`presetCinema`; `padrao` é a identidade base)
  trilha.mjs          ← mixagem determinística de trilha sonora (LUFS, ducking, loop crossfade, fades)
  som.mjs             ← nível de cada efeito medido do arquivo (não chutado)
  personagem.mjs      ← fichário das poses do personagem
cenas-especiais/      ← composições artesanais carregadas pelo bloco `custom`
assets/               ← film.css, fontes, personagem, desenhos, SFX, áudio
  lib/                ← gsap.min.js e kit-motor.js (runtime seek-safe, gerado pelo build)
  personagem/         ← poses recortadas do personagem (vazio no template)
  desenhos/           ← objeto ou aparelho gerado que uma peça usa (margem já recortada)
  imagens/            ← imagem solta (captura, arte de outro vídeo)
  audio/              ← narração e trilha (vazio no template)
  sfx/                ← efeitos sonoros do kit
motor/                ← compilar.mjs, validar.mjs, motor.mjs, build.mjs, hf.mjs, medir-alvo.mjs (protegido contra limpeza de snapshot)
GUIA-IA.md            ← guia de 1 página (Golden Path v5, 5 layouts, 25 peças core e comandos)
AGENTS.md             ← este mapa (o que existe e as regras)
COMO-CRIAR.md         ← como criar peça, testar e não quebrar o resto
```

Comandos (Windows, macOS e Linux — AI Studio e OpenCode local):

```bash
node motor/build.mjs montagem/demo-canvas-v3.mjs
node motor/build.mjs montagem/<slug>.mjs --episodio <slug>   # exporta pacote autocontido .render-source/ para o Feed
node motor/build.mjs montagem/<slug>.mjs --mapa              # dry-run: timeline, estações, âncoras e diagnósticos
node motor/build.mjs montagem/<slug>.mjs --strict --json     # bloqueia avisos e imprime resumo em JSON (--forcar ignora bloqueio)
node motor/hf.mjs lint
node motor/hf.mjs check                                       # em 9:16 ativa --caption-zone automaticamente
node motor/hf.mjs snapshot --at 5.5,19 --no-end --keep
node motor/hf.mjs render --quality delivery -o renders/<slug>.mp4
```

O wrapper `motor/hf.mjs` usa o `hyperframes` local do workspace quando disponível (Windows, macOS e Linux), limpa `.hf-tmp`/`.hyperframes` ao finalizar em `kit-video/` (com `--staging` opt-in em diretório temporário) e cai para `npx --yes hyperframes@latest` fora dele. Em cenas `livre` ou estações `canvas`, `layout: "pilha"` empilha peças verticalmente sem cálculo manual de `y`, e `ajustar: true` em `titulo` ajusta o tamanho da fonte à largura útil.

### Como ler o `check`

- **`error`** é o que impede o render: texto coberto, caixa estourando, contraste abaixo de AA. Conserte.
- **`warning` de lint** `composition_file_too_large` aparece quando uma cena passa de ~300 linhas. É o desenho do kit (uma composição por cena) — esperado, não é defeito.
- **`info`** é aviso de composição. Fundo decorativo que passa do quadro é intencional e já vem marcado com `data-layout-allow-overflow`.
- Para guardar o JSON no PowerShell: `check --json | Out-File -Encoding utf8 relatorio.json`. O `>` do PowerShell grava UTF-16 e corrompe o arquivo.

### Paleta e mídia

- **Uma fonte de cor.** Toda cor vem dos tokens do `:root` de `assets/film.css` — não há `rgba()` literal nas peças, nas transições nem no motor. Trocou token, mudou o vídeo inteiro.
- **Tamanho de imagem.** Logo e poses até 512 px bastam (na tela: 84 px e ~900 px). O render recusa composição acima de 16 MB, mas arquivo grande só pesa o projeto.
- **Xadrez pintado.** `transparent_background: true` às vezes devolve um xadrez desenhado, sem alpha. Nesse caso: fundo branco chapado + `remove_background`.

### O que o template já entrega e o que falta

| Já vem pronto | Você coloca |
| --- | --- |
| 80 peças (25 core + 55 especializadas), 13 transições, 9 overlays | poses do seu personagem (`assets/personagem/`) |
| `film.css` com a paleta padrão | sua logomarca (`assets/logomarca.png`) |
| fontes (Montserrat, Nunito, JetBrains Mono) | sua narração (`assets/audio/`) e sua trilha |
| 15 efeitos sonoros + 7 do acervo | capturas de tela dos seus vídeos (`assets/imagens/`) |
| 8 montagens de exemplo (inclui `demo-canvas-v3.mjs`) | — |

---

## Para começar um vídeo novo

**O kit não é copiado.** Ele é o estúdio; um vídeo é uma montagem dentro dele.
Se você copiar o kit para cada pasta de vídeo, passa a ter as 80 peças duplicadas — e a próxima correção só vale em uma cópia.

O que muda por vídeo é **um arquivo**: `montagem/<slug>.mjs`.
O que fica fixo: `biblioteca/`, `assets/film.css`, `motor/`, fontes, personagem, ícones.

### Onde cada coisa vai

| O que | Onde | Observação |
| --- | --- | --- |
| Roteiro, SPEC, referências | pasta do vídeo (`videos/<slug>/`), fora do kit | é fonte de conteúdo, não projeto de render |
| Narração gravada | `assets/audio/01-gancho.wav`, `02-...` | WAV mono 48 kHz; um arquivo por bloco |
| Transcrição por palavra | `work/transcricoes/<vídeo>/01-gancho.transcript.json` | mesmo prefixo do WAV; **uma subpasta por vídeo** |
| Tabela de leitura + JSON de fala | `py -3 ferramentas\palavras.py` gera `montagem/fala-<slug>.json` | tempos já somados |
| Montagem do vídeo | `montagem/<slug>.mjs` | **o único arquivo que você cria** |
| Trilha musical | `assets/audio/trilha.mp3` | MP3 mono 128 kbps: 4 min ≈ 3,8 MB (o mesmo em WAV ≈ 23 MB) |
| Efeitos | `assets/sfx/` | os 22 SFX já existem no kit, em WAV |
| Render | `renders/<slug>.mp4` | saída do CLI; `renders/demos/` é só para demos |
| Entrega | `videos/<slug>/` | **o MP4 sai de `renders/` e vai para cá** no fim |

### Passo a passo

1. **Copie um molde**: `montagem/demo-livre.mjs` (9 cenas, 55 s, com SFX e sem narração). Para vídeo narrado, acrescente `fala` e `audio` de voz.
   O texto das demos fala do assunto do canal de origem (tecnologia/IA): copie a estrutura e troque as falas pelas suas.
2. **Coloque os WAVs** da narração em `assets/audio/`, com prefixo numérico (`01-gancho.wav`, `02-...`).
3. **Coloque as transcrições** em `work/transcricoes/<slug>/` com o mesmo prefixo (`01-gancho.transcript.json`), no formato lista `[{ "text": "...", "start": 0.3, "end": 0.5 }, ...]`. Também aceita `{ "words": [...] }` (OpenAI/whisper) e o JSON do whisper.cpp (`transcription[].tokens[]` com `offsets` em ms); pasta vazia ou formato desconhecido termina com erro (exit 1). **Uma subpasta por vídeo**.
4. **Gere a tabela de leitura e o JSON de fala**:
   ```powershell
   py -3 ferramentas\palavras.py work\transcricoes\<slug> assets\audio montagem\fala-<slug>.json
   ```
   Sem argumentos ela usa a raiz de `work/transcricoes/` e sobrescreve `montagem/fala.json`. Sempre passe as três pastas.
   O `off` de cada bloco (no cabeçalho `--- 01-gancho (off 12.40) ---`) é o `start` que o WAV deve ter em `audio`. Se os dois não baterem, a âncora por palavra fica deslocada.
5. **Declare na montagem**:
   ```js
   export default {
     titulo: "Nome do vídeo",
     slug: "nome",
     cenas: [ /* ... */ ],
     transicoes: [ /* ... */ ],
     overlays: [ /* ... */ ],
     fala: [{ json: "montagem/fala-<slug>.json", em: 0 }],
     audio: [
       { id: "vo-01", src: "assets/audio/01-gancho.wav", start: 0, vol: 1.2, lane: 2 },
       { id: "mus",   src: "assets/audio/trilha.mp3", start: 0, dur: 55.5, vol: 0.2, lane: 3 },
     ],
     sfx: [efeito("assets/sfx/caneta.wav", 3.85, { alvo: -16 })],
   };
   ```
   `fala` é o que permite escrever `at: "nunca"` numa peça. `audio` é o som que toca.
6. **Build**: `node motor/build.mjs montagem/<slug>.mjs` (ou adicione `--episodio <slug>` para exportar direto para `../videos/<slug>/.render-source/` com `manifest.json`)
7. **Confira**: `node motor/hf.mjs lint` e `node motor/hf.mjs check` → 0 erros; `node motor/hf.mjs snapshot --at ...` nos momentos de virada.
8. **Render**: `node motor/hf.mjs render --quality delivery -o renders/<slug>.mp4` (ou pelo botão **Renderizar MP4** no Feed do estúdio)
9. **Entregue**: leve o MP4 para a pasta do vídeo.
   ```powershell
   Move-Item renders\<slug>.mp4 ..\videos\<slug>\<slug>.mp4
   ```
   Ali ficam só o que se entrega e o que não se refaz igual: o `youtube.md` (embalagem), as thumbnails e o `roteiro.md`. O `renders/` é saída do CLI, não acervo.
   Nada disso entra no git (`videos/*`): a entrega é de um vídeo, não do kit. O repositório guarda o que serve de novo no próximo — peças, acervo de SFX, trilhas em MP3, poses e desenhos.

---

## O acervo cresce a cada vídeo

Todo vídeo termina com o kit maior do que começou. Sempre considere criar coisas novas antes de usar o que já existe. Apenas use o que já existe se for exatamente o que precisa e se não for ficar repetindo o mesmo uso durante um mesmo vídeo.

---

## Formato: 16:9 é o padrão, 9:16 é o Short

A montagem declara `formato: "9:16"` (sem declarar, é 16:9 — nada muda nos vídeos longos).

### Comando de check para shorts

Não precisa passar flag: em 9:16 o `motor/hf.mjs` já injeta `--safe-zone shorts`
(e `--caption-zone`). Sem a safe zone, o check cobriria TikTok e Reels também.
Para conferir contra outra plataforma, passe `--safe-zone tiktok` ou
`--safe-zone reels` (o wrapper respeita a flag que já veio).

---

## Montagem: os três blocos de cena

Você pode **misturar** `livre`, `canvas` e `custom` no mesmo vídeo (com as mesmas transições, overlays e áudio) — ou fazer um vídeo inteiro em um único plano-sequência `canvas`.

### 1. Bloco `livre` (2D ágil no quadro fixo)

```js
{ bloco: "livre", dur: 6, valores: { pecas: [
    { tipo: "figura", pose: "explicando", lado: "right", pad: 80, bottom: -10, altura: 800, at: 0.3 },
    { tipo: "tag", texto: "o começo de tudo", x: 140, y: 150, at: 0.2 },
    { tipo: "titulo", linhas: ["é só", "pedir"], tamanho: 110, glow: true, x: 140, y: 200, at: 0.6 },
    { tipo: "texto", texto: "sem código, sem manual", tamanho: 32, cor: "var(--ink-soft)", x: 140, y: 470, at: 1.3 },
    { tipo: "prompt", x: 140, y: 620, w: 900, at: 2.0, texto: "resuma este texto em 5 tópicos" },
] } }
```

### 2. Bloco `canvas` (2.5D Motion Graphics / Infinite Canvas v3)

Usa as mesmas 80 peças distribuídas em **estações** num espaço 3D contínuo com paralaxe (`z` por estação **e** por peça interna), **6 layouts automáticos** (`grade`, `trilha`, `espiral`, `hub`, `arvore`, `corredor-z`), **`zonas`** de agrupamento, conectores SVG com **cometas e `rotulo`**, **estação `custom` embutida**, **climas dinâmicos de `acento`**, **`atmosfera` 3D determinística**, **`tempoRelativo` (`@chegada`/`@pouso`)**, **Auto-SFX (`sfxAuto`)**, **holofote / molduras estilizadas** (`hud`, `vidro`, `blueprint`, `cartao`, `flutuante`), **minimapa HUD** ao vivo, Depth of Field inteligente e **macros de câmera** (`mergulho`, `sobrevoo`, `revelacao`, `orbita`, `salto`, `trilha`).

```js
{ bloco: "canvas", dur: 21.5, valores: {
    preset: "mapa",          // opcional: "explicador" | "mapa" | "tunel" | "shorts"
    perspectiva: 1120,
    layout: "hub",           // "grade" | "trilha" | "espiral" | "hub" | "arvore" | "corredor-z"
    tempoRelativo: true,     // at aceita "@chegada+0.2", "@pouso+0.3", "@saida-0.3" e escape "=12.4"
    atmosfera: "poeira",     // "poeira" | "estrelas" | "grid-3d" (determinístico por seed, máx 24)
    sfxAuto: true,           // gera whoosh/pulso automático em voos e cometas
    conectores: "auto",      // ou lista [{ de, para, rotulo, at, dur }]
    minimapa: true,          // radar HUD no canto (some no "geral")
    zonas: [{ id: "z1", rotulo: "NÚCLEO", estacoes: ["e1"], cor: "cyan" }],
    estacoes: [
      { id: "e1", moldura: "hud", pecas: [ /* aceita id e z interno para paralaxe/sub-alvo */ ] },
      { id: "e2", ry: 14, moldura: "vidro", aparecer: "no-foco", pecas: [ /* ... */ ] },
      { id: "e3", tipo: "custom", html: "...", css: "...", script: "..." },
    ],
    camera: [
      { alvo: "e1", estilo: "mergulho", acento: "cyan", at: 0.2, dur: 1.0 },
      { alvo: "e1#destaque", zoom: 1.25, at: 3.0, dur: 1.0, ease: "expo.inOut" },
      { alvo: "e2", estilo: "salto", alinhar: true, rz: -2, acento: "amber", at: 5.2, dur: 1.7 },
      { alvo: ["e1", "e2"], at: 15.8, dur: 1.5 },
      { alvo: "geral", estilo: "revelacao", at: 18.4, dur: 1.6 },
    ],
} }
```

- **Motor multi-passo & easing (em qualquer cena):** toda peça aceita `ease`, `ease2`, `passos: [{ at, anim, dur, ease }]` (ou `passosAnim` na peça `passos`), novos verbos de ênfase (`destacar`, `pulsarForte`, `balancar`, `flutuarSuave`) e saídas (`slideOutL`, `slideOutR`, `dropOut`, `shrinkOut`, `blurOut`, `wipeOut`).
- **Alvos avançados de câmera & `--mapa`:** `alvo` aceita `"id"`, `"id#pecaId"` (close-up numa peça), `["e1", "e2"]` (enquadramento conjunto), `regiao: { x, y, w, h }`, `"geral"` ou `x`/`y` manuais. Use `alinhar: true` para compensar estações inclinadas (`rx`/`ry`/`rz`) e `node motor/build.mjs <montagem> --mapa` para inspecionar `@chegada`/`@pouso`/`@saida`, âncoras e diagnósticos em dry-run sem gerar arquivos.
- **Trilha LUFS + Legenda + Alinhamento TTS:** declare `trilha: { src: "Pulso Leve/Pulso Leve - Versão 5.mp3", alvoLufs: -26, fadeIn: 1.2, fadeOut: 2 }` na montagem para mixagem automática (com ducking sobre `audio`), use o overlay `{ nome: "legenda", em: 0, dur, valores: { estilo: "karaoke"|"bloco"|"minimal" } }`, e passe `--alinhar` (ou `--srt`) em `scripts/generate-tts.ts` para gerar `<nome>.fala.json` automaticamente via `gemini-4-hydrogen` (com fallback automático para `gemini-3.1-flash-lite`).

### 3. Bloco `custom` (Escape Hatch HTML/CSS/GSAP)

Para cenas artesanais que fogem do catálogo de peças (SVG procedural, Canvas 2D, WebGL ou GSAP sob medida), acopladas à mesma timeline, áudio e transições do kit:

```js
// Modo arquivo externo (recomendado para cenas elaboradas):
{ bloco: "custom", dur: 6, valores: {
    src: "cenas-especiais/orbita-dados.html",
    dados: { titulo: "LIBERDADE TOTAL" },
} }

// Modo inline (rápido para experimentos curtos):
{ bloco: "custom", dur: 5, valores: {
    html: '<div id="meu-bloco">...</div>',
    css: '#meu-bloco { color: var(--cyan); }',
    script: "tl.fromTo('#meu-bloco', { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0);",
} }
```

### 4. Motor Cinematográfico v5 (9 Mundos, Layouts Automáticos Zero `x/y` & 21 Peças Cinema)

Use `presetCinema(mundo, formato)` de `biblioteca/presets-cinema.mjs` para configurar tema, `look` e `sfxAuto: true` em 1 linha:

- **9 Mundos Visuais (`tema` no filme ou na cena — funciona em `livre` e `canvas`):**
  `"padrao"`, `"claro-tech"`, `"noir-luz"`, `"editorial"`, `"kinetic"`, `"financas"`, `"ciencia"`, `"quadro-branco"`, `"retro"`.
- **5 Layouts Automáticos em `livre` (Zero `x`/`y` — à prova de erro em 16:9 e 9:16):**
  - `layout: "palco"` (1 protagonista centralizado)
  - `layout: "split"` (Esquerda/Direita em 16:9 · Topo/Base em 9:16)
  - `layout: "mural"` (grade 2×2 em 16:9 · cascata em 9:16)
  - `layout: "trio"` (3 colunas em 16:9 · 3 faixas em 9:16)
  - `layout: "pilha"` (coluna vertical com gap; o jeito do 9:16)
  - Peças sem `at` recebem escalonamento automático (`0.2, 0.55, 0.9...`).
- **Ergonomia sem calculadora:**
  - `x: "centro"` (ou `centralizar: true`) centraliza peças sem conflitar com `transform` do GSAP.
  - `transicao: "chicote"` (ou objeto `{ nome, dur, valores }`) direto na cena alinha automaticamente o corte.
  - `sfxAuto: true` no filme gera sound design automático para transições e peças táteis.
- **21 Peças Cinematográficas (incluídas nas 80 peças):**
  - *Luz & Morphing:* `feixe-luz`, `aurora-liquida`, `forma-viva`.
  - *Documentário Editorial:* `camada-profunda`, `papel-rasgado`, `recorte-jornal`, `polaroid`, `odometro`, `spotlight-foto`.
  - *Narrativa, Dados, Finanças & Tech:* `capitulo`, `citacao-cinema`, `comparador-cinema`, `numero-impacto`, `lista-cinema`, `linha-historia`, `mapa-rota`, `tela-device`, `notificacao-cinema`, `medidor-cinema`, `grafico-linha`, `card-perfil`.
- **Começar um vídeo novo em 1 comando:** `node ferramentas/novo-video.mjs <slug> --formato 16:9 --mundo documentario` (cria `../videos/<slug>/` e `montagem/<slug>.mjs` pronto no padrão zero `x/y`).
- **13 Transições:** `scan`, `tinta`, `circulo`, `faixa`, `cortina`, `chicote`, `explosao-forma`, `fita-corte`, `zoom-corte`, `flash-luz`, `rasgo`, `persiana`, `flash-tema`.
- **Receita Rápida (Zero `x/y`):**
  ```js
  import { presetCinema } from "../biblioteca/presets-cinema.mjs";
  export default {
    ...presetCinema("financas", "16:9"),
    titulo: "Meu Vídeo", slug: "meu-video", formato: "16:9", fim: 0,
    cenas: [
      { bloco: "livre", dur: 3.5, valores: { layout: "palco", pecas: [{ tipo: "capitulo", numero: "01", titulo: "A VIRADA" }] } },
      { bloco: "livre", dur: 5.0, transicao: "zoom-corte", valores: { layout: "split", pecas: [
        { tipo: "notificacao-cinema", app: "MERCADO", titulo: "Alta de 18%", mensagem: "Em 24 horas." },
        { tipo: "medidor-cinema", de: 20, para: 88, rotulo: "TENSÃO" },
      ] } },
    ],
  };
  ```

Regras gerais de montagem:

- Em `livre`, `pecas` é obrigatório e não pode ser vazio; em `canvas`, `estacoes` é obrigatório e cada estação precisa de `id` único; em `custom`, informe `src` ou `html`.
- Cada peça precisa de `tipo`; o build falha com a lista de tipos válidos.
- Peça de texto solta precisa de `x`/`y`; dentro de `grupo`, `linha` ou `cartao`, flui.
- Título que ocupa duas linhas se escreve com `linhas: ["ninguém", "precisou"]` (um item por linha); Também aceita `\n` em `texto`, convertido automaticamente para `linhas`.
- `at: null` desliga a animação da peça (útil para conteúdo que anima junto com o cartão).
- `moldura: true` desenha os cantos de HUD no quadro da cena (ou moldura de painel na estação de `canvas`).
- Não existe limite de cenas; o limite é editorial.

# Personagem — o apresentador

**Opcional.** Se o seu canal tem um personagem, ele é quem apresenta e explica:
não é "o espectador" nem um avatar genérico — é **quem ensina**. Aparece para dar
rosto ao canal, abrir um assunto, apontar para um painel e fechar o vídeo.
Se o seu canal não tem, use as outras peças e tire as `figura` das montagens.

Arquivos de pose: `assets/personagem/<ação>.png`.
Fichário: `biblioteca/personagem.mjs` — o conjunto que vem junto é **exemplo**;
os nomes das ações descrevem o personagem do kit original, então troque as fichas
pelas suas (os nomes que você criar viram as poses válidas).

**O template não traz as poses.** As do kit original são arte de quem o criou.
Para ter as suas: gere cada pose com fundo transparente, salve em
`assets/personagem/` com o nome da ação, rode `py -3 ferramentas\normalizar-poses.py`
e descreva cada uma no fichário. Sem o PNG, a peça `figura` mostra um quadro de
espera com o caminho do arquivo que falta — nada quebra.

---

## Tela final: a peça `fim`

O fecho do vídeo é a peça `fim`, não uma cena desenhada à mão. Ela monta, em
ordem de importância: o avatar do canal, o nome, o slogan, o botão de inscrever
e o slot do próximo vídeo — um retângulo 16:9 de verdade (940×529 de vídeo), com
o cabeçalho fora da área de vídeo, para uma thumbnail real entrar sem letterbox.

```js
{ tipo: "fim", x: 0, y: 0, at: 0.2,
  titulo: "SEU CANAL",
  sub: "seu slogan aqui",
  rec: { rotulo: "próximo vídeo", nota: "em breve" },
  inscrever: "Inscreva-se",
  despedida: "volte quando quiser" }
```

Sem argumentos ela usa os defaults do template (`SEU CANAL`, `seu slogan aqui`).
Troque esses dois na montagem — ou direto na peça, se o kit for de um canal só.

O cartão tem **piso de 10 s** (`MIN_JANELA`): o build estica a última cena até
lá quando a narração termina colada no corte. Para outro piso use `fim: 12` na
montagem; para desligar, `fim: 0`. A peça recebe `janela` com a duração final e
espaça os ecos do botão até o fim em vez de amontoá-los no começo.

---

## Caixa dos textos

Toda peça passa por `caixaDeProsa` (`biblioteca/prosa.mjs`) antes de desenhar:
a primeira letra da frase sobe sozinha. Não capitalize à mão e não meça texto
antes da regra — o detalhe e as isenções estão em `COMO-CRIAR.md` § 0d.


---

## Direção Cinema-First (na raiz) & Papel do Personagem

- **Toda cena já nasce cinematográfica por padrão:** o motor ativa automaticamente `cinema-look` (grão + vinheta), câmera viva alternada por cena, iluminação ambiente (`.lv-ambiente`) em cenas sem fundo próprio, transições suaves nos cortes e `sfxAuto` (quando os WAVs existem). Não é preciso lembrar de ligar flags manuais — para desligar em algum caso pontual, passe `producao: "cru"` no filme ou `camera: false` / `cinemaLook: false` / `transicaoAuto: false`.
- **Recursos Editoriais & Prova Real v5.1:** 6 peças novas (`clipe-citacao`, `prova-tela`, `fala-cinetica`, `carimbo-impacto`, `caminho-menu`, `quiz-comentarios`), overlay `trilha-capitulos` (barra de pílulas no topo), polaridade clara parametrizável (`tema: "claro-tech"`) + transição `flash-tema`, gesto `tachar` em `kit-motor.js` e `camera: { keyframes: [...] }` no bloco `livre`.
- **Personagem é complemento, nunca limite:** a peça `figura` (mascote/personagem) deve entrar **apenas quando a expressão ou reação dele soma à narrativa** — nunca por hábito em 100% das cenas. Priorize composições cinematográficas cheias (auto-layouts `palco`, `split`, `mural`, `trio`, imagens em tela cheia, gráficos animados, tipografia cinética, `spotlight-foto`, `mapa-rota`, `canvas` 2.5D).

---

## Auditoria Unificada, Prancha & SFX (`ferramentas/auditar.mjs`)

Use o canivete suíço de qualidade antes de chamar o auditor visual ou renderizar:

```powershell
node ferramentas\auditar.mjs --roteiro ..\videos\<slug>\roteiro.md --formato 16:9
node ferramentas\auditar.mjs montagem\<slug>.mjs
node ferramentas\auditar.mjs montagem\<slug>.mjs --prancha
node ferramentas\auditar.mjs --sfx   # preenche WAVs ausentes sem sobrescrever o acervo
```

- **`--roteiro`:** checa vícios de IA, abertura genérica, ritmo de fala e duração estimada antes do TTS.
- **Montagem:** unifica `vazios`, `marcas-fora`, `auditar-pecas`, `mapa-visual`, `poses-do-filme` + detecção de cenas gêmeas, parede de texto e monotonia de ritmo.
- **`--prancha`:** gera folhas de contato 3×3 (16:9) ou 4×3 (9:16) com timestamp e ID da cena estampados em cada quadro.

---

## Mídia Web (`ferramentas/midia-web.mjs`)

Baixe fotos/vídeos livres do Wikimedia Commons, arquivos de URLs públicas ou prints limpos de páginas (salva em `assets/imagens/web/` e registra créditos em `sources.json`):

```powershell
node ferramentas\midia-web.mjs search "consulta" --type image --limit 8
node ferramentas\midia-web.mjs wikimedia "consulta" --index 1 --to-png --max-width 1920
node ferramentas\midia-web.mjs download <url> --to-png --max-width 1920 --trim-start 0 --trim-duration 6
node ferramentas\midia-web.mjs capture <url> --viewport desktop --scale 2
```
