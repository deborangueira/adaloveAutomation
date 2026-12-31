# Product

<!-- impeccable:product-schema 1 -->

Neste documento, defino para quem o Adalove CLI existe, o que ele promete e quais compromissos orientam as minhas decisões de produto e de design. Ele é lido tanto por pessoas quanto pela ferramenta *impeccable*, razão pela qual mantenho os cabeçalhos do esquema dela; a descrição técnica do sistema está em [`docs/architecture/architecture.md`](docs/architecture/architecture.md), e o sistema visual, em [`DESIGN.md`](DESIGN.md).

## Platform

web

## Users

Estudantes do Inteli, sendo eu, aluna de Engenharia de Software, a primeira usuária. Abro o dashboard no notebook e também no celular, entre uma aula e outra, para saber o que acontece na semana, o que vale nota, quanto preciso tirar na prova e quantas faltas ainda posso ter, e é esse mesmo uso que imagino para os outros alunos.

## Product Purpose

O Adalove CLI busca os dados da plataforma acadêmica Adalove pela API, com a sessão de quem o usa, e gera um `dashboard.html` estático e único, hoje com sete abas: Calendário, Projeto, Prova, Ponderadas, Notas, Faltas e Turma. Considero que o produto cumpre seu papel quando deixo de navegar por dezenas de cards da Adalove para entender o módulo e quando nunca sou pega de surpresa por uma nota ou por uma falta.

## Positioning

É uma ferramenta pessoal, que fiz para o meu próprio módulo, que lê os dados reais da Adalove e os organiza no vocabulário do Inteli: módulo de 10 semanas, 5 sprints (de Planning a Review), encontros com 3 chamadas (check-ins), ponderadas, artefatos, Prova do Módulo e participação de A a E.

## Operating Context

- **Geração:** roda localmente (`adalove` → Abrir Dashboard, ou `adalove serve` pelo navegador).
- **Arquivo:** um único HTML autocontido, com CSS e JavaScript embutidos e sem fontes embutidas, porque usa a fonte do sistema (SF no Mac e no iPhone).
- **Leitura:** no navegador, no notebook e no celular, nos temas claro e escuro, que seguem `prefers-color-scheme`.
- **Exportação:** cada aba exporta Markdown para levar ao Notion, ao Obsidian e a ferramentas semelhantes.

## Capabilities and Constraints

Os dados vêm exclusivamente da API da Adalove que o projeto já usa, sem upload nem qualquer outra entrada de dados. As simulações (nota necessária na prova, participação e notas editadas) ficam no `localStorage` do navegador e nunca são enviadas à Adalove. Os assets do dashboard ficam em `adalove/writers/html_assets/` (`template.html`, `style.css` e `script.js`), e o writer Python embute tudo num arquivo só.

Há testes Playwright do dashboard em `tests/`. Defini o layout e as funções de Notas e Faltas em 2026-12-08 e fixei a terminologia: "check-in" é uma chamada, isto é, um período de um encontro. As regras de cálculo correspondentes estão em [`docs/identificacao-e-exportacao.md`](docs/identificacao-e-exportacao.md).

## Brand Commitments

Escolhi o tom visual em 2026-12-09: "Adalove, à la apple.com", o dashboard como se fosse uma página da Apple seguindo o design system dela. O fundo é branco (preto no modo escuro), com os neutros do sistema, e o azul do sistema é o único acento, enquanto o vermelho fica reservado para falta e risco; o conteúdo fica num plano só, sem cartões, e a navegação é uma cápsula de vidro neutra. Achei o fundo pólen brega e o tirei, depois de já ter passado pelo "Pólen" (com e sem cartões), pelo "boletim editorial" e pelo "caderno de módulo" (ver [`docs/historico.md`](docs/historico.md)). Em Notas, o total acumulado e a média ficam numa linha pequena ("Total acumulado | Até o momento"), e quero manter a régua de semanas e o Resumo do módulo geométrico, que são a assinatura do dashboard.

Nada de identidade visual de terceiros: o gradesinteli é apenas inspiração de funcionalidade, sem licença para reaproveitar código ou visual.

## Evidence on Hand

Os dados reais de uma turma estão embutidos em `output/2026-2B-T17/dashboard.html`, um arquivo local que não é versionado. Não há logos, fotos nem ilustrações próprias do produto, e não se devem inventar depoimentos, números de uso nem afirmações institucionais do Inteli.

## Product Principles

- **O agora primeiro:** o que importa nesta semana vem antes do histórico. *(inferido da crítica de 2026-12-08)*
- **Direto e mínimo:** pedi várias vezes para remover textos, legendas e contadores extras.
- **Os números do aluno, na linguagem do aluno:** check-ins, dias completos, "quanto preciso na prova".
- **Honestidade com os dados:** quando o cálculo local diverge da API, mostrar os dois.

## Accessibility & Inclusion

Contraste AA, cor nunca como único sinal (P e F sempre com letra), navegação por teclado nas abas e nas tabelas e respeito a `prefers-reduced-motion`. *(Padrão adotado no projeto; não defini nenhum requisito específico além desses.)*

Em resumo, o Adalove CLI é uma ferramenta pessoal e local, que transforma os dados reais da Adalove num dashboard único, no vocabulário do Inteli, com o visual "à la apple.com" que escolhi, e que se guia por quatro princípios: o agora primeiro, o mínimo necessário, a linguagem do aluno e a honestidade com os dados.
