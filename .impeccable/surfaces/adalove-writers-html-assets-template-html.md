---
version: 3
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
- os testes Playwright continuam passando.

## Direction contract

THESIS: O dashboard é uma app da Apple impressa em papel pólen: calmo, direto, com a hierarquia feita de peso, tamanho e espaço. Cada aba começa no conteúdo, sem manchete; os números que importam aparecem como número grande com rótulo curto, no jeito dos widgets. Recusa a página editorial anterior (títulos grandes, fios, frases que concluem pela leitora).

OWN-WORLD: Fundo em papel pólen (creme-amarelado quente) com um grão quase imperceptível desenhado em SVG; cartões num tom mais claro do mesmo papel, com cantos contínuos e uma sombra mínima. Tipografia do sistema (SF no Mac e no iPhone), com tracking ajustado ao tamanho e algarismos tabulares. Um só acento quente, âmbar, para agora, seleção, foco e o que a estudante editou; vermelho só para falta e risco, sempre com letra ou texto. Linhas só onde a tabela precisa para ser lida (atividades, folha de chamada), finas. No escuro, o mesmo papel sob uma luz quente.

STORY: Ao abrir uma aba, a estudante vê direto o que importa: a nota necessária na prova, quantos check-ins ainda pode faltar, o encontro de hoje. O resto é consulta, simulação, filtro e export.

FIRST VIEWPORT: Barra translúcida do mesmo papel, com o nome Adalove, as abas com um traço de tinta que desliza sob a ativa, a régua de semanas e o seletor de turma em pílula. Abaixo, direto os cartões da aba: em Notas, "4,90" grande sob "Nota necessária na Prova do Módulo · sex 11 dez"; em Faltas, "12 check-ins" sob "Ainda dá para faltar", com "ou 4 dias completos" embaixo; no Calendário, o cartão Hoje e o Resumo do módulo ao lado dos cartões de sprint.

FORM: Pólen, direção fixada pela usuária. seed: none (pinned): "eu quero que você siga uma interface semelhante à da Apple. Eu quero que você traga os elementos que remetem ao papel: a cor do papel pólen, talvez até mesmo a textura. Eu quero isso, mas com a elegância da Apple." Escolhido pela usuária em 2026-12-09, substituindo o "boletim editorial".

Assinatura: a régua de semanas no cabeçalho e o Resumo do módulo com barras de composição retangulares e geométricas, as duas formas que a usuária pediu para manter.

Movimento: três momentos, só transform e opacity, abaixo de 300ms, desligados depois de qualquer tecla e reduzidos a opacidade com prefers-reduced-motion: o traço da aba ativa desliza (260ms, ease-in-out); o conteúdo entra ao trocar de aba (6–8px, 200ms, curva de assentamento sem bounce); as barras crescem por scaleX na primeira exibição de Notas e Faltas. Pressão em scale(0.97) a 120ms.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
