---
name: Adalove
description: O dashboard do módulo como se fosse uma interface da Apple, num só plano de papel pólen.
colors:
  paper: "#f2e9d3"
  bg-2: "#f8f2e4"
  bg-3: "#fffcf4"
  fill: "rgba(60, 46, 16, 0.08)"
  fill-2: "rgba(60, 46, 16, 0.045)"
  ink: "#1c1a15"
  muted: "#655c4a"
  label-3: "rgba(28, 26, 21, 0.46)"
  label-4: "rgba(28, 26, 21, 0.22)"
  rule-mid: "rgba(60, 46, 16, 0.22)"
  rule: "rgba(60, 46, 16, 0.12)"
  glass: "rgba(250, 245, 232, 0.62)"
  on-accent: "#fffaf0"
  accent: "#8a5500"
  accent-bright: "#d68f0d"
  accent-wash: "rgba(226, 158, 26, 0.22)"
  accent-tint: "rgba(226, 158, 26, 0.12)"
  red: "#b0261c"
  red-tint: "rgba(176, 38, 28, 0.08)"
  paper-night: "#191611"
  bg-2-night: "#221e18"
  bg-3-night: "#2b261f"
  fill-night: "rgba(239, 230, 210, 0.1)"
  fill-2-night: "rgba(239, 230, 210, 0.04)"
  ink-night: "#efe6d2"
  muted-night: "#a99f8a"
  label-3-night: "rgba(239, 230, 210, 0.44)"
  label-4-night: "rgba(239, 230, 210, 0.2)"
  rule-mid-night: "rgba(239, 230, 210, 0.2)"
  rule-night: "rgba(239, 230, 210, 0.1)"
  glass-night: "rgba(40, 35, 28, 0.6)"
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
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.035em"
    fontFeature: "'tnum', 'lnum'"
  metric:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI Variable Display', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI Variable Display', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.25rem"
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
  grouped: "14px"
  pill: "999px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1.25rem"
  xl: "2rem"
components:
  grouped:
    backgroundColor: "{colors.bg-2}"
    rounded: "{rounded.grouped}"
    padding: "1.1rem 1.25rem 1.2rem"
  nav-capsule:
    backgroundColor: "{colors.glass}"
    rounded: "{rounded.pill}"
    padding: "4px"
  tab:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0.4rem 0.78rem"
  tab-active:
    textColor: "{colors.ink}"
  tab-indicator:
    backgroundColor: "{colors.bg-3}"
    rounded: "{rounded.pill}"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0.45rem 0.95rem"
  segmented:
    backgroundColor: "{colors.fill}"
    rounded: "{rounded.control}"
    padding: "2px"
  segmented-active:
    backgroundColor: "{colors.bg-3}"
    textColor: "{colors.ink}"
  button-secondary:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0.28rem 0.8rem"
  select:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0.32rem 1.85rem 0.32rem 0.7rem"
  input:
    backgroundColor: "{colors.bg-3}"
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
    backgroundColor: "{colors.fill}"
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

**Creative North Star: "Pólen, à la Apple"**

O dashboard como se a própria Apple o tivesse feito, impresso em papel pólen. Há um único plano: o conteúdo fica direto sobre o papel creme-amarelado com grão, agrupado por espaço, alinhamento e recuo, com cabeçalhos de seção pequenos. Não existe cartão por bloco. A navegação flutua acima do conteúdo como uma cápsula de vidro, e é o único lugar com material translúcido. Tipografia e cor seguem a HIG: estilos de texto do sistema (SF), três níveis de fundo, quatro de label, separadores translúcidos e um único acento.

A superfície é Operate, usada todo dia. O dashboard não conclui pela estudante: mostra os números com rótulos curtos e deixa a leitura com ela. Os números que decidem algo aparecem grandes, como em Saúde e Fitness: rótulo pequeno em cima, número grande e pesado, unidade menor em label secundário, sem moldura.

**Key Characteristics:**
- Um plano só: papel pólen com grão em SVG (`feTurbulence`), sem imagem externa.
- No máximo uma superfície agrupada por tela (estilo *inset grouped*): o Simulador da nota final, em Notas, e a Simulação de faltas, em Faltas.
- Navegação em cápsula de vidro (`backdrop-filter: blur(16px) saturate(180%)`), fixa no topo, sem fio; o papel se dissolve sob ela (scroll edge effect).
- Listas com separadores recuados; tabelas grandes com fundos alternados, sem grade.
- Navegação lateral (Projeto, Prova, Ponderadas) como source list do macOS, com seleção em pílula.
- Sem títulos grandes por aba e sem frases-conclusão.
- Assinaturas mantidas a pedido da usuária: a régua de semanas e o Resumo do módulo com barras retangulares, agora com separadores entre as cores.

## Colors

