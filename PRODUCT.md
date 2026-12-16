# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Estudantes do Inteli (primeira usuária: a própria autora, aluna de Engenharia de Software). A pessoa abre o dashboard no notebook e também no celular, entre aulas, para saber o que acontece na semana, o que vale nota, quanto precisa tirar na prova e quantas faltas ainda pode ter.

## Product Purpose

O Adalove CLI busca os dados da plataforma acadêmica Adalove pela API (com a sessão da própria pessoa) e gera um `dashboard.html` estático e único. Hoje são oito abas: Calendário, Projeto, Prova, Ponderadas, Notas, Faltas, Ficha e Turma. O produto dá sucesso quando a estudante deixa de navegar dezenas de cards da Adalove para entender o módulo, e quando nunca é pega de surpresa por nota ou falta.

## Positioning

É uma ferramenta pessoal, feita por uma estudante para o próprio módulo, que lê os dados reais da Adalove. Ela organiza tudo no vocabulário do Inteli: módulo, 10 semanas, 5 sprints (Planning → Review), encontros com 3 chamadas (check-ins), ponderadas, artefatos, Prova do Módulo e participação A–E.

## Operating Context

- **Geração:** roda localmente (`adalove` → Abrir Dashboard).
- **Arquivo:** um único HTML autocontido, com CSS e JS embutidos e sem fontes embutidas: usa a fonte do sistema (SF no Mac e no iPhone).
- **Leitura:** no navegador, no notebook e no celular, nos temas claro e escuro (segue `prefers-color-scheme`).
- **Exportação:** cada aba exporta Markdown para levar ao Notion, Obsidian etc.

## Capabilities and Constraints

- Os dados vêm da API da Adalove que o projeto já usa. A única outra entrada é a aba Ficha: um snapshot da "Ficha do aluno" (o `FICHA_PAYLOAD`) que a usuária salva à mão em `ficha/payload.local.json` (gitignored, dado pessoal). A atualização é manual e a aba mostra a data do snapshot (ver `docs/ficha.md`).
- Simulações (nota necessária na prova, participação, notas editadas) ficam no `localStorage` e nunca são enviadas à Adalove.
- Os assets ficam em `adalove/writers/html_assets/` (template.html, style.css, script.js). O writer Python embute tudo.
- Há testes Playwright do dashboard em `tests/`. O layout e as funções de Notas e Faltas foram definidos com a usuária em 2026-12-08.
- Terminologia confirmada: "check-in" é uma chamada (período) de um encontro.

## Brand Commitments

- Tom visual escolhido pela usuária em 2026-12-09: "Adalove, à la apple.com", o dashboard como se fosse uma página da Apple seguindo o design system dela. O fundo é branco (preto no escuro) com os neutros do sistema, e o azul do sistema é o único acento; o vermelho fica para falta e risco. O conteúdo fica num plano só, sem cartões, e a navegação é uma cápsula de vidro neutra. Ela achou o fundo pólen "brega" e pediu para tirá-lo; antes disso vieram o "Pólen" (com e sem cartões), o "boletim editorial" e o "caderno de módulo". Em Notas, total acumulado e média ficam numa linha pequena ("Total acumulado | Até o momento"). Ela quer manter a régua de semanas e o Resumo do módulo geométrico.
- Nada de branding de terceiros (gradesinteli é só inspiração de funcionalidade, sem licença para código ou visual).

## Evidence on Hand

Os dados reais de uma turma estão embutidos em `output/2026-2B-T17/dashboard.html`. Não há logos, fotos nem ilustrações próprias do produto. Não inventar depoimentos, números de uso nem afirmações institucionais do Inteli.

## Product Principles

- O agora primeiro: o que importa nesta semana vem antes do histórico. *(inferido da crítica de 2026-12-08)*
- Direto e mínimo: a usuária pediu várias vezes para remover textos, legendas e contadores extras.
- Os números da estudante, na linguagem da estudante: check-ins, dias completos, "quanto preciso na prova".
- Honestidade com os dados: quando o cálculo local diverge da API, mostrar os dois.

## Accessibility & Inclusion

Contraste AA, cor nunca como único sinal (P/F com letra), navegação por teclado nas abas e tabelas, e respeito a `prefers-reduced-motion`. *(padrão adotado no projeto; nenhum requisito específico foi informado pela usuária)*
