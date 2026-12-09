---
name: Adalove
description: O dashboard do módulo como o caderno técnico da estudante, escrito à caneta sobre folha quadriculada.
colors:
  page: "#f6f8fb"
  paper: "#ffffff"
  paper-2: "#f1f4f8"
  grid: "rgba(44, 82, 160, 0.075)"
  ink: "#14213a"
  muted: "#535e72"
  rule: "#d6dce6"
  rule-strong: "#aeb8c8"
  pen: "#1b47c2"
  pen-tint: "rgba(27, 71, 194, 0.08)"
  pen-wash: "rgba(27, 71, 194, 0.16)"
  red: "#c42a1f"
  red-tint: "rgba(196, 42, 31, 0.07)"
  page-night: "#15181d"
  paper-night: "#1b1f26"
  paper-2-night: "#222731"
  grid-night: "rgba(170, 190, 225, 0.05)"
  ink-night: "#e2e6ee"
  muted-night: "#a2abba"
  rule-night: "#303744"
  rule-strong-night: "#4a5363"
  pen-night: "#8fa8ea"
  pen-tint-night: "rgba(143, 168, 234, 0.1)"
  pen-wash-night: "rgba(143, 168, 234, 0.22)"
  red-night: "#e88a80"
  red-tint-night: "rgba(232, 138, 128, 0.09)"
  subject-matematica: "#2a78d6"
  subject-ux: "#eb6834"
  subject-programacao: "#1baf7a"
  subject-negocios: "#eda100"
  subject-lideranca: "#e87ba4"
  subject-orientacao: "#008300"
typography:
  headline:
    fontFamily: "Overpass, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.22
    letterSpacing: "-0.018em"
  title-lg:
    fontFamily: "Overpass, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 750
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Overpass, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.005em"
  body:
    fontFamily: "Overpass, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "Overpass, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4
  meta:
    fontFamily: "Overpass, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
  tag:
    fontFamily: "Overpass, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.02em"
  data:
    fontFamily: "'Overpass Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'tnum'"
  data-lg:
    fontFamily: "'Overpass Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.25
    fontFeature: "'tnum'"
rounded:
  swatch: "1px"
  mark: "2px"
  sm: "3px"
  ring: "50%"
spacing:
  hair: "2px"
  xs: "0.25rem"
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1rem"
  xl: "1.25rem"
  2xl: "1.75rem"
  3xl: "2.5rem"
  grid: "22px"
components:
  tab:
    textColor: "{colors.muted}"
    typography: "{typography.body}"
    padding: "0 0.7rem"
    height: "56px"
  tab-active:
    textColor: "{colors.ink}"
  choice:
    textColor: "{colors.muted}"
    padding: "0.35rem 0 0.5rem"
  choice-active:
    textColor: "{colors.ink}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.meta}"
    rounded: "{rounded.sm}"
    padding: "0.2rem 0.6rem"
  button-secondary-hover:
    backgroundColor: "{colors.paper-2}"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.data}"
    rounded: "{rounded.sm}"
    padding: "0.35rem 0.55rem"
    width: "5.5rem"
  input-invalid:
    backgroundColor: "{colors.red-tint}"
    textColor: "{colors.red}"
  input-edited:
    backgroundColor: "{colors.pen-tint}"
    textColor: "{colors.pen}"
  select:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.data}"
    rounded: "{rounded.sm}"
    padding: "0.3rem 0.55rem"
  nav-item:
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
    padding: "0.45rem 0.55rem"
  nav-item-active:
    backgroundColor: "{colors.pen-tint}"
    textColor: "{colors.pen}"
  tag:
    textColor: "{colors.ink}"
    typography: "{typography.tag}"
  tag-swatch:
    rounded: "{rounded.swatch}"
    size: "0.55rem"
  table-band:
    backgroundColor: "{colors.paper}"
    padding: "0.9rem 1rem 0.8rem"
  today-mark:
    backgroundColor: "{colors.pen-tint}"
    textColor: "{colors.pen}"
    rounded: "{rounded.sm}"
---

# Design System: Adalove

## Overview

**Creative North Star: "O Caderno de Módulo"**

