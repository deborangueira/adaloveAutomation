---
name: Adalove
description: O dashboard do módulo como se fosse uma página da Apple, em branco (preto à noite), com os neutros e o azul do sistema.
colors:
  paper: "#ffffff"
  bg-2: "#f5f5f7"
  bg-3: "#ffffff"
  fill: "rgba(118, 118, 128, 0.12)"
  fill-2: "#f5f5f7"
  pill: "#ffffff"
  ink: "#1d1d1f"
  muted: "#6e6e73"
  label-3: "#86868b"
  label-4: "rgba(0, 0, 0, 0.18)"
  rule-mid: "rgba(0, 0, 0, 0.16)"
  rule: "rgba(0, 0, 0, 0.1)"
  glass: "rgba(242, 242, 247, 0.78)"
  accent: "#0066cc"
  accent-fill: "#0071e3"
  accent-bright: "#0071e3"
  accent-wash: "rgba(0, 113, 227, 0.12)"
  accent-tint: "rgba(0, 113, 227, 0.07)"
  on-accent: "#ffffff"
  red: "#d70015"
  red-tint: "rgba(255, 59, 48, 0.1)"
  paper-night: "#000000"
  bg-2-night: "#1c1c1e"
  bg-3-night: "#2c2c2e"
  fill-night: "rgba(118, 118, 128, 0.24)"
  pill-night: "#636366"
  ink-night: "#f5f5f7"
  muted-night: "#a1a1a6"
  rule-night: "rgba(255, 255, 255, 0.12)"
  glass-night: "rgba(44, 44, 46, 0.72)"
  accent-night: "#2997ff"
  accent-wash-night: "rgba(41, 151, 255, 0.2)"
  red-night: "#ff453a"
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
    backgroundColor: "{colors.pill}"
    rounded: "{rounded.pill}"
  button-tinted:
    backgroundColor: "{colors.accent-tint}"
    textColor: "{colors.accent}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0.28rem 0.8rem"
  export-link:
    textColor: "{colors.accent}"
    typography: "{typography.label}"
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

**Creative North Star: "Adalove, à la apple.com"**

O dashboard como se fosse uma página da Apple. O fundo é branco (preto à noite), com os neutros do sistema, a fonte SF com tracking negativo nos tamanhos grandes e muito espaço em branco. Não há textura nem cor de papel. O conteúdo fica num único plano, agrupado por espaço, alinhamento e recuo, com cabeçalhos de seção pequenos e sem cartão por bloco. A navegação flutua como uma cápsula de vidro neutra. O único acento é o azul do sistema, usado com moderação.

A superfície é Operate, usada todo dia. O dashboard não conclui pela estudante: mostra os números com rótulos curtos. Cada aba tem um destaque, como a nota necessária na prova em Notas e a frase-título de Faltas; o resto é texto pequeno e calmo.

**Key Characteristics:**
- Fundo branco/preto; o fundo secundário `#f5f5f7`/`#1c1c1e` só onde há agrupamento (os simuladores) e nas linhas alternadas.
- No máximo uma superfície agrupada por tela: o Simulador da nota final, em Notas, e a Simulação de faltas, em Faltas.
- Navegação em cápsula de vidro neutra (`backdrop-filter: blur(16px) saturate(180%)`), fixa no topo, sem fio; o fundo se dissolve sob ela.
- Azul do sistema para seleção, foco, links, a semana atual e o hoje; vermelho do sistema só para falta e risco.
- Listas com separadores recuados, tabelas com linhas alternadas e a navegação lateral como source list.
- Assinaturas mantidas: a régua de semanas e o Resumo do módulo geométrico, agora em neutro e azul.

## Colors

### Fundos (três níveis)
- **Primário** (paper): `#ffffff`; `#000000` à noite.
- **Secundário** (bg-2): `#f5f5f7` / `#1c1c1e`, usado na superfície agrupada e nas linhas alternadas (fill-2).
- **Terciário** (bg-3): `#ffffff` / `#2c2c2e`, nos campos dentro do grupo.
- **Fills** (fill): os cinzas translúcidos do sistema, em trilhos, controles, seleção da source list e botões − / +.
- **Pílula** (pill): o segmento escolhido e a aba ativa; `#ffffff` sobre o cinza e `#636366` à noite.

### Labels (quatro níveis)
- **Primário** (ink): `#1d1d1f` / `#f5f5f7`.
- **Secundário** (muted): `#6e6e73` / `#a1a1a6`, com contraste de 5,1:1 no branco e 4,7:1 no `#f5f5f7`.
- **Terciário** (label-3): `#86868b`, só para marcas não essenciais (a hachura da simulação).
- **Quaternário** (label-4), para desabilitados e o separador "|".
- **Separadores** (rule, rule-mid): `rgba(0,0,0,.1)` / `rgba(255,255,255,.12)`.

