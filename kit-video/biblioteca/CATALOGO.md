# Catálogo da biblioteca

Gerado por `motor/compilar.mjs` a cada build. Não editar à mão.

## As cenas

O kit oferece três blocos de cena: `livre` (2D ágil no quadro fixo), `canvas` (palco 2.5D / Infinite Canvas) e `custom` (composição HTML/GSAP sob medida).

| Bloco | Quando usar | Duração | Obrigatórios | Opcionais | Não faz |
| --- | --- | --- | --- | --- | --- |
| `livre` | a cena: peças soltas ou organizadas em layouts automáticos (palco\|split\|mural\|trio\|pilha), com tema e câmera viva | 2,4–15 s | pecas | moldura, layout, pilha, tema, camera | HTML solto, peça que não existe, peça de texto sem x/y (exceto quando usa layout automático) |
| `canvas` | palco 2.5D / Infinite Canvas v3: 6 layouts automáticos, câmera 3D com roll/sub-alvo/multi-alvo/arco/seguir/alinhar, tempo relativo, paralaxe interna por peça, molduras estilizadas, estação custom embutida, zonas, climas dinâmicos, atmosfera 3D e Auto-SFX | 5–180 s (cena mista ou vídeo inteiro em plano-sequência) | estacoes | preset, layout, camera, conectores, zonas, props, atmosfera, acento, tempoRelativo, autoFadePassadas, sfxAuto, fundo, perspectiva, drift, dof, focoDestaque, pulso, minimapa, motionBlur, moldura | estação sem id, alvo de câmera inexistente, texto para leitura sem pouso da câmera |
| `custom` | composição sob medida em HTML/CSS/GSAP (ou Canvas/WebGL) acoplada à timeline oficial do filme | 2–180 s | — | src, html, css, script, transparent, herdarEstilos, dados | misturar src e html juntos; depender de requestAnimationFrame fora da timeline GSAP |

## Transições

| Nome | Efeito | Duração |
| --- | --- | --- |
| `scan` | varredura: uma linha de luz desce e um véu escuro cobre o corte | 0.5–0.7 s |
| `tinta` | faixa de cor chapada atravessa a tela cobrindo o corte, com fio de luz na frente | 0.45–0.6 s |
| `circulo` | pulso de luz cresce do centro, cobre o corte e dissolve | 0.45–0.6 s |
| `faixa` | faixa diagonal de luz atravessa a tela cobrindo o corte | 0.45–0.6 s |
| `cortina` | persianas horizontais cobrem a tela em faixas e dissolvem | 0.5–0.7 s |
| `chicote` | whip pan direcional veloz com rastro de motion blur e flash sutil no ponto de corte | 0.38–0.55 s |
| `explosao-forma` | forma geométrica (círculo ou pílula) que explode preenchendo a tela e retrai revelando a nova cena | 0.5–0.75 s |
| `fita-corte` | fita fluida dupla em arco que atravessa a tela costurando o corte entre cenas | 0.5–0.75 s |
| `zoom-corte` | mergulho radial veloz com anéis de luz e flash central cobrindo o corte | 0.42–0.6 s |
| `flash-luz` | queimado orgânico de película (light leak) quente ou frio que dissolve o corte | 0.55–0.85 s |
| `rasgo` | duas folhas com borda rasgada fecham sobre o corte e se abrem revelando a próxima cena | 0.5–0.75 s |
| `persiana` | lâminas cinematográficas paralelas estilo trailer que fecham e abrem revelando a próxima cena | 0.5–0.75 s |
| `flash-tema` | flash horizontal rápido de luz para alternar polaridade de tema (escuro ↔ claro) | 0.32–0.45 s |

## Overlays

