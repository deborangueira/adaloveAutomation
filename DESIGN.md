---
name: Adalove
description: O dashboard do módulo como um boletim editorial, uma edição de jornal acadêmico impressa para uma única leitora.
colors:
  paper: "#f3eee4"
  paper-2: "#ebe4d6"
  field: "#faf7f0"
  ink: "#17140f"
  muted: "#5f574a"
  fio: "#17140f"
  rule-mid: "#b3a690"
  rule: "#dbd2c1"
  accent: "#8c5700"
  accent-bright: "#d9940f"
  accent-wash: "rgba(232, 164, 26, 0.26)"
  accent-tint: "rgba(232, 164, 26, 0.13)"
  red: "#b3241b"
  red-tint: "rgba(179, 36, 27, 0.08)"
  paper-night: "#14120e"
  paper-2-night: "#1e1b16"
  field-night: "#1b1813"
  ink-night: "#ece4d4"
  muted-night: "#a69d8c"
  fio-night: "#c9bfac"
  rule-mid-night: "#5d5547"
  rule-night: "#2f2a22"
  accent-night: "#e9b04a"
  accent-wash-night: "rgba(233, 176, 74, 0.26)"
  accent-tint-night: "rgba(233, 176, 74, 0.1)"
  red-night: "#f2836f"
  red-tint-night: "rgba(242, 131, 111, 0.1)"
  subject-matematica: "#2a78d6"
  subject-ux: "#eb6834"
  subject-programacao: "#1baf7a"
  subject-negocios: "#eda100"
  subject-lideranca: "#e87ba4"
  subject-orientacao: "#008300"
typography:
  story-title:
    fontFamily: "Bodoni Moda, 'Iowan Old Style', Georgia, 'Times New Roman', serif"
    fontSize: "3.5rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Bodoni Moda, 'Iowan Old Style', Georgia, 'Times New Roman', serif"
    fontSize: "2.875rem"
    fontWeight: 400
    lineHeight: 1.04
    letterSpacing: "-0.025em"
  figure:
    fontFamily: "Bodoni Moda, 'Iowan Old Style', Georgia, 'Times New Roman', serif"
    fontSize: "2.5rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Bodoni Moda, 'Iowan Old Style', Georgia, 'Times New Roman', serif"
    fontSize: "1.625rem"
    fontWeight: 400
    lineHeight: 1.12
    letterSpacing: "-0.02em"
  section:
    fontFamily: "Bodoni Moda, 'Iowan Old Style', Georgia, 'Times New Roman', serif"
    fontSize: "1.25rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.012em"
  dek:
    fontFamily: "'Schibsted Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.45
  body:
    fontFamily: "'Schibsted Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  meta:
    fontFamily: "'Schibsted Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Schibsted Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.4
  tag:
    fontFamily: "'Schibsted Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.03em"
  data:
    fontFamily: "'Schibsted Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'tnum', 'lnum'"
rounded:
  swatch: "1px"
  sm: "2px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "0.85rem"
  lg: "1rem"
  xl: "1.75rem"
  2xl: "2.25rem"
  3xl: "3.5rem"
components:
  tab:
    textColor: "{colors.muted}"
    typography: "{typography.body}"
    padding: "0 0.65rem"
    height: "60px"
  tab-active:
    textColor: "{colors.ink}"
  tab-indicator:
    backgroundColor: "{colors.accent-bright}"
    height: "3px"
  choice:
    textColor: "{colors.muted}"
    padding: "0.35rem 0 0.5rem"
  choice-active:
    textColor: "{colors.ink}"
  button-secondary:
    textColor: "{colors.ink}"
    typography: "{typography.meta}"
    rounded: "{rounded.sm}"
    padding: "0.22rem 0.65rem"
  button-secondary-hover:
    backgroundColor: "{colors.paper-2}"
  input:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "0.38rem 0.6rem"
    width: "5.5rem"
  input-invalid:
    backgroundColor: "{colors.red-tint}"
    textColor: "{colors.red}"
  input-edited:
    backgroundColor: "{colors.accent-wash}"
    textColor: "{colors.ink}"
  select:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    typography: "{typography.meta}"
    rounded: "{rounded.sm}"
    padding: "0.3rem 0.55rem"
  nav-item:
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
    padding: "0.42rem 0.55rem"
  nav-item-active:
    backgroundColor: "{colors.accent-wash}"
    textColor: "{colors.ink}"
  tag:
    textColor: "{colors.ink}"
    typography: "{typography.tag}"
  tag-swatch:
    rounded: "{rounded.swatch}"
    size: "0.55rem"
  today-mark:
    backgroundColor: "{colors.accent-wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