O dashboard é o caderno técnico da estudante: uma folha branca-fria com quadriculado finíssimo, escrita em tinta azul-preta, com a caneta azul esferográfica para marcar o agora e a caneta vermelha só para falta e risco. Não é um painel de cards: os blocos são escritos direto sobre a folha e separados por régua fina e espaço. A densidade é de caderno de engenharia, com muita informação por tela, alinhada em colunas, e números sempre em mono tabular.

A hierarquia vem do peso e do tamanho, nunca da cor. A cor tem três papéis e só três: tinta (texto e dado), caneta azul (agora, seleção, foco, o que a estudante editou) e caneta vermelha (falta, risco, erro). As disciplinas entram como siglas escritas (PROG, UX, NEG, LID, MAT) com um quadradinho da sua cor ao lado; é o único lugar onde aparece cor categórica, além das barras de composição do Resumo do módulo.

No escuro é a mesma folha à noite: fundo grafite, tinta clara, azul e vermelho dessaturados, o quadriculado ainda mais tênue. O movimento se limita a transições de estado de 160ms; nada entra em cena coreografado.

**Key Characteristics:**
- Folha quadriculada (grade de 22px) só no fundo da página; os blocos não têm caixa.
- Separação por régua fina (1px) e espaço, sem sombra e sem card.
- Duas canetas: azul para o agora e a seleção, vermelha para falta e risco.
- Overpass para tudo; Overpass Mono só para dado e medida.
- Títulos em caixa normal com peso; siglas de disciplina com quadradinho de cor.
- Claro e escuro pelo `prefers-color-scheme`, com os mesmos papéis.

## Colors

Uma folha fria e quase sem cor, onde só duas canetas carregam significado.

### Primary
- **Caneta Azul Esferográfica** (pen; à noite pen-night): o único acento. Marca o "Hoje", a semana atual (círculo na régua e no Resumo), a aba e a escolha ativas (sublinhado), o item selecionado na navegação lateral, o anel de foco, a nota editada pela estudante e o hover de links. Nunca decoração.
- **Lavado de Caneta** (pen-tint, pen-wash): fundo translúcido do que está marcado pela caneta (dia de hoje, semana atual, item ativo, nota editada) e da seleção de texto.

### Secondary
- **Caneta Vermelha** (red; à noite red-night): só falta, risco e erro. O F da folha de chamada, o limite de 20% na régua de faltas, o número da manchete quando a meta é inalcançável, a mensagem e a borda de campo inválido.
- **Lavado Vermelho** (red-tint): fundo do campo inválido. Nada mais.

### Tertiary
- **Cores das Disciplinas** (subject-matematica, subject-ux, subject-programacao, subject-negocios, subject-lideranca, subject-orientacao): matizes categóricos fixos, definidos em `adalove/config/subjects.py` e nunca reatribuídos. Aparecem só como o quadradinho de 0,55rem ao lado da sigla, o ponto do item na navegação lateral e os segmentos das barras de composição semanal.

### Neutral
- **Folha Fria** (page): o fundo da página, sob a grade.
- **Quadriculado** (grid): as linhas da grade de 22px, quase invisíveis.
- **Papel** (paper): o cabeçalho, os campos, as faixas das duas tabelas densas.
- **Papel Sombreado** (paper-2): hover de linha e trilho das barras de progresso.
- **Tinta Azul-Preta** (ink): todo o texto principal, a letra P da chamada, o preenchimento das barras e da régua.
- **Tinta Esmaecida** (muted): metadados, rótulos, passado e futuro. Mantém pelo menos 4,5:1 sobre page e paper.
- **Régua Fina** (rule): divisões entre linhas e itens.
- **Régua Forte** (rule-strong): a régua que abre cada bloco, bordas de campo e botão, tiques inativos.

### Named Rules
**A Regra das Duas Canetas.** Só existem duas cores de sinal: azul para agora/seleção/foco e vermelho para falta/risco/erro. Categorias de nota (Ponderadas, Artefatos, Outras, Prova) são escritas em tinta, nunca coloridas.

**A Regra do Quadradinho.** Disciplina ganha cor só num quadrado de 0,55rem com canto de 1px ao lado da sigla. Nunca faixa lateral, nunca pílula, nunca texto colorido.

