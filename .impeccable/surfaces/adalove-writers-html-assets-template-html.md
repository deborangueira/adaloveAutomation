---
version: 5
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

THESIS: O dashboard é uma página da Apple: branco (preto à noite), neutros do sistema, SF com tracking negativo e muito espaço em branco. O conteúdo fica num único plano, agrupado por espaço, alinhamento e recuo, com cabeçalhos de seção pequenos e sem cartão por bloco; a navegação flutua como camada de vidro neutra. Cada aba tem um destaque, e o resto é texto pequeno. A página recusa o fundo pólen ("brega") e o mosaico de cartões.

OWN-WORLD: Fundos `#ffffff` e `#f5f5f7` (`#000000`, `#1c1c1e` e `#2c2c2e` à noite), labels `#1d1d1f`, `#6e6e73` e `#86868b`, separadores translúcidos e nenhuma textura. Um só acento, o azul do sistema (`#0066cc` como texto, `#0071e3` como preenchimento e `#2997ff` à noite), para seleção, foco, link, a semana atual e o hoje. Vermelho do sistema na forma legível (`#d70015` / `#ff453a`) só para falta e risco. As cores das disciplinas ficam.

STORY: Ao abrir uma aba, a estudante vê direto o que importa: a nota necessária na prova ao lado do acumulado e da média, quantos check-ins ainda pode faltar e o encontro de hoje. O resto é consulta, simulação, filtro e export.

FIRST VIEWPORT: Nome Adalove à esquerda e, ao centro, a cápsula de vidro com as sete abas; a ativa fica numa pílula clara. À direita, a régua de semanas e o seletor de turma. O papel se dissolve sob a barra. Em Notas aparece "4,90" em destaque sob "Nota necessária na Prova do Módulo · sex 11 dez" e, logo abaixo, a linha pequena "Total acumulado 4,37 / 5,80 | Até o momento 7,53"; em Faltas, a frase "Ainda dá para faltar 12 check-ins, ou 4 dias completos.", "11% de faltas" com a régua de 0 a 20% e a Simulação de faltas; no Calendário, Hoje e o Resumo ao lado dos sprints em lista com separadores recuados.

FORM: "Adalove, à la apple.com", direção fixada pela usuária. seed: none (pinned): "agora faz como se fosse um site da apple seguindo seu design system. pode tirar a cor polem do fundo achei brega. ajeita a hierarquia de informacao da página de notas [...] eu quero que isso seja simples e pequeno só com total acumulado | até o momento". Pedido de 2026-12-09.

Assinatura: a régua de semanas no cabeçalho e o Resumo do módulo com barras de composição retangulares e geométricas, as duas formas que a usuária pediu para manter. As barras agora têm separadores de papel entre as cores, como nos gráficos da Apple.

Movimento: só transform e opacity, abaixo de 300ms, desligados depois de qualquer tecla e reduzidos a opacidade com prefers-reduced-motion. A pílula da aba ativa desliza por recorte clip-path (260ms, ease-in-out, interrompível a partir do valor na tela); o conteúdo entra só na primeira abertura de cada aba (6–8px, 200ms); as barras se revelam por clip-path na primeira exibição de Notas e Faltas. A pressão é scale(0.97) a 120ms, no pointer-down.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