---

# Design System: Adalove

## Overview

**Creative North Star: "O Boletim do Módulo"**

O dashboard é uma edição de jornal acadêmico impressa para uma única leitora. Cada aba abre como uma matéria, com um título grande em Bodoni Moda, uma linha fina e um fio de tinta fechando a abertura. Os números da estudante (quanto precisa na prova, quantos check-ins ainda pode faltar, a % de faltas) são as manchetes. Não é um painel de cards: as matérias são compostas direto sobre o papel, em colunas separadas por fios.

A superfície é Operate, usada todo dia. O acabamento vem da direção tipográfica e de poucas assinaturas bem feitas, não de enfeite. A cor tem quatro papéis e só quatro: tinta (texto, dado, fios), âmbar de marca-texto (agora, seleção, foco, o que a estudante editou), vermelho (falta, risco, erro) e as cores fixas das disciplinas, que só aparecem num quadradinho ao lado da sigla e nas barras de composição do Resumo do módulo.

No escuro, a edição noturna: papel quase preto, tinta creme, o âmbar de uma lâmpada de sódio e um vermelho mais claro. O movimento tem três momentos, todos abaixo de 300ms, só com transform e opacity, e nenhum depois de uma ação de teclado.

**Key Characteristics:**
- Papel creme de jornal, tinta quase preta e um único acento quente (âmbar).
- Bodoni Moda, uma Didone de contraste alto com eixo óptico, nos títulos e nos números grandes; Schibsted Grotesk no texto e nos dados.
- Fios de tinta abrem matérias e dividem colunas; fio duplo sob o cabeçalho e no topo das duas tabelas densas. Sem card, sem sombra.
- Cada aba é uma matéria: título grande, linha fina, fio.
- Vermelho raro, sempre com letra ou texto ao lado.
- Claro e escuro pelo `prefers-color-scheme`, com os mesmos papéis.

## Colors

Papel e tinta fazem quase tudo; o âmbar marca o que é da estudante agora.

### Primary
- **Âmbar de Marca-Texto** (accent, accent-bright, accent-wash; à noite accent-night): o único acento. `accent-wash` é a faixa de marca-texto sobre o "Hoje", o dia de hoje na folha de chamada, a semana atual no Resumo, o encontro de hoje, o item escolhido na navegação lateral, a nota editada e a seleção de texto. `accent-bright` é o traço: o fio que desliza sob a aba ativa, o sublinhado da escolha ativa, o tique da semana atual. `accent` é a versão legível (5,2:1 sobre o papel): anel de foco, o selo "Simulada", o indicador de ordenação.

### Secondary
- **Vermelho de Revisão** (red; à noite red-night): só falta, risco e erro. O F da folha de chamada, o limite de 20% na régua de faltas, a % e a barra perto ou acima do limite, o número da manchete quando a meta é inalcançável ou não sobra check-in, e o campo inválido com a sua mensagem.
- **Lavado Vermelho** (red-tint): fundo do campo inválido. Nada mais.

### Tertiary
- **Cores das Disciplinas** (subject-*): matizes categóricos fixos de `adalove/config/subjects.py`, nunca reatribuídos. Só no quadradinho da tag, no ponto da navegação da Prova e nas barras de composição do Resumo do módulo.