**A Regra do Vermelho Raro.** O vermelho só aparece quando há uma falta, um risco real ou um erro de entrada. Na folha de chamada, só o F é vermelho; o P fica em tinta.

## Typography

**Display Font:** Overpass (com -apple-system, Segoe UI, Roboto, Helvetica, Arial)
**Body Font:** Overpass
**Label/Mono Font:** Overpass Mono (com ui-monospace, SFMono-Regular, Menlo, Consolas)

**Character:** Overpass é a letra de placa técnica, firme e um pouco estreita, que dá o tom de caderno de engenharia; Overpass Mono escreve os números como numa tabela à mão, com dígitos tabulares. As duas são fontes variáveis embutidas em base64 (SIL OFL 1.1), então a página mantém o tipo offline. O ponto médio (U+00B7) vem da sans do sistema, porque o da Overpass gruda na palavra seguinte.

### Hierarchy
- **Headline** (700, 1.875rem; 1.5rem até 760px; entrelinha 1.22; -0.018em; `text-wrap: balance`, até 34ch): a frase única da aba, em Notas ("Você precisa de 4,90 na prova") e Faltas ("Ainda dá para faltar 12 check-ins"). Os números dentro dela vão em mono 650. Um subtítulo em 0.9375rem/500 muted pode seguir.
- **Title-lg** (750, 1.125rem, -0.01em): cabeçalho de sprint, o "Hoje", a marca. O código da turma usa o mesmo tamanho em mono 700.
- **Title** (700, 1rem, 1.3): título de bloco (panel-title), título de item em Projeto/Ponderadas, rótulo da navegação lateral (0.9375rem).
- **Body** (400, 0.9375rem, 1.5): texto corrente e abas. Texto rico vindo da Adalove em 0.9rem com medida de 70ch.
- **Body-sm** (400, 0.875rem): listas de links, linhas de progresso, escolhas.
- **Meta** (400–600, 0.8125rem): metadados, rótulos de campo (600 muted), cabeçalhos de coluna, rodapé.
- **Tag** (700, 0.75rem, 0.02em): siglas de disciplina.
- **Data** (Overpass Mono, tabular): datas, notas, pesos, horas, contagens, semanas, check-ins (P/F), entradas numéricas. Herda o tamanho do contexto.
- **Data-lg** (Overpass Mono 600, 1.375rem): valores das métricas de Notas e a leitura da régua de faltas (700).

### Named Rules
**A Regra da Mono para Medida.** Overpass Mono só escreve dado e medida: datas, notas, pesos, horas, check-ins, contagens. Texto nunca vai em mono, e número nunca vai na sans.

**A Regra da Caixa Normal.** Títulos e rótulos em caixa de frase com peso. A hierarquia vem de peso (500 a 750) e tamanho, não de caixa alta espaçada. Siglas de disciplina são abreviações, não rótulos. A única exceção é o cabeçalho de dias da semana das grades de calendário (SEG, TER…), que segue a convenção de calendário.

**A Regra da Vírgula Apertada.** A vírgula decimal dentro de um número mono é apertada (margem -0.2em) para que "4,90" leia como um número só.

## Layout

A página tem largura máxima de 1280px com respiro lateral de 1.25rem (1rem no celular) e cabeçalho fixo de 56px. O fundo inteiro é a grade de 22px; os blocos se escrevem sobre ela sem caixa.

Três esqueletos se repetem:
- **Navegação + conteúdo** (Projeto, Prova, Ponderadas): coluna de 200px fixa no topo ao rolar + conteúdo, com 2rem de vão. No Calendário a coluna é de 340px e leva o "Hoje" e o Resumo do módulo.
- **Principal + lateral** (Notas): conteúdo à esquerda e a tabela de atividades numa lateral de 400–500px, fixa ao rolar, com 1.75rem de vão.
- **Nota de margem + folha** (Faltas): a frase e a régua numa coluna estreita de 300–380px, fixa ao rolar, e a folha de chamada ocupando o resto, com 2.5rem de vão.

Turma usa colunas automáticas de no mínimo 320px.