### Acento: o azul do sistema
- `accent` `#0066cc` (5,6:1 no branco) / `#2997ff` à noite: links, anel de foco, ordenação, "Hoje", o selo "Com edições", a exportação (link discreto) e o texto dos botões tingidos.
- `accent-fill` `#0071e3` é o fundo de um botão primário com texto branco (4,7:1).
- `accent-bright` é o tique da semana atual.
- `accent-wash` / `accent-tint` são os fundos azuis suaves do hoje na folha, da semana atual no Resumo, das notas editadas e dos botões tingidos.

### Vermelho
- O vermelho do sistema na forma legível: `#d70015` no claro (5,4:1; o `#ff3b30` não passa como texto) e `#ff453a` no escuro. Só para falta e risco, sempre com letra ou texto ao lado.

### Disciplinas
- Matizes fixos de `adalove/config/subjects.py`, só no quadradinho da sigla, no ponto da source list da Prova e nas barras do Resumo.

### Named Rules
**A Regra do Azul.** O azul marca seleção, foco, link e o que é agora. Nunca é título nem decoração.

**A Regra do Vermelho Raro.** Vermelho só com falta, risco ou erro.

## Typography

**Fonte:** a do sistema, em dois cortes: Display (`'SF Pro Display'`) para números e títulos e Text (`'SF Pro Text'`) para o resto. A pilha é `-apple-system, BlinkMacSystemFont, system-ui`, com Segoe e Roboto de reserva. Nada é embutido. A escala segue os estilos de texto da HIG, um degrau abaixo para a web no desktop, e não usa pesos leves.

### Hierarchy
- **Figure** (Display 700, 3.5rem; tracking -0.03em; algarismos tabulares): a nota necessária na prova, o destaque de Notas. 3rem no celular.
- **Linha de Notas** (Text 0.9375rem): "Total acumulado **4,37 / 5,80** | Até o momento **7,53**", com o rótulo em secundário, o valor em primário 600 e o separador "|" em quaternário. Com notas editadas, os valores reais aparecem ao lado entre parênteses e com o selo "Com edições".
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
- **Notas**: a nota necessária na prova em destaque e, logo abaixo, a linha pequena "Total acumulado | Até o momento". Depois vêm o Progresso por categoria e o Simulador, a única superfície. A tabela de atividades fica à direita, fixa ao rolar.
- **Faltas**: numa coluna, a manchete, a % com a régua e a Simulação de faltas (a superfície da aba), separadas por 2.5rem; a folha de chamada ao lado, com linhas alternadas.
- **Ficha**: source list "Ficha do aluno" (hoje só Participação) e uma coluna de até 44rem: a data do snapshot em cima, a manchete (Title 1, como a de Faltas), a Estimativa e Sua turma, separadas por 2.5rem, sem superfície agrupada.
- **Turma**: a ficha e as disciplinas, direto no papel.

Ritmo: 3rem entre seções (2rem no celular) e 2.5rem entre sprints e colunas.

## Elevation & Depth

Há duas camadas. A de **conteúdo** é o papel, sem sombra, e só o Simulador leva o fundo secundário, sem sombra. A **funcional** é a cápsula de navegação em vidro, com contorno de 0,5px e sombra suave; a pílula da aba ativa fica dentro dela. Com `prefers-reduced-transparency` a cápsula fica sólida.

## Shapes

Cantos contínuos: 14px na superfície agrupada, 8–10px em itens de lista, linhas de tabela e hoje, pílula na navegação, na seleção, nos botões e nos segmentados. Barras são cápsulas e o quadradinho da disciplina tem 2px.

## Components

### Navegação
Cápsula de vidro com as oito abas como segmentos. A ativa fica numa pílula de fundo terciário que desliza por recorte (`clip-path`), sem distorcer as pontas. Régua de semanas e seletor de turma à direita.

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

### Faixas A–E (Ficha)
Cinco caixas de 3rem num grid, raio 10px, letra em Display 650. A faixa de hoje usa `accent-fill` com texto branco (é o "agora"); as faixas entre o melhor e o pior caso usam `fill`, e as demais `fill-2` em label secundário. Um colchete de 2px em `rule-mid` fica sob as caixas do melhor e do pior caso, com o rótulo "B a C · melhor e pior caso". Embaixo, "A · mais destaques" e "E · menos destaques".

### Distribuição por faixa (Ficha)
Uma linha por faixa (subgrid, então todos os trilhos têm a mesma largura): a letra, a barra da turma (cápsula de 8px em `label-3`, a da faixa de hoje em `accent-bright`), o traço da cota (2×14px em tinta) na mesma escala, os números (alunos, % e cota) e o selo "HOJE" em `accent` sobre `accent-wash`. No celular, os números descem para baixo da barra.

### Simulador da nota final (superfície agrupada)
Fundo `bg-2`, raio 14px, sem sombra; campos em `bg-3`; segmentados A–E e "Até o momento / Por categoria".

### Botões
Pílulas azuis no estilo tingido (texto `accent` sobre `accent-tint`): Copiar, Restaurar padrões e Descartar edições. O botão primário cheio, se houver, usa `accent-fill` com texto branco. Exportar é um link azul discreto com ícone. Tudo que é pressionável encolhe para `scale(0.97)` no pointer-down.