### Neutral
- **Papel Jornal** (paper): o fundo de tudo, inclusive o cabeçalho fixo e o cabeçalho das tabelas.
- **Papel Prensado** (paper-2): hover de linha e de item.
- **Papel de Escrever** (field): o fundo dos campos e seletores, um tom mais claro que o papel.
- **Tinta** (ink): todo o texto principal, os números, o P da chamada, as barras de progresso e a régua de faltas.
- **Tinta Esmaecida** (muted): linhas finas, rótulos, metadados, passado e futuro. Pelo menos 5,3:1 sobre paper e paper-2.
- **Fio** (fio): o fio de tinta que fecha a abertura da matéria, abre blocos e sprints, faz o fio duplo do cabeçalho e das tabelas e fecha o rodapé.
- **Fio Médio** (rule-mid): bordas de campo e botão, linha de base das barras, marcas da régua, marcadores de lista.
- **Fio Fino** (rule): divisões entre linhas, itens e colunas.

### Named Rules
**A Regra do Marca-Texto.** O âmbar só marca o que é agora ou o que é da estudante: hoje, a semana atual, a escolha ativa, o foco, a nota editada. Nunca título, nunca categoria, nunca decoração.

**A Regra do Vermelho Raro.** O vermelho só aparece quando há uma falta, um risco real ou um erro de entrada, e sempre com letra ou texto (F, "20%", a mensagem). Na folha de chamada só o F é vermelho; o P fica em tinta.

**A Regra do Quadradinho.** Disciplina ganha cor só num quadrado de 0,55rem com canto de 1px ao lado da sigla. Nunca faixa lateral, nunca pílula, nunca texto colorido.

## Typography

**Display Font:** Bodoni Moda (com Iowan Old Style, Georgia, Times New Roman)
**Body Font:** Schibsted Grotesk (com -apple-system, Segoe UI, Roboto, Helvetica, Arial)

**Character:** Bodoni Moda é uma Didone de contraste alto com eixo óptico (6 a 96), desenhada para o tamanho de título: os traços finos quase somem e o título ganha a tensão de uma cabeça de jornal. O eixo óptico segue o tamanho do texto (`font-optical-sizing: auto`), então os títulos pequenos ganham traço mais firme. Schibsted Grotesk foi desenhada para uma casa de jornais: firme, compacta e com algarismos tabulares, carrega o texto, os rótulos e as tabelas. As duas são fontes variáveis embutidas em base64, com subconjuntos latin e latin-ext (SIL OFL 1.1, ver `fonts/OFL.txt`). Não há mono: a sans com `tnum` alinha as colunas de dados.

### Hierarchy
- **Story-title** (Bodoni Moda 400, 3.5rem; 2.5rem até 760px; entrelinha 1; -0.03em; até 22ch): o título da matéria. Em Projeto e Ponderadas é a contagem ("21 artefatos em 5 sprints", "12 ponderadas em 8 semanas"); em Prova, "Prova"; em Turma, o código da turma. No Calendário é o encontro de hoje ou o próximo (3rem; 2rem até 760px; até 28ch).
- **Headline** (Bodoni Moda 400): a frase-manchete de Notas (2.875rem; 2.125rem até 760px) e de Faltas (3.125rem; 2.25rem até 760px; com pesos mistos, 2.375rem e 1.75rem). Os números da frase vão em 650; em Notas, só a nota necessária, e a data da prova fica no peso da frase.
- **Figure** (Bodoni Moda 400, 2.5rem a 3.25rem): os valores de Total acumulado e Média até o momento, e a % de faltas.
- **Title** (Bodoni Moda 400, 1.625rem): nome de sprint, título de artefato e de ponderada, os pontos da ponderada (500, 1.75rem), a média projetada no simulador (500).
- **Section** (Bodoni Moda 500, 1.25rem): título de bloco (Resumo do módulo, Progresso por categoria, Simulação da nota final, Atividades avaliativas, Presença por dia, Disciplinas e professores) e a marca "Adalove" no cabeçalho (600, 1.625rem).
- **Dek** (Schibsted 400, 1.0625rem, muted): a linha fina sob o título e a linha que acompanha a manchete ("em 2 dias").
- **Body** (Schibsted 400, 0.9375rem, 1.5): texto corrente, abas, itens de navegação, encontros. Texto rico da Adalove com medida de 70ch.
- **Meta / Label** (Schibsted 400–600, 0.8125rem): metadados, rótulos de campo, cabeçalhos de coluna (0.75rem), rodapé.
- **Tag** (Schibsted 700, 0.75rem, 0.03em): siglas de disciplina.
- **Data** (Schibsted com `tnum` e `lnum`): datas, pesos, contagens, semanas e o código da turma em colunas. Valores únicos com vírgula decimal (campos de nota, o "/ 5,80 avaliados") ficam com algarismos proporcionais, porque o `tnum` dá à vírgula a largura de um algarismo.
- **Letras da chamada** (Bodoni Moda 400–800, 0.9375rem): P em tinta 400, F em vermelho 800, traço em muted.

