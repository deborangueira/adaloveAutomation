# Histórico de desenvolvimento

Este documento reúne, em ordem cronológica, a evolução visual do Adalove CLI: dos arquivos Markdown exportados em julho de 2026 até o dashboard atual, com a aba Ficha. Cada marco traz um print da aba Calendário, que existe desde a primeira versão e por isso permite comparar uma versão com a outra, e um texto curto que resume o que mudou com base nas mensagens de commit, no `PRODUCT.md` e no `DESIGN.md`. Os prints marcados como reconstruídos foram gerados com o código do próprio commit e dados fictícios; os demais vêm de dashboards realmente gerados na época e mostram apenas a grade de aulas.

## Linha do tempo

| Data | Marco | Commit |
|------|-------|--------|
| 2026-07-25 | Era Markdown | `d4f7136` (prints) |
| 2026-07-26 | Primeiro dashboard HTML | `cd76fa5` |
| 2026-07-29 | Layout dividido em todas as abas | `0e81640`, `c49abba` |
| 2026-10-14 | Troca de turma | `7411f4f` |
| 2026-11-23 | Front-end com cartões e o bloco Hoje | `94b9366` |
| 2026-12-08 | Notas e Faltas, com projeção e simulador | `d1c3219`, `21a98e4` |
| 2026-12-08 | Caderno de módulo | `f9e5715` |
| 2026-12-09 | Boletim editorial | `37c5ca6` |
| 2026-12-09 | Pólen | `6102967` |
| 2026-12-09 | Apple HIG, plano único sem cartões | `1d98640` |
| 2026-12-09 | À la apple.com | `75caeae` |
| 2026-12-15 | Movimento e seções expansíveis | `7f7a314` |
| 2026-12-16 | Aba Ficha | `dac927a` |

## Marcos

### 2026-07-25 · Era Markdown

![Pré-visualização do calendario.md no editor, com o resumo do módulo por semana e a lista de encontros da Sprint 1](../images/calendario.png)

_Print da época, adicionado no commit `d4f7136`; grade de aulas real._

Antes do dashboard, o CLI exportava o módulo como arquivos Markdown separados (`calendario.md`, `projeto.md`, os arquivos de cada sprint, as ponderadas e um arquivo de prova por disciplina), lidos na pré-visualização do editor. O Calendário já tinha o resumo do módulo por semana, com a composição de aulas em barras coloridas por disciplina, que continua presente até hoje.

![Pasta de saída de uma turma com calendario.md e as pastas ponderadas, projeto e prova](../images/output-completo.png)

_Print da época, adicionado no commit `d4f7136`._

### 2026-07-26 · Primeiro dashboard HTML

![Primeira versão do dashboard: título com a turma, abas Calendário, Projeto, Prova e Ponderadas, botão Exportar dados e a tabela do resumo do módulo](../images/historico/01-primeiro-dashboard.png)

_Reconstruído do commit `cd76fa5` com dados fictícios._

O commit `cd76fa5` criou um único `dashboard.html` autocontido, com JSON, CSS e JavaScript embutidos e sem nenhum arquivo externo, sobre os mesmos dados dos writers de Markdown, para que o módulo pudesse ser navegado em vez de lido em quatro arquivos separados. As abas espelhavam os materiais existentes, e cada uma ganhou um botão "Exportar dados" que reconstrói o `.md` daquela aba no próprio navegador.

### 2026-07-29 · Layout dividido em todas as abas

![Calendário em duas colunas: semanas numeradas com composição e ponderadas à esquerda e encontros por sprint à direita](../images/historico/02-layout-dividido.png)

_Reconstruído do commit `c49abba` com dados fictícios._

No mesmo dia do primeiro dashboard, Projeto, Prova, Calendário e por fim Ponderadas (`0e81640`) passaram a usar a mesma divisão: navegação no terço esquerdo e conteúdo nos dois terços da direita. No Calendário, o resumo do módulo foi transposto (as semanas viraram linhas e as disciplinas ganharam siglas), e em `c49abba` a coluna de artefatos saiu da tela, porque composição e ponderadas eram o que se consultava de relance; a contagem continuou no export.