O ritmo vertical usa 1rem dentro do bloco, 1.25rem entre blocos e 1.75rem entre grupos maiores (sprints, seções de Faltas). Listas são linhas regradas com 0.3–0.6rem de respiro vertical.

Responsivo: até 1100px as duas colunas viram uma e as laterais deixam de ser fixas; até 900px a navegação lateral vira uma fileira de itens; até 760px o cabeçalho quebra em duas linhas, as abas rolam na horizontal com esmaecimento na borda e a régua de semanas fica compacta ("9/10"); até 600px a coluna Tipo da tabela some e o tipo vai para a segunda linha do título; até 480px a folha de chamada aperta suas células.

### Named Rules
**A Regra da Folha Única.** A grade só existe no fundo da página. Nenhum bloco desenha a própria grade nem a própria caixa; só as duas tabelas densas ganham uma faixa de papel.

## Elevation & Depth

O sistema é plano. Não há sombra de elevação em nenhum lugar: a profundidade vem da régua fina, do contraste entre a folha (page) e o papel (paper) e do lavado da caneta. O único `box-shadow` do código é um contorno interno de 1px no trilho da barra de progresso, que funciona como régua, não como relevo. O cabeçalho fixo se separa do conteúdo por uma régua forte embaixo, sem sombra.

### Named Rules
**A Regra da Régua, Não da Sombra.** Um bloco começa com uma régua de 1px (rule-strong) e espaço. Se algo precisa se destacar, ele ganha peso, a caneta azul ou uma faixa de papel, nunca sombra.

## Shapes

Formas de papelaria: retas e quase sem raio. O canto padrão é de 3px, em campos, botões, item de navegação, o dia de hoje e o anel de foco. O quadradinho da disciplina tem canto de 1px; o selo de faltas permitidas por dia e o sublinhado das abas, 2px. O único círculo é a semana atual no Resumo do módulo, contornada à caneta (1.5px). As duas tabelas densas são faixas regradas em cima e embaixo, sem laterais e sem raio. Bordas são sempre 1px, exceto as marcas de caneta (1.5px a 2px) e o anel de foco (2px).

## Components

### Abas e escolhas
Palavras sublinhadas à caneta, o mesmo vocabulário no cabeçalho e dentro das abas.
- **Abas:** texto em muted, 0.9375rem/500, sem fundo nem borda. Hover em ink. A ativa fica em ink 700 com um sublinhado azul de 2px, que cresce da esquerda (scaleX, 160ms).
- **Escolha** (filtro da Prova, opções do simulador): a mesma lógica sobre uma régua fina, em 0.875rem; o sublinhado azul cobre a régua. As opções de participação (A–E) vão em mono.

### Botões
- **Secundário** (copiar, redefinir, descartar): palavra numa caixa de 1px rule-strong, fundo paper, canto de 3px, 0.8125rem, padding 0.2rem 0.6rem. Hover: borda ink e fundo paper-2. Estado "copiado": texto e borda azuis.
- **Link de ação** (exportar, ver mais, referências): texto sublinhado; o sublinhado começa em rule-strong e vai para a cor do texto no hover, quando o texto fica azul. O exportar leva um ícone SVG de 14px em traço.
- **Desfazer nota:** quadrado de 1.5rem com borda de 1px e ícone; hover azul.

### Campos e seletores
- **Estilo:** papel, caixa de 1px rule-strong, canto de 3px, valores em mono. Hover: borda ink.
- **Foco:** borda azul e anel de 2px azul afastado 1–2px, só no foco por teclado.
- **Editado:** a nota que a estudante mudou fica em azul, com borda azul e lavado azul, e ganha o selo "simulada" em azul.
- **Erro:** borda vermelha, lavado vermelho, texto vermelho e mensagem de 0.75rem/600 em vermelho abaixo.

### Tag de disciplina
- **Estilo:** sigla em ink 700, 0.75rem, 0.02em, com o quadradinho de 0,55rem na cor da disciplina; o nome completo fica no `title` do `<abbr>`. É o único componente de rótulo do dashboard. No passado, a sigla vai para muted.