### Named Rules
**A Regra da Manchete Numérica.** Toda matéria de decisão abre com uma frase em Bodoni Moda em que o número é o protagonista: mais pesado que as palavras em volta, em tinta, vermelho só quando é risco.

**A Regra das Duas Vozes.** Bodoni Moda fala (títulos, manchetes, números grandes, nomes); Schibsted informa (texto, rótulos, tabelas, controles). Controles e rótulos nunca vão em Bodoni Moda.

**A Regra da Caixa de Frase.** Títulos e rótulos em caixa de frase. Nada de rótulo em caixa alta espaçada nem de sobretítulo (kicker) acima do título; siglas de disciplina são abreviações, não rótulos.

## Layout

Largura máxima de 1280px, respiro lateral de 1.5rem (1rem no celular), cabeçalho fixo de 60px fechado por um fio duplo de 4px.

Toda aba começa com a abertura da matéria: 2.25rem acima, título, linha fina e um fio de tinta, com 1.75rem até o corpo. Em Notas e Faltas a manchete faz esse papel no topo da coluna principal.

Esqueletos:
- **Índice + fio + matéria** (Projeto, Prova, Ponderadas): coluna de 200px fixa ao rolar, um fio vertical de 1px e a matéria, com 2.25rem de cada lado do fio. No Calendário a coluna é de 340px e leva o "Hoje" e o Resumo do módulo.
- **Matéria + box lateral** (Notas): manchete, os dois números, o progresso e o simulador à esquerda; um fio vertical; a tabela de atividades num box de 400–500px, fixo ao rolar, com 2.25rem de cada lado do fio.
- **Coluna de manchete + folha** (Faltas): uma coluna de 340–460px com a altura da folha de chamada: a frase no topo, na altura do fio duplo da folha, e a % com a régua e a nota do dia completo embaixo, na altura do fio de fechamento. Um fio vertical separa a coluna da folha. A folha rola por dentro quando passa de uma tela.
- **Expediente** (Turma): o código da turma como título e a descrição do módulo como linha fina; a ficha da turma numa coluna, um fio vertical e as disciplinas em grade de colunas de no mínimo 230px.

Ritmo: 0.85rem dentro do bloco, 1.75rem entre blocos, 2.25rem entre sprints e matérias.

Responsivo: até 1100px as duas colunas viram uma e os boxes deixam de ser fixos; até 900px o índice vira uma fileira e o fio vertical some; até 760px o cabeçalho quebra em duas linhas (marca, régua compacta "9/10" e seletor; depois as seções rolando na horizontal com esmaecimento na borda) e os títulos encolhem; até 600px a coluna Tipo da tabela de atividades vira uma segunda linha do título.

### Named Rules
**A Regra da Matéria.** Toda aba abre como uma matéria: título grande, linha fina factual e curta (ou nenhuma), fio. A linha fina só usa dados que a aba já tem (sprint atual e datas, contagens, a descrição do módulo, o escopo da prova).

**A Regra do Fio, Não da Sombra.** Separação por fio de tinta e espaço. Nenhuma sombra de elevação, nenhum card com borda em volta.

## Elevation & Depth

O sistema é plano, como papel impresso. A profundidade vem dos fios (simples, duplo), do papel prensado no hover e do marca-texto. Não há `box-shadow` no código.