### Fundos (três níveis)
- **Primário** (paper): o papel pólen com grão. Todo o conteúdo fica nele.
- **Secundário** (bg-2): a superfície agrupada de cada tela (os simuladores).
- **Terciário** (bg-3): campos, o segmento escolhido e a pílula da aba ativa.
- **Fills** (fill, fill-2): tinta translúcida para trilhos, controles, seleção da source list e linhas alternadas.

### Labels (quatro níveis)
- **Primário** (ink), **secundário** (muted, ≥ 5:1 em todos os fundos), **terciário** (label-3) e **quaternário** (label-4), como tinta com opacidade decrescente.
- **Separadores** (rule, rule-mid): translúcidos e finos.

### Acento
- **Âmbar**, o único acento. `accent` é o texto legível (links, "Hoje", foco, ordenação) e o **fundo da ação primária** (Exportar), com o texto em `on-accent`. `accent-bright` é o tique da semana atual; `accent-wash` tinge hoje, a semana atual e as notas editadas.

### Vermelho
- Só falta e risco: o F da chamada, o limite de 20%, a nota necessária acima de 10, os check-ins esgotados e o campo inválido. Sempre com letra ou texto ao lado.

### Disciplinas
- Matizes fixos de `adalove/config/subjects.py`, só no quadradinho da sigla, no ponto da source list da Prova e nas barras do Resumo.

### Named Rules
**A Regra do Âmbar.** O âmbar marca o que é agora, o que é da estudante ou a ação primária. Nunca é título nem decoração.

**A Regra do Vermelho Raro.** Vermelho só com falta, risco ou erro.

## Typography

**Fonte:** a do sistema, em dois cortes: Display (`'SF Pro Display'`) para números e títulos e Text (`'SF Pro Text'`) para o resto. A pilha é `-apple-system, BlinkMacSystemFont, system-ui`, com Segoe e Roboto de reserva. Nada é embutido. A escala segue os estilos de texto da HIG, um degrau abaixo para a web no desktop, e não usa pesos leves.

### Hierarchy
- **Figure** (Display 700, 2.75rem; tracking -0.03em; algarismos tabulares): a nota necessária, Total acumulado e Média até o momento. No celular, 3rem para o número principal e 1.75rem para os secundários.
- **Manchete de Faltas** (Display 500, 1.75rem, Title 1; 1.5rem no celular e com pesos mistos; números em 700): "Ainda dá para faltar **12** check-ins, ou **4** dias completos." O número fica junto da unidade e a parte dos dias não quebra.
- **% de faltas** (Display 700, 1.75rem) com "de faltas" em label secundário.
- **Unidade** (600, 1.25rem, label secundário): "check-ins", "/ 5,80 avaliados".
- **Title** (Display 650, 1.25rem): o encontro de hoje, os sprints, os artefatos e as ponderadas.
- **Section/Headline** (Display 650, 1.0625rem): cabeçalhos de seção pequenos, como Resumo do módulo, Progresso por categoria, Simulação da nota final, Atividades avaliativas, Presença por dia e Disciplinas e professores.
- **Body** (Text 400, 0.9375rem).
- **Subheadline/Label** (Text 600, 0.8125rem, secundário): rótulos de número, de campo e da source list.
- **Tag** (Text 650, 0.75rem): siglas.

## Layout

Largura máxima de 1280px, respiro de 1.5rem (1rem no celular). O cabeçalho tem o nome à esquerda, a cápsula de abas no centro e, à direita, a régua de semanas e o seletor de turma. Até 1100px a cápsula desce para a segunda linha e rola de lado no celular. O conteúdo começa 2rem abaixo, sem título de aba.

- **Source list + conteúdo** (Projeto, Prova, Ponderadas): lista lateral de 200px, sem caixa; o conteúdo ao lado, cada item separado por 3rem de espaço.
- **Calendário**: Hoje e o Resumo do módulo numa coluna de 340px; os sprints ao lado, como grupos com cabeçalho pequeno e encontros em lista com separadores recuados.
- **Notas**: uma fileira com três números (nota necessária, Total acumulado e Média até o momento); embaixo o Progresso por categoria e o Simulador, a única superfície. A tabela de atividades fica à direita, fixa ao rolar.
- **Faltas**: numa coluna, a manchete, a % com a régua e a Simulação de faltas (a superfície da aba), separadas por 2.5rem; a folha de chamada ao lado, com linhas alternadas.
- **Turma**: a ficha e as disciplinas, direto no papel.

Ritmo: 3rem entre seções (2rem no celular) e 2.5rem entre sprints e colunas.

## Elevation & Depth

Há duas camadas. A de **conteúdo** é o papel, sem sombra, e só o Simulador leva o fundo secundário, sem sombra. A **funcional** é a cápsula de navegação em vidro, com contorno de 0,5px e sombra suave; a pílula da aba ativa fica dentro dela. Com `prefers-reduced-transparency` a cápsula fica sólida.

## Shapes

Cantos contínuos: 14px na superfície agrupada, 8–10px em itens de lista, linhas de tabela e hoje, pílula na navegação, na seleção, nos botões e nos segmentados. Barras são cápsulas e o quadradinho da disciplina tem 2px.

