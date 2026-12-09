---
name: Adalove
description: O dashboard do módulo com a calma de uma app da Apple, sobre papel pólen.
colors:
  paper: "#f2e9d3"
  surface: "#f9f4e7"
  surface-2: "#ebe1c8"
  field: "#fffcf4"
  ink: "#1c1a15"
  muted: "#655c4a"
  rule-mid: "rgba(52, 42, 18, 0.24)"
  rule: "rgba(52, 42, 18, 0.09)"
  accent: "#8a5500"
  accent-bright: "#d68f0d"
  accent-wash: "rgba(226, 158, 26, 0.22)"
  accent-tint: "rgba(226, 158, 26, 0.12)"
  red: "#b0261c"
  red-tint: "rgba(176, 38, 28, 0.08)"
  paper-night: "#191611"
  surface-night: "#231f19"
  surface-2-night: "#2e2920"
  field-night: "#1d1a14"
  ink-night: "#efe6d2"
  muted-night: "#a99f8a"
  rule-mid-night: "rgba(239, 230, 210, 0.22)"
  rule-night: "rgba(239, 230, 210, 0.08)"
  accent-night: "#e9b24f"
  accent-wash-night: "rgba(233, 178, 79, 0.22)"
  red-night: "#f2836f"
  subject-matematica: "#2a78d6"
  subject-ux: "#eb6834"
  subject-programacao: "#1baf7a"
  subject-negocios: "#eda100"
  subject-lideranca: "#e87ba4"
  subject-orientacao: "#008300"
typography:
  figure:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI Variable Display', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.035em"
    fontFeature: "'tnum', 'lnum'"
  metric:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI Variable Display', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "2rem"
    fontWeight: 650
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI Variable Display', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 650
    lineHeight: 1.18
    letterSpacing: "-0.022em"
  card-title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI Variable Display', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 650
    lineHeight: 1.25
    letterSpacing: "-0.018em"
  section:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI Variable Display', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 650
    lineHeight: 1.25
    letterSpacing: "-0.016em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "-0.006em"
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.35
  tag:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "0.01em"
  data:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'tnum', 'lnum'"
rounded:
  swatch: "2px"
  sm: "6px"
  control: "8px"
  nav: "10px"
  card: "18px"
  pill: "999px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1.25rem"
  xl: "2rem"
components:
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "1.15rem 1.35rem 1.25rem"
  tab:
    textColor: "{colors.muted}"
    typography: "{typography.body}"
    padding: "0 0.65rem"
    height: "56px"
  tab-active:
    textColor: "{colors.ink}"
  tab-indicator:
    backgroundColor: "{colors.ink}"
    height: "2px"
  segmented:
    backgroundColor: "{colors.surface-2}"
    rounded: "{rounded.control}"
    padding: "2px"
  segmented-active:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
  button-secondary:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0.28rem 0.8rem"
  select:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0.32rem 1.85rem 0.32rem 0.7rem"
  input:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0.4rem 0.65rem"
    width: "5.5rem"
  input-edited:
    backgroundColor: "{colors.accent-wash}"
    textColor: "{colors.ink}"
  input-invalid:
    backgroundColor: "{colors.red-tint}"
    textColor: "{colors.red}"
  nav-item:
    textColor: "{colors.muted}"
    rounded: "{rounded.nav}"
    padding: "0.45rem 0.65rem"
  nav-item-active:
    backgroundColor: "{colors.surface}"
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
    rounded: "{rounded.nav}"
---

# Design System: Adalove

## Overview

**Creative North Star: "Pólen"**

Uma app da Apple impressa em papel pólen. O fundo é o creme-amarelado quente do papel de livro, com um grão que se sente mais do que se vê; sobre ele, cartões num tom mais claro do mesmo papel, de cantos contínuos e uma sombra mínima. A letra é a do sistema (SF no Mac e no iPhone). A hierarquia vem de peso, tamanho e espaço, não de linhas nem de títulos de abertura: cada aba começa direto no conteúdo.

A superfície é Operate, usada todo dia. O dashboard não conclui pela estudante: mostra os números com rótulos curtos e deixa a leitura com ela. Os números que decidem algo (nota necessária na prova, check-ins que ainda pode faltar, % de faltas) aparecem grandes, como widgets.

A cor tem quatro papéis: tinta (texto, dados, barras), âmbar (agora, seleção, foco, o que a estudante editou), vermelho (falta, risco, erro) e as cores fixas das disciplinas (quadradinho da sigla e barras do Resumo do módulo). No escuro, o mesmo papel sob uma luz quente.