| Nome | Efeito | Duração |
| --- | --- | --- |
| `barra-progresso` | orientar em vídeo longo: onde estamos dentro do bloco | 2–3 s (entra no começo da cena) |
| `canto` | moldura de interface: quatro cantos de HUD e um rótulo pequeno, entrando e saindo | 2–4 s |
| `marca` | logomarca discreta no canto, para identificar o canal sem competir com a cena | o vídeo inteiro (ou o trecho escolhido) |
| `carimbo` | selo que bate por cima da cena (reforço, alerta ou veredito) | 1,2–2 s |
| `rabisco` | marca à mão sobre um ponto da cena (círculo, retângulo arredondado ou seta), desenhada por cima | 1,2–2 s |
| `faisca` | as três risquinhas amarelas da marca: surpresa, ideia, 'uau' | 0,6–1,2 s |
| `legenda` | legenda dinâmica sincronizada por palavra (karaokê, bloco ou minimal) para 16:9 e 9:16 | — |
| `cinema-look` | camada de direção de fotografia: grão de película determinístico, vinheta, letterbox, light leak e pulsos de impacto | cena ou vídeo inteiro |
| `trilha-capitulos` | barra de pílulas nomeadas no topo indicando capítulos concluídos, ativo e futuros | 2,5–6 s (ou o bloco inteiro com persistente: true) |

## Peças — Núcleo Recomendado (25)