## Shapes

Formas de impressão: retas. Canto de 2px em campos, botões, itens de navegação, o dia de hoje e o anel de foco; 1px no quadradinho da disciplina. As barras são retângulos sem raio.

## Components

### Cabeçalho (cabeça do jornal)
- **Marca:** "Adalove" em Bodoni Moda 600.
- **Seções (abas):** palavras em muted, 0.9375rem/500; a ativa em tinta, sem mudar de peso (nada pula de largura). Sob a ativa, o fio âmbar de 3px que desliza entre as seções.
- **Régua de semanas:** "Semana N de 10" ao lado de dez traços de 7×2px: passados em tinta, futuros em rule-mid, a semana atual em âmbar e mais alta (6px).
- **Seletor de turma:** campo em `field` com borda rule-mid e chevron em tinta, tão largo quanto o código escolhido (o código aparece inteiro, também no celular).
- **Fio duplo** de 4px sob tudo.

### Abertura da matéria
Título em story-title, linha fina em dek (escondida quando não há dado), fio de 1px em tinta.

### Escolhas
Palavras sobre um fio fino; a ativa em tinta com um sublinhado âmbar de 2px que cobre o fio (filtro da Prova, opções do simulador). As letras de participação (A–E) em 600.

### Botões
- **Secundário** (copiar, restaurar, descartar; em Projeto e Ponderadas o Copiar segue o título, dentro da coluna de texto): palavra numa caixa de 1px rule-mid, sem fundo, canto de 2px. Hover: borda em tinta e papel prensado. Copiado: texto e borda em âmbar.
- **Link de ação** (exportar, ver tudo): texto sublinhado. Exportar: sublinhado rule-mid que vira âmbar no hover, com ícone SVG de 14px. Ver tudo: sublinhado âmbar de 2px.
- **Desfazer nota:** quadrado de 1.5rem com borda e ícone; hover em âmbar.
- **Pressão:** todo elemento pressionável encolhe para `scale(0.97)` em 140ms.

### Campos e seletores
- **Seletores:** sem o widget do sistema (`appearance: none`), com um chevron SVG em tinta (`--chevron`, um por edição).
- **Estilo:** fundo `field`, borda de 1px rule-mid, canto de 2px. Hover (só com ponteiro fino): borda em tinta.
- **Foco:** borda âmbar e anel de 2px âmbar, só no foco por teclado.
- **Editado:** a nota que a estudante mudou ganha borda âmbar e fundo de marca-texto, e o selo "Simulada · original: …" em âmbar.
- **Erro:** borda, lavado e texto vermelhos, com a mensagem de 0.75rem/600 abaixo.

### Tag de disciplina
Sigla em tinta 700, 0.75rem, com o quadradinho na cor da disciplina; o nome completo no `title` do `<abbr>`.

### Índice lateral
Rótulo em muted 600 sobre fio de tinta; itens em muted 0.9375rem com o ponto da disciplina quando houver. Hover: papel prensado. Ativo: tinta sob o marca-texto. No celular vira uma fileira.

### Hoje
A manchete do Calendário é o próprio encontro (de hoje ou o próximo), com a linha de meta embaixo: sigla com quadradinho, sprint e data ("NEG Sprint 5 · qua · 09 dez"). Sem o encontro, o título volta a "Calendário". Nenhum sobretítulo acima do título.

Na coluna lateral, o cartão "Hoje" (o rótulo sob o marca-texto; "Próximo encontro" fica sem), a data à direita e um fio de tinta; embaixo, os autoestudos do encontro como links e os livros num detalhe com "+"/"−".

### Os números de Notas
Total acumulado e Média até o momento lado a lado, cada um com o rótulo em cima e o número em figure, separados por um fio vertical fino; no celular sempre lado a lado, com o sufixo quebrando sob o número.

### Barras de progresso
Uma barra de tinta de 9px sobre uma linha de base de 1px em rule-mid. Rótulo à esquerda, valor tabular em muted à direita.

