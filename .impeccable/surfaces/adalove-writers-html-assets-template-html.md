---
version: 2
slug: "adalove-writers-html-assets-template-html"
primary_target: "adalove/writers/html_assets/template.html"
related_targets: ["adalove/writers/html_assets/style.css","adalove/writers/html_assets/script.js"]
---

# Surface: dashboard do Adalove CLI (todas as abas)

Modo: Operate. Público: a estudante do Inteli acompanhando o próprio módulo, no notebook e no celular, todo dia. Tarefa: saber o que acontece na semana, quanto precisa na prova e quantos check-ins ainda pode faltar. Restrições:
- toda funcionalidade, cálculo e conteúdo se mantêm (simulador, notas editáveis com localStorage, filtros, export .md, troca de turma, tablists com teclado e ARIA, layout mobile);
- os dados vêm só da API; nada inventado;
- elementos que a usuária removeu em 2026-12-08 não voltam (cards de categoria, anel de distribuição, card de Faltas em Notas, legenda e filtro de dias, barra e contadores de Faltas);
- os testes Playwright continuam passando.

## Direction contract

THESIS: O dashboard é o boletim do módulo: uma edição de jornal acadêmico impressa para uma única leitora, em que cada aba abre como uma matéria e os números da estudante são as manchetes. Recusa o painel SaaS de cards e métricas e também o caderno quadriculado anterior.

OWN-WORLD: Papel creme de jornal, tinta quase preta e um só acento quente, o âmbar de marca-texto, para agora, seleção, foco e o que a estudante editou. Vermelho só para falta e risco, sempre com letra ou texto. Bodoni Moda, Didone de contraste alto com eixo óptico, nos títulos e nos números grandes; Schibsted Grotesk, desenhada para uma casa de jornais, no texto e nos dados tabulares. Fios de tinta separam colunas e matérias, nada de card nem sombra. Disciplinas como siglas com quadradinho de cor. No escuro, a edição noturna: papel quase preto, tinta creme, âmbar de lâmpada de sódio.

STORY: Ao abrir uma aba, a estudante lê a manchete da matéria e já sabe o essencial (quanto precisa na prova, quantos check-ins ainda tem, o que vem a seguir); o resto da matéria detalha e deixa simular, filtrar e exportar.

FIRST VIEWPORT: Cabeçalho como cabeça de jornal: o nome Adalove em Bodoni Moda, as abas como seções com um fio âmbar que desliza sob a ativa, a régua de semanas e o seletor de turma, fechado por um fio duplo de tinta. Abaixo, a abertura da matéria: um título grande em Bodoni Moda que já é a notícia (no Calendário, o encontro de hoje com sigla, sprint e data embaixo; em Projeto e Ponderadas, a contagem) e uma linha fina. Em Notas, a manchete "Você precisa de 4,90 na prova" com o número em Bodoni Moda pesado; em Faltas, "Ainda dá para faltar N check-ins, ou N dias completos." numa coluna estreita, a % de faltas embaixo dela e a folha de chamada à direita, ocupando a largura; a coluna da manchete tem a altura da folha, com a frase no topo e a % embaixo, alinhadas aos fios da folha.

FORM: Boletim editorial, direção fixada pela usuária. seed: none (pinned): "Boletim editorial: como uma revista ou jornal acadêmico. Papel creme, tinta preta, títulos grandes com fonte serifada de contraste alto, fios tipográficos e um único acento quente. Cada aba abre como uma matéria." Escolhido pela usuária em 2026-12-09, substituindo o mundo "caderno de módulo".

Assinatura: o fio âmbar que desliza entre as seções e a manchete numérica de cada matéria.

Movimento: três momentos, todos só com transform e opacity, abaixo de 300ms, desligados em ações de teclado e reduzidos a opacidade com prefers-reduced-motion: o fio da aba ativa desliza (240ms, ease-in-out); a matéria entra ao trocar de aba (título e corpo, 6–8px, 200ms, ease-out, dois tempos só na primeira exibição); as barras de progresso e a régua de faltas crescem por scaleX na primeira exibição. Sem feedback animado nos números do simulador (mudam com a digitação) e sem animar "Ver tudo" (exigiria animar altura).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
