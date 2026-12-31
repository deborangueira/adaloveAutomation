# Documentação do Adalove CLI

## Introdução

Criei o Adalove CLI por uma necessidade pessoal, como aluna de Engenharia de Software do Inteli: eu queria enxergar de uma vez o que a plataforma acadêmica Adalove espalha por dezenas de cards, de modo que o planejamento de estudos, a preparação para a prova e o acompanhamento de notas e faltas deixassem de depender de cópia manual. Com o tempo, aquilo que começou como um script para reunir materiais de prova tornou-se uma ferramenta completa, que busca os dados do módulo diretamente na API da Adalove, com a minha própria sessão, e os apresenta num dashboard HTML único, num menu de terminal e num pequeno servidor local.

Esta pasta reúne a documentação técnica e de produto do projeto. Organizei-a para que cada assunto tenha um único documento canônico, de modo que uma informação, quando precisar ser corrigida, seja corrigida num lugar só; os demais documentos apontam para ele em vez de repeti-lo. Este arquivo funciona como ponto de entrada: explica o que existe, em que ordem convém ler e quais convenções os textos seguem.

## Mapa da documentação

Agrupei os documentos pela pergunta que cada um responde. A tabela abaixo serve de índice, e a seção seguinte sugere um percurso de leitura.

| Documento | Pergunta que responde | Situação |
|---|---|---|
| [`../README.md`](../README.md) | O que é o projeto, como funciona por dentro, como se instala e como se usa? | Vigente |
| [`architecture/architecture.md`](architecture/architecture.md) | Como o código está organizado, como os dados fluem e por que tomei as decisões técnicas? | Vigente (canônico de arquitetura) |
| [`identificacao-e-exportacao.md`](identificacao-e-exportacao.md) | Como cada atividade é reconhecida no JSON da Adalove, como notas e faltas são calculadas e o que cada exportação em Markdown contém? | Vigente (canônico de dados e regras) |
| [`../PRODUCT.md`](../PRODUCT.md) | Para quem é o produto, o que ele promete e quais compromissos de marca e de princípio orientam as decisões? | Vigente (lido também pela ferramenta *impeccable*) |
| [`../DESIGN.md`](../DESIGN.md) | Qual é o sistema visual do dashboard: cores, tipografia, componentes e movimento? | Vigente (canônico de design visual) |
| [`historico.md`](historico.md) | Como o projeto chegou até aqui e quais decisões antigas ainda explicam o código atual? | Registro histórico |
| [`architecture/browser-extension.md`](architecture/browser-extension.md) | Como seria levar o produto a qualquer aluno como extensão de navegador, sem servidor? | Proposta, nada implementado |
| [`stories/`](stories/) | Qual trabalho de desenvolvimento está em andamento e com quais critérios de aceite? | Vivo (fluxo de stories do AIOX) |
| [`../AGENTS.md`](../AGENTS.md) | Quais instruções os agentes de IA (Codex e afins) devem seguir neste repositório? | Instruções para agentes |

## Percurso de leitura sugerido

Para quem chega ao projeto pela primeira vez, o melhor começo é o [`README.md`](../README.md) da raiz, que explica o funcionamento, a instalação e os comandos, seguido do [`PRODUCT.md`](../PRODUCT.md), em que deixo claro para quem a ferramenta existe e o que ela se recusa a ser. Para alterar o código, o caminho passa pelo [`architecture.md`](architecture/architecture.md), que descreve as camadas, os fluxos e a regra de dependência que precisa ser respeitada, e pelo [`identificacao-e-exportacao.md`](identificacao-e-exportacao.md), que reúne as regras de negócio por trás dos números do dashboard; sem esse segundo documento, valores como `type == 21` ou `gradeWeight > 0`, espalhados pelo código, pareceriam arbitrários, embora sejam o resultado de uma investigação empírica que fiz com cuidado. Antes de qualquer mudança visual, por fim, convém ler o [`DESIGN.md`](../DESIGN.md), porque várias escolhas ali foram feitas e refeitas por mim e não deveriam ser revertidas sem conversa.

O [`historico.md`](historico.md) e a proposta de [extensão de navegador](architecture/browser-extension.md) são leituras de contexto: o primeiro explica de onde vieram nomes e estruturas que hoje podem parecer estranhos, e o segundo descreve um caminho futuro que ainda depende de verificações e de decisões minhas.

## Convenções dos textos

Toda a documentação está escrita em português do Brasil e em primeira pessoa do singular, a minha, como autora do projeto; as instruções de instalação, de uso e de configuração, por sua vez, são impessoais, sem se dirigir ao leitor. Identificadores, comandos, nomes de arquivos e de campos da API permanecem no original, para que possam ser buscados no código sem tradução.

Procuro explicar não apenas o que o sistema faz, mas como e por que faz, inclusive quais alternativas descartei. Quando não registrei a justificativa de uma decisão, digo isso explicitamente, em vez de supor um motivo depois do fato. Do mesmo modo, as afirmações que dependem do comportamento da Adalove e que ainda não confirmei aparecem marcadas como suposições, já que a API usada é interna e não documentada.

## Resumo

Esta pasta é o ponto de partida da documentação. O README da raiz apresenta o funcionamento e o uso, o `architecture.md` concentra a arquitetura e as decisões técnicas, o `identificacao-e-exportacao.md` concentra as regras de dados, os cálculos e as exportações, o `DESIGN.md` concentra o design visual, o `PRODUCT.md` concentra o propósito e os princípios, e o `historico.md` guarda a trajetória do projeto. Cada assunto tem um único dono, e os demais documentos apontam para ele.
