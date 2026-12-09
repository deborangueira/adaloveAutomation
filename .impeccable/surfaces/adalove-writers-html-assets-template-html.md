---
version: 4
slug: "adalove-writers-html-assets-template-html"
primary_target: "adalove/writers/html_assets/template.html"
related_targets: ["adalove/writers/html_assets/style.css","adalove/writers/html_assets/script.js"]
---

# Surface: dashboard do Adalove CLI (todas as abas)

Modo: Operate. Público: a estudante do Inteli acompanhando o próprio módulo, no notebook e no celular, todo dia. Tarefa: saber o que acontece na semana, quanto precisa na prova e quantos check-ins ainda pode faltar. Restrições:
- toda funcionalidade, cálculo e conteúdo se mantêm (simulador, notas editáveis com localStorage, filtros, export .md, troca de turma, tablists com teclado e ARIA, layout mobile);
- os dados vêm só da API; nada inventado;
- elementos que a usuária removeu em 2026-12-08 não voltam (cards de categoria, anel de distribuição, card de Faltas em Notas, legenda e filtro de dias, barra e contadores de Faltas);
- em 2026-12-09 ela também tirou os títulos grandes de abertura de cada aba, as frases-conclusão ("em 2 dias · acima de 7 na prova" e afins) e a maior parte das linhas divisórias;
- na mesma data, pediu o visual de uma interface da própria Apple, sem o excesso de cartões (direção estudada na HIG);
- os testes Playwright continuam passando.

## Direction contract

THESIS: O dashboard é uma interface da Apple impressa em papel pólen. O conteúdo fica num único plano, agrupado por espaço, alinhamento e recuo, com cabeçalhos de seção pequenos; não há cartão por bloco. A navegação flutua acima como camada funcional de vidro. A página recusa o mosaico de cartões da versão Pólen anterior, que dava "cara de IA", e também a página editorial (títulos grandes, fios, frases que concluem).

OWN-WORLD: O fundo primário é o papel pólen com grão em SVG. Há um fundo secundário só para a única superfície agrupada (o Simulador) e um terciário para campos e para a pílula da aba ativa. Labels em quatro níveis de tinta, separadores translúcidos, a tipografia do sistema pelos estilos de texto da HIG, sem pesos leves. Um só acento quente, âmbar: agora, seleção, foco, edição e o fundo da ação primária. Vermelho só para falta e risco. O vidro aparece só na navegação. No escuro, o mesmo papel sob luz quente.

STORY: Ao abrir uma aba, a estudante vê direto o que importa: a nota necessária na prova ao lado do acumulado e da média, quantos check-ins ainda pode faltar e o encontro de hoje. O resto é consulta, simulação, filtro e export.

FIRST VIEWPORT: Nome Adalove à esquerda e, ao centro, a cápsula de vidro com as sete abas; a ativa fica numa pílula clara. À direita, a régua de semanas e o seletor de turma. O papel se dissolve sob a barra. Em Notas aparece uma fileira de três números sem moldura ("4,90", "4,37 / 5,80 avaliados", "7,53"); em Faltas, "12 check-ins" e "11%" com a régua; no Calendário, Hoje e o Resumo ao lado dos sprints em lista com separadores recuados.

FORM: "Pólen, à la Apple", direção fixada pela usuária. seed: none (pinned): "Agora eu quero que você aplique mais a user interface da Apple. Pense que esse aqui é um site da Apple [...] especialmente para tirar a aparência de IA, porque você usou muito a ideia de cards nas telas." Pedido de 2026-12-09, que refina o "Pólen" do mesmo dia.

Assinatura: a régua de semanas no cabeçalho e o Resumo do módulo com barras de composição retangulares e geométricas, as duas formas que a usuária pediu para manter. As barras agora têm separadores de papel entre as cores, como nos gráficos da Apple.

Movimento: só transform e opacity, abaixo de 300ms, desligados depois de qualquer tecla e reduzidos a opacidade com prefers-reduced-motion. A pílula da aba ativa desliza por recorte clip-path (260ms, ease-in-out, interrompível a partir do valor na tela); o conteúdo entra só na primeira abertura de cada aba (6–8px, 200ms); as barras se revelam por clip-path na primeira exibição de Notas e Faltas. A pressão é scale(0.97) a 120ms, no pointer-down.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