| Peça | Quando usar | Aceita | Não faz |
| --- | --- | --- | --- |
| `figura` | o personagem do canal recortado, em qualquer ponto do quadro | pose, lado, x, y, altura, largura, bottom, pad, espelhar, at, anim | pose que não existe (o build falha e lista as válidas) |
| `titulo` | a frase grande (display): título de cena, palavra-chave, conclusão | texto (frase de uma linha ou com \n), linhas (um item por linha — forma recomendada), tamanho, cor, caixa, glow, marcar, marcaNa, destaques, anim, at, x, y, w, contorno, ajustar, maxLargura | parágrafo longo; título é para 2–6 palavras. Quebre preferencialmente com `linhas: []` (ou use `\n` em `texto`, que é convertido automaticamente para `linhas`). |
| `texto` | texto de apoio em quatro tons: body (corpo), lead (frase de destaque), mono (código/rótulo) e small (legenda) | texto, tom, tamanho, cor, destaques, anim, at, x, y, w, lineHeight, maiusculas, alinhamento | texto de mais de 3 linhas no tom lead; para isso use cartao |
| `tag` | rótulo pequeno em mono, com ponto de luz: contexto, categoria, 'parte 1', 'teste real' | texto, tamanho, cor, ponto, espacamento, x, y, at, anim | frase inteira; a tag é etiqueta, não argumento |
| `imagem` | imagem solta no quadro: logomarca, captura de tela, arte de outro vídeo | src, w, h, raio, borda, sombra, ajustar, x, y, at, anim | objeto do canal desenhado à mão (isso é peça própria com PNG em assets/desenhos) |
| `fim` | cartão final: avatar do canal, nome, slot 16:9 do próximo vídeo e botão de inscrever | titulo, sub, avatar, promessa, rec {rotulo, nota}, inscrever, janela, t {avatar, nome, sub, promessa, slot, play, botao, onda1, onda2, onda3, pulso1, pulso2}, x, y, at, anim | mais de um slot de recomendação; texto corrido; concorrer com a última frase da narração |
| `odometro` | contador mecânico de anos ou números onde cada dígito rola verticalmente na timeline | de, para, rotulo, estilo (papel\|escuro), tamanho, x, y, at, dur | não aceita texto longo (pensado para anos ou números de até 6 dígitos) |
| `citacao-cinema` | citação ou frase de impacto cinematográfica com aspas sutis, filete de luz crescendo e autor | frase, autor, cor, tamanho, serif, x, y, w, h, at, dur | não usar textos longos de parágrafo inteiro (máx ~22 palavras para manter impacto) |
| `comparador-cinema` | comparação cinematográfica em tela dividida com feixe divisório luminoso e destaque no vencedor | esq {tag, titulo, texto, valor}, dir {tag, titulo, texto, valor}, vencedor (esq\|dir\|nenhum), corEsq, corDir, x, y, w, h, at, dur | não usar mais de 2 colunas/lados (para 3+ itens use `lista-cinema`) |
| `numero-impacto` | grande número estatístico animado com halo luminoso, prefixo/sufixo, rótulo e subtítulo | de, valor, prefixo, sufixo, rotulo, sub, cor, tamanho, x, y, w, h, at, dur | não usar para textos longos; pensado para 1 dado central de alto impacto |
| `lista-cinema` | lista cinematográfica de 2 a 5 itens onde o item ativo ganha brilho e barra luminosa enquanto os anteriores recuam | titulo, itens [{titulo, sub, at}], cor, intervalo, x, y, w, at | não usar mais de 5 itens na mesma tela (quebre em duas cenas) |
| `tela-device` | mockup 3D cinematográfico de celular ou janela com captura de tela, inclinação suave e reflexo de luz no vidro | modo (janela\|celular), titulo, src, legenda, rotY, cor, x, y, w, h, at, dur | não usar backdrop-filter (mantém compatibilidade 3D limpa no Chromium) |
| `spotlight-foto` | destaca um detalhe específico de uma foto com holofote circular, zoom suave e rótulo editorial | src, focoX, focoY, raio, rotulo, sub, cor, x, y, w, h, at, dur | não usar sem imagem `src` |
| `capitulo` | vinheta de abertura de capítulo com número gigante translúcido, feixe de luz e título | numero, rotulo, titulo, sub, cor, x, y, w, h, at, dur | não usar para parágrafos longos; pensado para 2–3,5s de transição entre atos |
| `linha-historia` | linha do tempo cinematográfica com trilha luminosa desenhada ao vivo e marcos datados | titulo, marcos [{ano, titulo, destaque}], cor, x, y, w, h, at, dur | não usar mais de 5 marcos na mesma tela |
| `notificacao-cinema` | notificação ou alerta tátil com ícone, remetente, hora e mensagem entrando com física elástica | app, hora, titulo, mensagem, cor, x, y, w, at, anim | não usar textos de vários parágrafos |
| `medidor-cinema` | medidor semicircular cinematográfico com arco luminoso e agulha física animada de 0 a 100 | de, para, valorTexto, rotulo, sub, cor, x, y, w, at, dur | não aceita valores fora da escala 0–100 para o ângulo do arco |
| `grafico-linha` | gráfico de linha cinematográfico com curva desenhada ao vivo, área luminosa e selo de variação | titulo, variacao, pontos [{rotulo, valor}], cor, x, y, w, at, dur | não usar menos de 2 pontos ou mais de 8 pontos |
| `card-perfil` | ficha cinematográfica de pessoa, empresa ou conceito com retrato, nome, subtítulo e fatos-chave | nome, sub, src, fatos [], cor, x, y, w, at, dur | não usar mais de 4 fatos na mesma ficha |
| `clipe-citacao` | reproduz clipe de vídeo de referência com badge de crédito/fonte, inclinação 3D opcional, punch-in (zooms) e destaques com cursor | src, durVideo, startVideo, mediaStart, credito, timestamp, titulo, etapa, modo (palco\|janela\|full), rotY, ratio, w, h, zooms [{at,dur,scale,ox,oy}], destaques [{x,y,w,h,at,ate,cor,rotulo,cursor}], legenda, x, y, at, anim | reproduzir áudio interno do clipe (sempre mudo; áudio entra na trilha da montagem); usar backdrop-filter em 3D |
| `prova-tela` | janela 3D de captura de tela (ou vídeo) com passos declarativos de punch-in, cursor guiado e bounding box luminoso | src, tipoMidia (imagem\|video), durVideo, startVideo, mediaStart, tituloJanela, credito, rotY, desfocado, ratio, w, h, passos [{at, dur, zoom, ox, oy, caixa:{x,y,w,h,cor,rotulo}, cursor, revelar}], x, y, at, anim | usar backdrop-filter em contexto 3D; animar ou deformar o conteúdo fora de zoom/pan limpos |
| `fala-cinetica` | tipografia cinética editorial mista no palco principal (leve + bold glow + itálico acento + tachado) com entrada palavra a palavra | texto, linhas, tamanho, passo, at, alinhar (center\|left\|right), cor, corAncora, corEnfase, corTachado, w, x, y | parágrafo longo (máx. 12–16 palavras por quadro para manter leitura rápida) |
| `carimbo-impacto` | carimbo inclinado posicionável sobre provas ou textos com entrada slam elástica e micro-shake de impacto | texto, sub, tom (alerta\|red\|ok\|lime\|ciano\|cyan\|amber\|neutro\|ink), cor, tamanho, rot, impacto, canto (tr\|br\|tl\|bl\|centro), margem, x, y, at | frases longas (use 1 a 3 palavras de impacto no texto principal) |
| `caminho-menu` | breadcrumb de caminho de configurações ou menu com acendimento sequencial em pílulas conectadas | passos [], titulo, orientacao (vertical\|horizontal), cor, at, passo, w, x, y | mais de 5 níveis de menu (mantenha nomes curtos de interface) |
| `quiz-comentarios` | enquete visual interativa com opções A/B/C em cascata e pílula CTA para comentários antes de uma revelação | pergunta, opcoes [{letra, texto}], cta, cor, at, passo, w, x, y | mais de 4 opções na mesma tela; textos longos dentro das alternativas |