### Resumo do módulo (assinatura)
Uma linha por semana: o número, a barra de composição em retângulos com 2px de papel entre as cores (separadores à moda dos gráficos da Apple) e as siglas das ponderadas; a semana atual sob `accent-wash`.

### Movimento
- Curvas: `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` (curva forte de UI: entradas, pressão); `--ease-in-out` `cubic-bezier(0.77, 0, 0.175, 1)` (movimento na tela: a pílula); `--ease-drawer` `cubic-bezier(0.32, 0.72, 0, 1)`, reservada para gavetas e painéis (hoje nenhum).
- Pílula da aba: uma cópia da fileira de abas no estilo ativo (`aria-hidden`, `inert`) sobreposta às abas e recortada com `clip-path: inset(… round 999px)`; o recorte desliza em 260ms com `--ease-in-out` e as pontas ficam redondas o tempo todo. Um novo clique parte do recorte que está na tela (valor computado lido antes de cancelar a animação).
- Troca de aba principal: só fade, sem deslocamento de baixo para cima. Na primeira vez que a aba abre com o ponteiro, opacidade em 200ms com o corpo 50ms atrás; nas trocas seguintes, fade de 280ms na curva de sheet (`--ease-drawer`), 240ms com movimento reduzido, sem stagger; nada após tecla. Re-clicar a aba ativa não faz nada; cliques rápidos partem da opacidade que está na tela.
- Troca de conteúdo dentro da aba: em Projeto (sprint) e Prova (disciplina e tipo) é instantânea, sem fade nem deslocamento. Em Ponderadas (semana) o novo conteúdo entra só com fade, 280ms `--ease-drawer`, no contêiner (240ms com movimento reduzido), nunca item a item. Se o topo do conteúdo estava acima do cabeçalho, a página sobe até ele na hora (sem rolagem suave).
- "Ver tudo / Ver menos": a altura acompanha em 260ms `--ease-out` (WAAPI em `max-height`, só no clique com o ponteiro; é o único lugar em que altura anima, como acordeão), partindo da altura na tela. A máscara de fade desce com o texto e só sai quando a altura chega. `aria-expanded` no botão. Após tecla ou com movimento reduzido, salta.
- Copiar: os dois rótulos ("Copiar" e "Copiado!") na mesma célula de grid, então a largura nunca muda; crossfade de opacidade com `blur(2px)` em 180ms (sem blur com movimento reduzido). Cada clique reinicia o timer de 1,2s.
- Segmentados (`.kind-filter`): a folha do segmento escolhido desliza como a pílula das abas (cópia recortada com `clip-path: inset(… round 7px)`, 260ms `--ease-in-out`, parte do valor na tela). Salta após tecla, com movimento reduzido ou quando os segmentos quebram em duas linhas.
- Disclosures (`<details>`): o traço vertical do "+" gira 90° e vira "−" em 180ms; com movimento reduzido, some com fade. O conteúdo aberto entra com fade de opacidade onde há `::details-content`.
- Simulador de notas: trocar para "Por categoria" só insere a linha de notas assumidas (com fade de opacidade 180ms no clique) e não recria os controles; o foco fica no segmento clicado.
- Troca de turma: `@view-transition { navigation: auto }`, crossfade de 260ms entre documentos onde houver suporte (http, mesma origem); em `file://` nada muda.
- Barras: revelação por `clip-path: inset(0 100% 0 0 round 4px)` → `inset(0 round 4px)` na primeira exibição, 220ms, atrasos 30/55/75/90ms.
- Vidro da cápsula: `blur(16px) saturate(180%)`.
- Só transform, opacity e clip-path (altura só no "Ver tudo"). Nenhuma animação usa `fill: forwards`; tudo é interrompível. Estados em 180ms; pressão `scale(0.97)` em 120ms. Hover só com `(hover: hover) and (pointer: fine)`.
- Digitar no simulador de faltas não anima nada: o trecho simulado da régua muda direto.
- Depois de qualquer tecla nada anima; com movimento reduzido, só opacidade (a pílula salta, as barras não crescem).

## Do's and Don'ts

### Do:
- **Do** agrupar por espaço, alinhamento e recuo num único plano.
- **Do** usar cabeçalhos de seção pequenos.
- **Do** mostrar números como em Saúde: grandes, com unidade menor e sem moldura.
- **Do** usar separadores recuados em listas e linhas alternadas em tabelas grandes.
- **Do** guardar o vidro para a navegação.
- **Do** usar o azul com moderação, só em seleção, foco, link e agora.

### Don't:
- **Don't** usar cartão como unidade, nem mais de uma superfície agrupada por tela.
- **Don't** usar vidro na camada de conteúdo.
- **Don't** pôr título grande de abertura, frase-conclusão ou sobretítulo.
- **Don't** usar linhas de grade em tabelas nem fio sob a navegação.
- **Don't** embutir fontes nem usar pesos leves.
- **Don't** animar layout nem a digitação de notas.