## Components

### Navegação
Cápsula de vidro com as sete abas como segmentos. A ativa fica numa pílula de fundo terciário que desliza por recorte (`clip-path`), sem distorcer as pontas. Régua de semanas e seletor de turma à direita.

### Source list
Rótulo de seção pequeno e secundário; itens em label secundário; o escolhido em tinta 600 sobre uma pílula `fill`.

### Número (estilo Saúde)
Rótulo pequeno em cima, número grande e pesado e a unidade menor em label secundário; o detalhe embaixo (ex.: "ou 4 dias completos"). Não há moldura.

### Listas
Encontros com separadores recuados que começam no texto, sem separador junto do dia de hoje (que leva `accent-wash`).

### Tabelas
Cabeçalho fixo no papel com separador fino; linhas alternadas em `fill-2` com pontas arredondadas, sem grade. Hover em `fill`.

### Simulação de faltas (superfície agrupada)
Fundo `bg-2`, raio 14px. Tem o campo "Check-ins que vou usar" com stepper − / + em pílulas `fill`, de 0 até os check-ins que ainda cabem; com pesos mistos, um segmentado "Peso de cada check-in" (1h / 2h). Embaixo vêm linhas com separadores: Sobram, Dias completos que sobram e Faltas projetadas (em vermelho só a partir de 75% do limite). A manchete mantém os números reais. A conta é `simulate_absences` em `adalove/report/projection.py`, espelhada no JS.

### Régua de faltas
Cápsula de 8px que termina no limite: 0, 5, 10, 15 e 20%, com um entalhe por ponto. A barra real vai em tinta (vermelha perto do limite ou acima dele, e cheia acima de 20%). O rótulo 20% fica em tinta 700 e vira vermelho perto do limite. O trecho simulado vem depois da barra real, hachurado em label terciário, e muda sem transição.

### Simulador da nota final (superfície agrupada)
Fundo `bg-2`, raio 14px, sem sombra; campos em `bg-3`; segmentados A–E e "Até o momento / Por categoria".

### Botões
Primário (Exportar) com fundo âmbar e texto `on-accent`; secundários (Copiar, Restaurar padrões) em pílula `fill`. Tudo que é pressionável encolhe para `scale(0.97)` no pointer-down.

### Resumo do módulo (assinatura)
Uma linha por semana: o número, a barra de composição em retângulos com 2px de papel entre as cores (separadores à moda dos gráficos da Apple) e as siglas das ponderadas; a semana atual sob `accent-wash`.

### Movimento
- Curvas: `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` (curva forte de UI: entradas, pressão); `--ease-in-out` `cubic-bezier(0.77, 0, 0.175, 1)` (movimento na tela: a pílula); `--ease-drawer` `cubic-bezier(0.32, 0.72, 0, 1)`, reservada para gavetas e painéis (hoje nenhum).
- Pílula da aba: uma cópia da fileira de abas no estilo ativo (`aria-hidden`, `inert`) sobreposta às abas e recortada com `clip-path: inset(… round 999px)`; o recorte desliza em 260ms com `--ease-in-out` e as pontas ficam redondas o tempo todo. Um novo clique parte do recorte que está na tela (valor computado lido antes de cancelar a animação).
- Entrada do conteúdo só na primeira vez que a aba abre com o ponteiro: opacidade e 6–8px, 200ms; nas trocas seguintes a aba aparece direto.
- Barras: revelação por `clip-path: inset(0 100% 0 0 round 4px)` → `inset(0 round 4px)` na primeira exibição, 220ms, atrasos 30/55/75/90ms.
- Vidro da cápsula: `blur(16px) saturate(180%)`.
- Só transform, opacity e clip-path. Estados em 180ms; pressão `scale(0.97)` em 120ms. Hover só com `(hover: hover) and (pointer: fine)`.
- Digitar no simulador de faltas não anima nada: o trecho simulado da régua muda direto.
- Depois de qualquer tecla nada anima; com movimento reduzido, só opacidade (a pílula salta, as barras não crescem).

## Do's and Don'ts

### Do:
- **Do** agrupar por espaço, alinhamento e recuo num único plano.
- **Do** usar cabeçalhos de seção pequenos.
- **Do** mostrar números como em Saúde: grandes, com unidade menor e sem moldura.
- **Do** usar separadores recuados em listas e linhas alternadas em tabelas grandes.
- **Do** guardar o vidro para a navegação.
- **Do** pôr o âmbar no fundo da ação primária.

### Don't:
- **Don't** usar cartão como unidade, nem mais de uma superfície agrupada por tela.
- **Don't** usar vidro na camada de conteúdo.
- **Don't** pôr título grande de abertura, frase-conclusão ou sobretítulo.
- **Don't** usar linhas de grade em tabelas nem fio sob a navegação.
- **Don't** embutir fontes nem usar pesos leves.
- **Don't** animar layout nem a digitação de notas.
