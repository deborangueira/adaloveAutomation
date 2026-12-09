---
version: 1
slug: "adalove-writers-html-assets-template-html"
primary_target: "adalove/writers/html_assets/template.html"
related_targets: ["adalove/writers/html_assets/style.css","adalove/writers/html_assets/script.js"]
---

# Surface: dashboard do Adalove CLI (todas as abas)

Modo: Operate. Público: a estudante do Inteli acompanhando o próprio módulo, no notebook e no celular. Tarefa: saber o que acontece na semana, quanto precisa na prova e quantos check-ins ainda pode faltar. Restrições:
- só o visual muda nas abas Calendário, Projeto, Prova, Ponderadas e Turma;
- Notas e Faltas podem ser repensadas;
- os dados vêm só da API;
- os testes Playwright continuam passando.

## Direction contract

THESIS: O dashboard é o caderno de módulo da estudante: uma folha quadriculada de engenharia escrita à caneta, não um painel SaaS de cards. Recusa a grade de cards brancos com label em caixa alta, o índigo de template, os gradientes e as faixas laterais.

OWN-WORLD: Folha branca-fria (não creme) com quadriculado finíssimo só no fundo da página. Tinta azul-preta para o texto, caneta azul esferográfica como o único acento ("agora", seleção, foco) e caneta vermelha só para falta e risco. Disciplinas como siglas escritas (PROG, UX, NEG, LID, MAT) com um quadradinho de cor pequeno ao lado, nunca faixa nem pílula. Separação por régua fina (hairline) e espaço, não por card com sombra. Overpass para tudo, com Overpass Mono só para datas, notas, pesos, horas e check-ins (dado e medida). Títulos em caixa normal com peso. No escuro, a mesma folha à noite: fundo grafite, tinta clara, azul e vermelho dessaturados.

STORY: Ao abrir, a estudante lê o módulo como lê o próprio caderno: a semana, o que vale nota e o que está em risco. Em Notas, entende numa frase quanto precisa na prova e simula. Em Faltas, vê a folha de chamada e quanto ainda pode faltar.

FIRST VIEWPORT: O cabeçalho é uma linha de caderno: as abas como texto sublinhado à caneta azul na ativa, o "Semana 9 de 10" como régua de 10 tiques e o seletor de turma curto. Abaixo, o conteúdo da aba direto sobre a folha. Em Notas, a primeira linha é a frase "Você precisa de 4,90 na prova" em tamanho de manchete, com os números em mono. Em Faltas, a frase "Ainda dá para faltar 12 check-ins, ou 4 dias completos" e a folha de chamada P/F à direita, em tinta, com só o F em vermelho.

FORM: Folha de caderno técnico (engineering pad), direção fixada pela usuária. seed: none (pinned): "Caderno de módulo", escolhido pela usuária em 2026-12-08 com a descrição "fundo de papel, texto quase preto, uma cor para o agora, vermelho só para falta/risco, disciplinas como siglas, tipografia de caderno técnico". Experiência da primeira superfície também fixada pela usuária: "Só o visual" para Calendário, Projeto, Prova, Ponderadas e Turma (sem mudar organização nem comportamento), e "Pode repensar também" para Notas e Faltas, onde ela encomendou as correções F4/F5 (manchete com a nota necessária e a data da prova) e F6/F14/F18 (frase de check-ins, régua 0–20%, folha de chamada só com F em vermelho) da crítica de 2026-12-08.

Assinatura: o "F" de caneta vermelha na folha de chamada e a régua de semanas com o tique de hoje.

Movimento: só transições de estado de 150–200ms, sem entrada coreografada.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