## Peças — Especializadas / Legado (55)

| Peça | Quando usar | Aceita | Não faz |
| --- | --- | --- | --- |
| `nota` | régua de luz curta + legenda pequena (rodapé de cena, fonte, assinatura) | texto, cor, larguraRegua, espessura, gap, x, y, at, anim | duas linhas de texto; a nota é uma linha |
| `grupo` | empilha peças na vertical, com espaço entre elas | pecas, x, y, w, gap, alinhar, at, anim | grupo com posição própria dentro de outro grupo (use o fluxo) |
| `linha` | coloca peças lado a lado numa faixa (ícone + texto, chip + texto, botões) | pecas, x, y, w, gap, alinhar, justificar, at, anim | quebrar linha sozinha; se não couber, diminua o conteúdo ou use grupo |
| `cartao` | card azul arredondado que segura outras peças (ou HTML pronto); com `hud` ganha cantos de interface | pecas\|html, tom (azul\|destaque\|escuro\|vazio), hud, rotulo, x, y, w, h, pad, layout, gap, alinhar, justificar, borda, raio, sombra, at, anim | cartão dentro de cartão; use grupo dentro do cartão. Com `h` fixo o conteúdo já centraliza no eixo vertical — só passe `justificar` para mudar isso |
| `chip` | pílula curta: estado, categoria, versão, atalho, nome de ferramenta | texto, estilo (cyan\|solid\|dashed\|violet\|amber), tamanho, icone, x, y, at, anim | frase com mais de 4 palavras; para argumento use texto |
| `selo` | carimbo torto de luz: 'testado', 'beta', 'grátis', 'em 2026' | texto, cor, tamanho, rot, x, y, at, anim | frase longa; o selo é uma ou duas palavras |
| `icone` | glifo de interface (spark, brain, chip, bot, chat, search, code…) em traço de luz | nome, tamanho, cor, fundo, raio, x, y, at, anim | desenho de cena; objeto e personagem são imagem gerada |
| `regua` | linha de luz que cresce: separador, sublinhado de bloco, eixo | largura, espessura, cor, degradê (true), x, y, at, anim, dur | desenhar caixa; para moldura use cartao |
| `fundo` | o mundo atrás da cena: ondas da marca, grade, aurora, globo pontilhado, circuito ou scanlines | qual (ondas\|grade\|aurora\|globo\|circuito\|scan\|vazio), opacidade, x, y, d, at | duas variantes na mesma cena; o fundo é um só e a cena se desenha por cima |
| `marcador` | traço à mão em volta de algo que já está na tela: círculo, retângulo arredondado ou seta | forma (circulo\|caixa\|seta), caixa {left,top,width,height}, cor, grossura, rot, fatias, at, dur | marcar sem saber a caixa do alvo — meça a peça e passe os números |
| `prompt` | a caixa de pedido: o que a pessoa escreve para a IA — com digitação, cursor e botão de enviar | texto, dica, rotulo, icone, w, h, enviar, status, at, anim, x, y | duas caixas na mesma cena; para conversa use chat |
| `chat` | conversa em balões: a pergunta da pessoa e a resposta da IA, na ordem em que são ditas | mensagens [{de:'voce'\|'ia', texto, at, digitando}], largura, tamanho, avatar, textura, x, y, gap, at, anim | conversas longas com mais de 5 balões na mesma cena (quebre em duas cenas ou estações) |
| `terminal` | janela de terminal: comandos digitados e saídas aparecendo linha por linha | titulo, linhas [{texto, tipo:'cmd'\|'out'\|'ok'\|'warn'\|'info', at, digitar}], w, x, y, at, anim | bloco de código longo; para isso use janela com texto |
| `janela` | janela de navegador/programa: barra com endereço e uma área de conteúdo que aceita peças | url, titulo, pecas\|html, w, h, pad, fundo, x, y, at, anim | conteúdo interativo; a área é só o palco — quem anima são as peças de dentro |
| `cursor` | o ponteiro do mouse entrando e clicando num ponto (com onda de clique) | x, y, tamanho, cor, clicar, at, at2, anim | trilha longa pelo quadro; o cursor entra no ponto e clica |
| `token` | o texto picado em pedaços, como a IA lê: cada pedaço acende em ordem | texto, tokens, tamanho, w, x, y, at, cor, legenda, contar | texto corrido; para ler uma frase use texto |
| `rede` | rede de nós e conexões que se desenha: como um modelo liga informação | nos [{x,y,r,rotulo}], ligacoes [[i,j]], w, h, cor, x, y, at, anim | mais de 12 nós; a leitura vira teia |
| `barra` | barra de comparação com rótulo e valor: quanto cada opção ocupa | rotulo, valor, max, sufixo, w, h, cor, x, y, at, anim | valor sem escala; barra decorativa |
| `medidor` | anel de progresso com número no centro: confiança, precisão, percentual | valor (0–100), rotulo, tamanho, cor, sufixo, x, y, at, anim | mais de um anel na mesma peça |
| `numero` | número grande que conta de 0 até o valor, com sufixo e rótulo | valor, sufixo, rotulo, tamanho, cor, contagem, pulsar, x, y, at | dois números na mesma peça; número sem unidade quando a unidade importa |
| `passos` | sequência numerada em cartões ligados por uma linha: passo 1, 2, 3 | passos [{titulo, texto}], ativo, w, gap, x, y, at, anim | mais de 5 passos numa faixa; a partir daí use lista vertical (grupo) |
| `comparar` | dois painéis lado a lado (antes/depois, com IA/sem IA) com uma seta no meio | esquerda {rotulo,titulo,texto,pecas}, direita {…}, destaque (direita\|esquerda), w, h, gap, x, y, at, anim | mais de dois lados; para três opções use passos ou cartões |
| `toast` | aviso curto que entra no canto: 'resposta pronta', 'download concluído' | titulo, texto, icone, cor, w, x, y, at, anim | duas notificações empilhadas na mesma cena |
| `onda` | onda de áudio em barras: voz, música, som — o gesto de 'está ouvindo' | barras, w, h, cor, x, y, at, anim | onda que representa dado real; é textura de áudio, não gráfico |
| `fluxo` | caminho de nós ligados por setas que se desenham: entrada → modelo → saída | nos [{titulo, texto, icone}], destaque, w, x, y, at, anim | mais de 4 nós numa faixa (acima disso use passos); ramificar o caminho |
| `codigo` | bloco de código com realce de sintaxe, linha a linha, e saída opcional | linhas, titulo, linguagem, destaques, saida, w, fonte, x, y, at, anim | realce de linguagem exótica; cobre Python, JS e shell pelo vocabulário comum |
| `grafico` | linha ou área com eixo, grade e ponto final: evolução, adoção, preço no tempo | valores, rotulos, w, h, cor, area, sufixo, titulo, grade, x, y, at, anim | mais de 12 pontos (vira ruído); duas séries na mesma peça (use duas peças) |
| `tabela` | tabela de comparação: ferramentas, planos ou opções com uma coluna em destaque | colunas, linhas, destaque, w, legenda, x, y, at, anim | mais de 5 linhas e 4 colunas; célula longa (é tabela, não parágrafo) |
| `celular` | mockup de celular com a tela viva: a área interna aceita peças, como uma janela pequena | pecas\|html, w, x, y, at, anim, sombra | tela com muito texto (a largura útil é ~300 px); para desktop use janela |
| `checklist` | lista de conferência: cada item ganha o traço do check em ordem | itens [{texto, ok, nota}], titulo, contador, w, x, y, at, anim | mais de 6 itens; para etapas numeradas use passos |
| `mito-verdade` | dois painéis opostos: o que se repete por aí (riscado) e o que é de fato | mito, verdade, rotuloMito, rotuloVerdade, w, gap, x, y, at, anim | texto longo dos dois lados; cada lado é uma frase |
| `linha-tempo` | eixo com marcos datados: história, versões, lançamentos em ordem | marcos [{data, titulo, texto, estado}], w, h, escala, estatico, at, anim | mais de 6 marcos; texto longo em cada marco |
| `camadas` | rede em camadas: colunas de nós ligados de ponta a ponta, a profundidade do modelo | camadas [4,6,6,3], rotulos, w, h, cor, x, y, at, anim | mais de 5 camadas ou 8 nós por camada; para um grafo solto use rede |
| `alerta` | faixa de aviso com ícone: cuidado, erro comum, dica de segurança | texto, titulo, tom (cuidado\|erro\|dica), w, x, y, at, anim | mais de duas linhas de texto; o alerta é um recado, não um parágrafo |
| `fonte` | citação com autor e veículo: dá lastro ao que está sendo dito | texto, autor, veiculo, ano, w, x, y, at, anim | citação longa (é uma frase); para números use numero ou grafico |
| `campo` | barra de entrada de mensagem: o lugar onde a pessoa ainda vai escrever | texto, w, tamanho, icone, tom, x, y, at, anim | texto longo (é um placeholder de uma linha); para a conversa já escrita use chat |
| `modelo` | o cartão de um modelo de IA: versão, nome, papel e estado — a peça de uma família (Gemini, GPT, Claude) | nome, versao, papel, cor, estado (normal\|aceso\|apagado\|fantasma), icone, badge, nota, w, h, x, y, at, anim | dois modelos no mesmo cartão; parágrafo no papel (é uma linha de posicionamento, 2–4 palavras) |
| `ranking` | placar de comparação: uma linha por modelo, com barra e valor contando em ordem — quem está na frente fica evidente | linhas [{nome, valor, cor, nota, at}], max, unidade, w, destaque, legenda, titulo, x, y, at, anim | mais de 6 linhas; misturar unidades na mesma escala; barra sem limite (informe max) |
| `captura` | print de tela em moldura de navegador, com aproximação numa região do print e destaques que acendem em ordem — a prova na tela | src, ratio, url, titulo, w, h, foco {x,y,w,h} (0–1 do print), destaques [{x,y,w,h,at,cor,rotulo}], legenda, x, y, at, anim | animar o print (girar/esticar); usar como decoração sem que a fala esteja apontando para ele |
| `estudio` | painel Studio em grade: nove tiles desenhados, o vazio de décimo lugar, a lupa que procura e o tile de site fora da grade | w, x, y, acesos (índices ou 'todos'), t {acesos, site, vazio}, apagado, vazio, site, rotulo, escala, lupa {at, dur}, at, anim | mais de nove opções; o site nunca entra na grade — ele é o que não existe no painel |
| `artefato` | a página gerada: moldura de artefato com abas e um corpo por tipo (generico, revisao, dados, projeto) | variante (generico\|revisao\|dados\|projeto), w, h, x, y, abas, rotulo, t {abas, corpo, grafico, quiz, check, progresso, total, meses, categorias, filtro, colunas, mover}, at, anim | texto corrido dentro da página; a página é estrutura, não conteúdo |
| `fichario` | a caixa-arquivo aberta: recebe cartões de fonte, ganha redoma e placa, e mostra o globo apagado lá fora | w, x, y, cartoes [{nome, icone, at}], domo {at, placa}, globo {at, texto}, at, anim | animar o PNG (nada de girar/esticar); a redoma é SVG, os cartões são desenho |
| `sala` | o fichário de lado com a porta aberta: acende a luz, desenha a porta, roda as tentativas de código e fecha em ok | w, x, y, tentar, n, linhas [{texto, erro}], rotulo, legenda, t {luz, porta, ok}, at, anim | animar o PNG; escrever código legível por cima do monitor (a tela é pequena) — o código vive na bolha |
| `produto` | card do app: ícone desenhado, nome antigo riscado, nome novo e a barra de endereço que continua igual | w, de, para, data, url, t {risca, novo, url}, x, y, at, anim | duas trocas de nome no mesmo card; texto longo no lugar do nome |
| `barras` | colunas verticais com valor no topo e escala declarada: comparar dois números sem mentir no tamanho | itens [{rotulo, valor, cor, at}], max, titulo, legenda, fator, tFator, w, h, x, y, at, anim | cortar o eixo para inflar a diferença; mais de 4 colunas |
| `fusao` | folha de papel e painel de app lado a lado; o divisor desbota, a folha ganha botão e o painel ganha texto | esquerda {rotulo, titulo}, direita {rotulo, titulo}, t {divisor, apaga, botao, margem}, w, h, x, y, at, anim | mais de dois painéis; animar o que está dentro da folha antes do divisor desbotar |
| `mascara` | cartão de resumo que se torna translúcido e revela o motor aceso por baixo | t {motor, sobe}, w, h, x, y, at, anim | trocar o cartão por outro; a graça é o mesmo objeto deixando de esconder |
| `feixe-luz` | feixe volumétrico colorido que varre a cena revelando texto apenas onde a luz toca, ou horizonte de luz crescente | texto, sub, modo (cone\|horizonte), cor1, cor2, tamanho, x, y, w, h, at, dur | não usar sobre fundo claro (brilha no tema noir-luz ou escuro) |
| `aurora-liquida` | orbes de luz orgânica que orbitam, convergem no centro e revelam título/subtítulo com bloom aditivo | texto, sub, cores, tamanho, x, y, w, h, at, dur | usar sobre fundo branco (depende de blend screen em fundo escuro) |
| `forma-viva` | coreografia contínua de morphing luminoso: pontos de luz → anel/losango conectado → pílula elástica com fios Bézier | etapa1, etapa2, etapa3, cor1, cor2, x, y, w, h, at, dur | não usar textos longos dentro da pílula (máx 3–4 palavras por etapa) |
| `papel-rasgado` | faixa ou bloco com textura de papel envelhecido e bordas rasgadas orgânicas entrando sobre a cena | texto, sub, destaque, corDestaque, tamanho, rot, x, y, w, h, at, anim | textos de vários parágrafos; pensado para frases curtas de virada editorial |
| `recorte-jornal` | folha de jornal editorial com manchete, destaque animado com marca-texto e nota recortada opcional | jornal, data, manchete, destaque, corMarca, nota, notaDestaque, x, y, w, at, marcaAt, notaAt | colunas de texto minúsculo para leitura real (as colunas laterais são textura editorial) |
| `polaroid` | foto ou retrato em moldura física de papel com fita adesiva, legenda e sombra profunda | src, legenda, fita, rot, x, y, w, h, at, anim | não esticar fotos fora de proporção (usa object-fit: cover) |
| `camada-profunda` | composição em 3 planos com paralaxe: fundo desfocado, texto atrás, sujeito recortado no meio e faixa na frente | fundo, sujeito, textoAtras, textoFrente, tagEsq, tagDir, brilho, at, dur | não usar sujeito sem fundo transparente quando textoAtras estiver preenchido |
| `mapa-rota` | mapa cartográfico estilizado com rota curva animada entre dois pontos, pinos pulsantes e coordenadas | origem, destino, coordOrigem, coordDestino, distancia, cor, fundo, x, y, w, h, at, dur | não renderiza tiles externos de internet (100% offline e determinístico) |