**Key Characteristics:**
- Papel pólen com grão em SVG (`feTurbulence`), sem imagem externa.
- Cartões claros com raio de 18px e sombra mínima; cartões nunca se aninham.
- Fonte do sistema, sem fontes embutidas; tracking negativo nos tamanhos grandes, perto de zero no texto.
- Sem títulos grandes por aba e sem frases-conclusão; número grande com rótulo curto.
- Linhas só nas duas tabelas (atividades e folha de chamada), finas.
- Assinaturas mantidas a pedido da usuária: a régua de semanas do cabeçalho e o Resumo do módulo com barras retangulares.

## Colors

### Primary
- **Âmbar** (accent, accent-bright, accent-wash): `accent-wash` tinge o dia de hoje na folha de chamada, a semana atual no Resumo, o encontro de hoje e a nota editada; `accent-bright` é o tique da semana atual na régua; `accent` é a versão legível (5,1:1 sobre o papel): o rótulo "Hoje", links, anel de foco, selo "Com edições", indicador de ordenação.

### Secondary
- **Vermelho** (red): o F da chamada, o limite de 20%, a % e a barra perto ou acima do limite, a nota necessária quando passa de 10, os check-ins quando não sobra nenhum, o campo inválido.

### Tertiary
- **Disciplinas** (subject-*): matizes fixos de `adalove/config/subjects.py`, só no quadradinho da sigla, no ponto da navegação da Prova e nas barras do Resumo.

### Neutral
- **Papel pólen** (paper): o fundo, com o grão.
- **Cartão** (surface): o tom mais claro onde o conteúdo se agrupa; também o item ativo da navegação lateral e o cabeçalho fixo das tabelas.
- **Papel pressionado** (surface-2): trilhos (barras, segmentado), botões, seletores, hover.
- **Campo** (field): onde a estudante escreve e o segmento escolhido.
- **Tinta** (ink) e **tinta esmaecida** (muted, ≥ 5:1 em todos os papéis).
- **Linhas** (rule, rule-mid): tinta translúcida; só nas tabelas e nas bordas de campo.

### Named Rules
**A Regra do Âmbar.** O âmbar só marca o que é agora ou da estudante. Nunca título, nunca decoração.

**A Regra do Vermelho Raro.** Vermelho só com falta, risco ou erro, e sempre com letra ou texto ao lado.

## Typography

**Fonte:** a do sistema, em dois cortes: Display (`'SF Pro Display'`) para números e títulos, Text (`'SF Pro Text'`) para o resto, com `-apple-system, BlinkMacSystemFont, system-ui` e Segoe/Roboto de reserva. Nada é embutido: a página continua offline e única.

### Hierarchy
- **Figure** (Display 700, 3.5rem; 3rem até 760px; -0.035em; tabular): o número em destaque de Notas e de Faltas.
- **Metric** (Display 650, 2rem): Total acumulado e Média até o momento; a % de faltas em 2.5rem/700.
- **Title** (Display 650, 1.375rem): o encontro do cartão Hoje.
- **Card-title** (Display 650, 1.1875rem a 1.25rem): sprint, artefato, ponderada.
- **Section** (Display 650, 1.0625rem): título de cartão (Resumo do módulo, Progresso por categoria, Simulação da nota final, Atividades avaliativas, Presença por dia, Disciplinas e professores).
- **Body** (Text 400, 0.9375rem, -0.006em).
- **Label** (Text 600, 0.8125rem, muted): rótulos de número e de campo.
- **Tag** (Text 650, 0.75rem): siglas de disciplina.
- **Data**: algarismos tabulares nas colunas e nos números.

### Named Rules
**A Regra do Peso.** Hierarquia por peso e tamanho, com tracking ajustado ao tamanho; nada de caixa alta espaçada nem de sobretítulo.

**A Regra do Rótulo Curto.** Um número leva um rótulo curto e factual ("Nota necessária na Prova do Módulo · sex 11 dez", "Ainda dá para faltar"). Nada de frase que conclui ("em 2 dias", "acima de 7 na prova", "já está garantida").

## Layout

Largura máxima de 1280px, respiro de 1.5rem (1rem no celular), cabeçalho fixo e translúcido de 56px sem linha embaixo. O conteúdo começa 2rem abaixo do cabeçalho, sem título de aba.

- **Índice + cartões** (Projeto, Prova, Ponderadas): navegação lateral de 200px, fixa ao rolar, e os cartões ao lado, separados por 2rem de espaço. No Calendário a coluna tem 340px e leva o cartão Hoje e o Resumo do módulo.
- **Cartões + tabela** (Notas): o número em destaque, os dois números, o progresso e o simulador em cartões à esquerda; a tabela de atividades num cartão de 400–500px, fixo ao rolar.
- **Cartões + folha** (Faltas): os dois cartões numa coluna de 300–380px e a folha de chamada num cartão largo que rola por dentro.
- **Turma**: a ficha (com o código da turma como título) e as disciplinas, dois cartões.