### Navegação lateral
- **Estilo:** título em ink 700 sobre régua forte, itens em muted 0.9rem com canto de 3px e o ponto da disciplina. Hover: fundo paper, texto ink. Ativo: texto azul 700 sobre lavado azul. No celular vira uma fileira.

### Blocos (panel)
- **Estilo:** sem fundo, sem borda lateral, sem sombra. Uma régua forte em cima, 1rem de respiro, título de bloco. Itens de lista dentro do bloco se separam por régua fina.
- **Faixa de tabela** (atividades, folha de chamada): fundo paper, réguas fortes em cima e embaixo, padding 0.9rem 1rem, cabeçalho de coluna fixo ao rolar.

### Hoje e o agora
- **Hoje:** o título "Hoje" em azul 750; o encontro do dia com sua tag; referências como lista de links; livros num detalhe com "+"/"−" em mono.
- **Dia de hoje** (nas listas de encontros e na folha de chamada): caixa de 1–1.5px azul sobre lavado azul, data em azul 700.
- **Semana atual:** linha com lavado azul e o número da semana num círculo azul.

### Régua de semanas (assinatura)
No cabeçalho, "Semana N de 10" é uma régua de 10 tiques sobre uma linha de base: tiques passados em ink (1.5px × 7px), futuros em rule-strong, o tique de hoje em azul, mais grosso e mais alto (3px × 14px).

### Folha de chamada (assinatura)
Tabela de semanas × dias úteis com células regradas. Cada dia mostra a data em mono e uma letra por check-in: P em ink 500, F em vermelho 800, traço em muted para o que ainda não aconteceu. Dias futuros em muted; hoje contornado à caneta azul.

### Régua de faltas
Uma régua de 0 a 25% com uma marca por ponto percentual (maiores a cada 5%), a barra de valor em ink e o limite de 20% como um traço vermelho de 2px com o rótulo em vermelho. Perto ou acima do limite, a barra e a leitura ficam vermelhas.

### Barras de progresso
Trilho de 6px em paper-2 com contorno de 1px rule, preenchido em ink. Rótulo à esquerda, valor em mono muted à direita.

### Estado vazio
Texto em muted centralizado, com ícone SVG em rule-strong. A versão compacta é uma linha à esquerda; o erro de renderização vai em vermelho.

## Do's and Don'ts

### Do:
- **Do** abrir cada bloco com uma régua de 1px rule-strong e 1rem de respiro, escrito direto sobre a folha.
- **Do** reservar a caneta azul (pen) para agora, seleção, foco e o que a estudante editou.
- **Do** reservar a caneta vermelha (red) para falta, risco e erro, e acompanhar a cor com letra ou texto (F, "20%", mensagem).
- **Do** escrever todo dado e toda medida em Overpass Mono tabular, e todo texto em Overpass.
- **Do** escrever disciplinas como sigla com o quadradinho de 0,55rem na cor fixa de `SUBJECT_COLORS`.
- **Do** dar a cada aba de decisão uma frase-manchete de 1.875rem/700 com os números em mono.
- **Do** limitar o movimento a transições de estado de 160ms com `cubic-bezier(.2, .7, .3, 1)`, zeradas em `prefers-reduced-motion`.
- **Do** manter cada papel de cor nos dois temas, trocando só os valores para os `-night`.

### Don't:
- **Don't** usar card com fundo, borda em volta e sombra para separar conteúdo; use régua e espaço.
- **Don't** usar sombra de elevação em nenhum componente.
- **Don't** colorir categorias de nota, títulos ou texto corrido com cor de disciplina ou com a caneta azul como decoração.
- **Don't** usar faixa lateral colorida, pílula preenchida ou texto colorido para marcar disciplina.
- **Don't** escrever títulos ou rótulos em caixa alta espaçada; a hierarquia vem do peso (exceção: dias da semana nas grades de calendário).
- **Don't** usar gradiente como preenchimento ou decoração; `linear-gradient` só desenha as linhas da grade e as máscaras de esmaecimento de transbordo (abas no celular, texto recolhido).
- **Don't** pôr a grade dentro de blocos nem usar fundo creme; a folha é branca-fria.
- **Don't** pintar o P da chamada de verde nem de azul; só o F tem cor.