### Folha de chamada (assinatura)
Box com fio duplo em cima e fio simples embaixo. Semanas × dias úteis em células regradas; cada dia mostra a data e uma letra em Bodoni Moda por check-in. Hoje sob o marca-texto. Dias futuros em muted.

### Régua de faltas
Abaixo da régua, em muted 0.8125rem, o que é um dia completo ("Dia completo = faltar todas as chamadas de um encontro (6h)."), quando a manchete conta dias. A parte dos dias na manchete não tem sublinhado nem tooltip.

A % em Bodoni Moda 3.25rem com "de faltas, com limite de 20%" ao lado; abaixo, uma escala de 0 a 25% com uma marca por ponto (maiores a cada 5%), a barra de valor em tinta e o limite de 20% como traço vermelho de 2px com o rótulo em vermelho. Perto ou acima do limite, a barra e a % ficam vermelhas.

### Estado vazio
Texto em muted centralizado com ícone SVG em rule-mid; a versão compacta é uma linha à esquerda; o erro de renderização em vermelho.

### Movimento
- **Fio da aba ativa:** um só elemento, movido por `translateX` + `scaleX`, 240ms, `cubic-bezier(0.77, 0, 0.175, 1)`. Posicionado sem movimento na carga, no resize e depois de uma ação de teclado.
- **Entrada da matéria:** ao trocar de aba com o ponteiro, a matéria entra com opacidade e 6–8px de `translateY`, 200ms, `cubic-bezier(0.23, 1, 0.32, 1)`. Na primeira exibição, em dois tempos: a abertura lidera e o corpo vem 50ms depois, andando menos. Nas seguintes, a vista inteira entra de uma vez. A primeira aba, na carga, não anima.
- **Barras:** na primeira exibição de Notas e Faltas, as barras de progresso e a barra da régua crescem por `scaleX` a partir da esquerda, 220ms, com atrasos de 30, 55, 75 e 90ms (o grupo termina perto de 300ms).
- **Estados:** cor, borda e fundo em 180ms `ease`; pressão em 140ms.
- **Teclado:** depois de qualquer tecla, nada anima (a raiz ganha `.is-keyboard` e as transições vão a 0s) até o próximo clique ou toque.
- **Movimento reduzido:** sem deslocamento e sem barras crescendo; a matéria só aparece por opacidade (160ms).

## Do's and Don'ts

### Do:
- **Do** abrir toda aba como uma matéria: título em Bodoni Moda que dá a notícia (o encontro, a contagem), linha fina curta e factual, fio de tinta.
- **Do** fazer do número a manchete: Bodoni Moda, mais pesado que a frase, em tinta.
- **Do** separar matérias, blocos e colunas com fios de tinta e espaço.
- **Do** reservar o âmbar para agora, seleção, foco e o que a estudante editou.
- **Do** reservar o vermelho para falta, risco e erro, sempre com letra ou texto ao lado.
- **Do** usar Schibsted Grotesk com `tnum` nas colunas de dados, e algarismos proporcionais em valores únicos com vírgula.
- **Do** manter o movimento em transform e opacity, abaixo de 300ms, com hover só em `(hover: hover) and (pointer: fine)` e nada depois de uma ação de teclado.
- **Do** manter cada papel de cor nos dois temas, trocando só os valores para os `-night`.

### Don't:
- **Don't** usar card com fundo, borda em volta ou sombra para separar conteúdo.
- **Don't** pôr sobretítulo (kicker) acima de um título, nem a sigla de disciplina; nem rótulo em caixa alta espaçada.
- **Don't** colorir títulos, categorias de nota ou texto corrido com o âmbar ou com cor de disciplina.
- **Don't** usar faixa lateral colorida, pílula preenchida ou texto colorido para marcar disciplina.
- **Don't** voltar com fonte mono para dar "cara de dado"; a sans tabular já alinha.
- **Don't** animar largura, altura ou posição de layout, nem animar a digitação de notas.
- **Don't** usar gradiente como enfeite; `linear-gradient` só desenha a linha de base das barras e as máscaras de esmaecimento (abas no celular, texto recolhido).
- **Don't** pintar o P da chamada; só o F tem cor.