Ritmo: 1.25rem entre cartões (1rem no celular). Até 1100px tudo vira uma coluna; até 900px o índice vira uma fileira; até 760px o cabeçalho quebra em duas linhas.

## Elevation & Depth

Dois níveis: o papel e o cartão. O cartão é mais claro e leva `0 1px 1px` + `0 8px 24px -12px` em tinta quente translúcida. O cabeçalho é uma camada translúcida (`backdrop-filter: blur(20px) saturate(160%)`) que fica sólida com `prefers-reduced-transparency`. O segmento escolhido e o item ativo do índice são folhas levantadas pelo mesmo princípio.

## Shapes

Cantos contínuos: 18px nos cartões (16px no celular), 10px em itens de navegação e no dia de hoje, 8px em campos e seletores, pílula em botões. Barras são cápsulas; o quadradinho da disciplina tem 2px.

## Components

### Cabeçalho
Nome em Display 700; abas em muted 500, a ativa em tinta com um traço de tinta de 2px que desliza; régua de semanas (tiques de 7×3px arredondados, a atual em âmbar e mais alta); seletor de turma em pílula `surface-2` com chevron, do tamanho do código.

### Cartão
`surface`, raio 18px, padding 1.15rem 1.35rem, sombra mínima, título em Section.

### Número em destaque
Rótulo em Label em cima, número em Figure embaixo, detalhe em muted 500 (ex.: "ou 4 dias completos"). Em tinta; vermelho só para risco.

### Segmentado
Trilho `surface-2` com raio 9px; o segmento escolhido em `field` com sombra leve e peso 600 (filtro da Prova, participação A–E, nota para itens sem nota).

### Botões e links
Botão secundário em pílula `surface-2`; "Copiado" em âmbar. Links em âmbar sem sublinhado até o hover; exportar com ícone SVG de 14px. Tudo que é pressionável encolhe para `scale(0.97)`.

### Campos
`field`, borda rule-mid de 1px, raio 8px; foco em âmbar; nota editada com borda âmbar e `accent-wash`; erro em vermelho com mensagem.

### Tabelas
Cabeçalho fixo em `surface` com uma linha inferior rule-mid; linhas horizontais em `rule`; sem linhas verticais. Hoje na folha sob `accent-wash` com raio 10px.

### Barras
Cápsula de 8px em `surface-2`, preenchida em tinta. A régua de faltas é a mesma cápsula com marcas discretas por ponto percentual, o limite de 20% como traço vermelho e a escala 0–25% embaixo.

### Resumo do módulo (assinatura)
Uma linha por semana: número, a barra de composição feita de retângulos nas cores das disciplinas (8px, 2px de vão), as siglas das ponderadas; a semana atual sob `accent-wash`.

### Movimento
- Traço da aba: `translateX` + `scaleX`, 260ms, `cubic-bezier(0.65, 0, 0.35, 1)`.
- Entrada do conteúdo ao trocar de aba com o ponteiro: opacidade + 6–8px, 200ms, `cubic-bezier(0.32, 0.72, 0, 1)` (assenta sem bounce).
- Barras: `scaleX` na primeira exibição de Notas e Faltas, 220ms, atrasos de 30 a 90ms.
- Estados em 180ms; pressão em 120ms. Hover só com `(hover: hover) and (pointer: fine)`.
- Depois de qualquer tecla nada anima; com movimento reduzido, só opacidade.

## Do's and Don'ts

### Do:
- **Do** começar cada aba direto no conteúdo.
- **Do** agrupar em cartões claros de cantos contínuos e separar por espaço.
- **Do** mostrar números decisivos grandes, com rótulo curto e factual.
- **Do** usar a fonte do sistema com tracking por tamanho e algarismos tabulares.
- **Do** guardar linhas para as tabelas, finas e só horizontais.
- **Do** reservar o âmbar para agora, seleção, foco e edição, e o vermelho para falta, risco e erro.

### Don't:
- **Don't** pôr título grande de abertura em cada aba nem linha fina embaixo dele.
- **Don't** escrever frases que concluem pela estudante.
- **Don't** usar fio duplo, fio de abertura de bloco ou fio vertical entre colunas.
- **Don't** aninhar cartões nem usar sombra pesada.
- **Don't** embutir fontes nem usar serifada display.
- **Don't** usar sobretítulo, faixa lateral colorida ou texto colorido por disciplina.
- **Don't** animar layout nem a digitação de notas.