### 2026-10-14 · Troca de turma

![Calendário com o seletor de turma no canto superior direito](../images/historico/03-troca-de-turma.png)

_Dashboard gerado em 14/out com o código de `7411f4f`; grade de aulas real._

O commit `7411f4f` permitiu escolher e trocar a turma ativa tanto no CLI quanto no dashboard, que passou a exibir o seletor no cabeçalho. Antes disso, em `9b7599c`, o HTML, o CSS e o JavaScript tinham saído de dentro do `html.py` para arquivos próprios em `adalove/writers/html_assets/`, sem mudar o arquivo gerado.

### 2026-11-23 · Front-end com cartões e o bloco Hoje

![Calendário com fundo cinza claro, cartões brancos, bloco Hoje, resumo do módulo e sprints com status Concluído](../images/historico/04-front-end.png)

_Dashboard gerado em 23/nov com o código de `cd504a4`, cujos estilos são os de `94b9366`; grade de aulas real._

O commit `94b9366` reescreveu boa parte do `style.css` e do `script.js`: a fonte Plus Jakarta Sans passou a ser embutida no arquivo, o conteúdo foi agrupado em cartões e o Calendário ganhou o bloco "Hoje", a marcação da sprint concluída e as datas no formato "seg · 02 fev". No mesmo dia, `cd504a4` reorganizou o back-end, incluindo as páginas servidas pelo CLI.

### 2026-12-08 · Notas e Faltas, com projeção e simulador

![Calendário com as novas abas Notas e Faltas, o indicador Semana 5 de 10 e a semana atual destacada no resumo](../images/historico/05-notas-e-faltas-calendario.png)

_Reconstruído do commit `21a98e4` com dados fictícios._

Em `d1c3219` entraram as abas Notas, com as atividades avaliativas agrupadas por categoria, e Faltas, com a presença de cada encontro nos três períodos e o limite de 20%. Em `21a98e4` vieram a nota necessária na prova, a média final projetada, o multiplicador de participação A–E e um simulador local salvo por turma, com fórmulas inspiradas no gradesinteli e reimplementadas sobre os dados que a API já entrega.

![Aba Notas com médias, projeção da nota final, seletor de participação A–E e a lista de artefatos com nota](../images/historico/06-notas-projecao.png)

_Reconstruído do commit `21a98e4` com dados fictícios._

### 2026-12-08 · Caderno de módulo

![Calendário sobre papel quadriculado, com tinta azul-escura, siglas com quadrado de cor e régua de semanas no cabeçalho](../images/historico/07-caderno-de-modulo.png)

_Reconstruído do commit `f9e5715` com dados fictícios._

O primeiro dos redesenhos visuais tratou o dashboard como o caderno do módulo: folha branca quadriculada, tinta azul-escura, a caneta azul como único acento e a vermelha só para faltas e risco. As disciplinas passaram a ser escritas como siglas com um pequeno quadrado de cor, os blocos foram separados por fios em vez de sombras, e o cabeçalho ganhou a régua de dez semanas que permanece até a versão atual.

### 2026-12-09 · Boletim editorial

![Calendário em papel creme com título grande em serifa, régua de semanas em âmbar e a semana atual marcada a marca-texto](../images/historico/08-boletim-editorial.png)

_Reconstruído do commit `37c5ca6` com dados fictícios._

O "boletim editorial" trocou o caderno por papel creme, tinta preta, títulos em Fraunces, texto em Schibsted Grotesk, fios de tinta no lugar de cartões e um único acento âmbar de marca-texto. Cada aba passou a abrir como uma matéria, com título, linha fina e fio.

### 2026-12-09 · Pólen

![Calendário em fundo pólen granulado, com cartões arredondados claros e a fonte do sistema](../images/historico/09-polen.png)

_Reconstruído do commit `6102967` com dados fictícios; capturado em escala 1,4× para manter o arquivo leve, por causa do grão do fundo._

O "Pólen" propôs uma interface à maneira da Apple sobre papel pólen: fundo creme com grão sutil, cartões claros e arredondados com sombra mínima e a fonte do sistema, sem nenhuma fonte embutida. Os títulos grandes de cada aba saíram, as abas passaram a abrir direto no conteúdo, e Notas e Faltas trocaram as frases de manchete por números em estilo de widget.

### 2026-12-09 · Apple HIG, plano único sem cartões

![Calendário no mesmo fundo pólen, agora sem cartões, com a navegação numa cápsula flutuante](../images/historico/10-apple-hig-sem-cartoes.png)

_Reconstruído do commit `1d98640` com dados fictícios; capturado em escala 1,4× pelo mesmo motivo do marco anterior._

Na segunda versão do Pólen, o conteúdo passou a ficar num único plano agrupado por espaço, e a única superfície destacada restante foi a do simulador. A navegação virou uma cápsula de vidro flutuante, com a pílula de seleção animada, e as listas ganharam separadores recuados e navegação lateral no estilo de source list.

### 2026-12-09 · À la apple.com

![Calendário em fundo branco com neutros do sistema, azul como único acento e cápsula de navegação neutra](../images/historico/11-apple-com.png)

_Dashboard gerado em 9/dez com o código de `75caeae`; grade de aulas real._

Segundo o `PRODUCT.md`, a usuária achou o fundo pólen "brega" e pediu para tirá-lo, e em 2026-12-09 escolheu o tom "Adalove, à la apple.com": fundo branco (preto no escuro) com os neutros do sistema, o azul do sistema como único acento e o vermelho reservado para falta e risco. O commit `75caeae` aplicou essa direção com vidro neutro na navegação, controles segmentados no estilo do iOS e, em Notas, o total acumulado e a média numa linha pequena; é a linguagem que o `DESIGN.md` documenta hoje.

### 2026-12-15 · Movimento e seções expansíveis

![Aba Projeto com a lista de sprints à esquerda, o artefato recolhido com o link Ver tudo e o botão Copiar](../images/historico/12-movimento-ver-tudo.png)

_Reconstruído do commit `7f7a314` com dados fictícios; aba Projeto, porque o Calendário desta versão é visualmente igual ao do marco anterior._

O commit `7f7a314` refinou o movimento: as trocas de aba deixaram de piscar, o conteúdo novo entra com um fade, os blocos longos recolhem atrás de "Ver tudo" acompanhando a altura e os controles segmentados ganharam a pílula que desliza. Também entrou o botão "Copiar" e a porta padrão do `adalove serve` passou a ser 5050, porque o AirPlay Receiver do macOS ocupa a 5000.

### 2026-12-16 · Aba Ficha

![Calendário atual, com a aba Ficha entre Faltas e Turma e a semana 10 de 10 destacada](../images/historico/13-calendario-atual.png)

_Dashboard gerado em 16/dez com o código de `dac927a`; grade de aulas real._

A versão atual acrescenta a aba Ficha, que lê um snapshot local do `FICHA_PAYLOAD` da Ficha do aluno salvo em `ficha/payload.local.json` (`4856af5`), atualizado à mão. A primeira sub-aba, Participação, mostra a estimativa de faixa A–E, a distribuição da turma com as cotas fixas e o selo "HOJE", e acrescenta o melhor e o pior caso que a Ficha original não exibe, sem nenhum cálculo local.

![Aba Ficha, sub-aba Participação, com a faixa estimada C, o colchete do melhor e pior caso entre B e C e as barras da turma por faixa](../images/historico/14-ficha-participacao.png)

_Reconstruído do commit `dac927a` com o fixture fictício `tests/fixtures/ficha_payload.json`._

## Estado atual

Em pouco menos de cinco meses, o Adalove CLI deixou de ser um exportador de Markdown e passou a ser um dashboard local com oito abas, que segue a linguagem visual à la apple.com descrita no `DESIGN.md` e mantém, desde a primeira versão, o resumo do módulo por semana no Calendário. A descrição completa do projeto, da instalação e do uso está no [README](../README.md).
