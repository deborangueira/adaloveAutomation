# Identificação de atividades e exportações do dashboard

## Como as atividades são identificadas e classificadas

Depois da autenticação, todos os dados vêm de uma única requisição HTTP a um endpoint REST da API (`apiv2.inteli.edu.br/.../userdata`), que devolve um JSON puro contendo, no campo `activities`, uma lista única com todas as atividades do módulo (aulas, autoestudos, ponderadas, artefatos de projeto, encontros), tudo misturado, sem nenhum campo que diga explicitamente "isso é uma ponderada" ou "isso é um encontro".

Por isso surgiu a necessidade de procurar, entre os campos brutos que cada atividade traz, um identificador confiável que separe os tipos entre si. Encontrei esse identificador no campo numérico `type`, mas ele vem sem rótulo nenhum e precisei criar critérios que fossem confiáveis o suficiente para categorizar as atividades corretamente.

A confiança no output vem, portanto, de uma descoberta empírica que uniu evidências de vários lugares: a legenda dos próprios cards evidenciou o `type 11` (todo card com "Autoestudo" no título era sempre desse tipo), e o badge "Atividade ponderada: X pontos" que a interface mostra pra cada nota evidenciou o `gradeWeight` como critério complementar para separar os autoestudos ponderados dos não ponderados. Além disso, a presença de datas foi o diferencial que separou os cards de encontro de todos os outros, sendo eles identificados com `type 1` ou `type 2`. Os artefatos de projeto, por sua vez, foram identificados pelo `type 21` — o único valor que aparece exclusivamente nas semanas pares do módulo, exatamente a cadência das entregas de sprint.

Cruzando essas pistas, cheguei aos cinco valores abaixo.

| Identificação | Classificação | Utilizado em |
|---|---|---|
| `type == 1` | Encontro de **projeto** | Dashboard (aba Calendário) |
| `type == 2` | Encontro de **instrução** | Dashboard (abas Calendário e Prova, seção Instruções agrupada por sprint) |
| `type == 11` e `gradeWeight > 0` | **Ponderadas** | Dashboard (abas Ponderadas e Calendário), `adalove fetch` (marca "(Ponderada)" nos resultados) e Progresso |
| `type == 11` e `gradeWeight <= 0` | **Autoestudo** | Dashboard (aba Prova, seção Autoestudo) e Progresso |
| `type == 21` | **Artefato de projeto** | Dashboard (abas Projeto e Calendário, linha/coluna de Artefatos) |

Qualquer alteração não documentada que a Adalove fizer nesses valores pode quebrar essa classificação sem aviso e gerar outputs incorretos. Por isso, no caso de inconsistência, sugiro fazer a checagem desses identificadores.

### Notas e Faltas

As abas **Notas** e **Faltas** usam campos da mesma resposta `/userdata` (nenhuma requisição extra):

| Campo | Significado | Utilizado em |
|---|---|---|
| `gradeWeight > 0` | Atividade avaliativa (qualquer `type`) | Aba Notas |
| `gradeResult` | Nota; `"-1.0"` = ainda sem nota ("Pendente") | Aba Notas |
| `attendance1/2/3` (encontros `type 1`/`2`) | Presença por período: `10` presente, `0` falta, `-1` não lançado | Aba Faltas |
| `sectionHoursOne/Two/Three` | Horas de cada período do encontro | Aba Faltas (horas faltadas) |
| `absenceAllowance*`, `absencePeriod`, `ticketNumber` | Abono de falta | Aba Faltas (marcação "Abono") |
| `sectionHideGrades` / `sectionHideAttendance` | Turma oculta notas/frequência | Abas mostram só um aviso |
| `studentStatus.evaluationResult` | Média parcial — Σ peso × nota ÷ peso total do módulo | Resumo da aba Notas |
| `studentStatus.doneEvaluationResult` | Média do avaliado — Σ peso × nota ÷ peso já avaliado | Resumo da aba Notas |
| `studentStatus.absencesPercentage` | Percentual de faltas (limite: 20%) | Resumo da aba Faltas |

As duas fórmulas de média foram conferidas contra uma resposta real da API. `studentStatus.absencesCount` não é exibido: a unidade dele não foi confirmada.

#### Projeção da nota final e faltas restantes

As fórmulas abaixo são inspiradas no projeto open source [gradesinteli](https://github.com/henriquegpb/gradesinteli) e foram reimplementadas aqui (`adalove/report/projection.py`, espelhada em `html_assets/script.js` para o simulador). Todos os insumos vêm dos campos acima, já presentes na resposta `/userdata`: nenhum upload, importação de arquivo ou requisição extra.

**Escala.** Na resposta real (2026-2B-T17) os `gradeWeight` somam **100** e `gradeResult` vai de 0 a 10; `evaluationResult` (4,37) bate com Σ peso × nota ÷ 100 e `doneEvaluationResult` (7,53) com Σ peso × nota ÷ 58 (peso já avaliado). Por isso toda média da projeção divide pelo peso total, em vez de supor que ele é 1, 10 ou 100 — meta, médias e nota da prova ficam sempre em 0..10, na mesma escala da API.

**Prova.** É o grupo "Prova" da aba Notas: encontros (`type 1`/`2`) com `gradeWeight > 0`. Na resposta real o único é o card "Prova do Módulo" (20 pontos).

**Organização da aba Notas.** Duas colunas (a lateral desce para baixo em telas estreitas):

- **Total acumulado** — Σ peso × nota ÷ peso total do módulo, em pontos de 0 a 10 (o mesmo valor de `evaluationResult`), com o sufixo "/ X avaliados" = 10 × peso já avaliado ÷ peso total; e **Média até o momento** — Σ peso × nota ÷ peso já avaliado.
- **Um card por categoria** (Ponderadas, Artefatos, Outras, Prova — só as que têm peso), com o **acumulado** da categoria (mesmo denominador do total, então os cards somam o total) e a média **até o momento** dela.
- **Distribuição do peso** do módulo por categoria e **progresso por categoria** (pontos de peso já avaliados ÷ total da categoria).
- **Simulação da nota final** (abaixo).
- Na lateral, a **tabela de atividades avaliativas**, ordenável pelo cabeçalho (semana, tipo, atividade, peso, nota — sem nota fica sempre no fim) e filtrável por categoria e por com/sem nota.

**Notas editadas.** A nota de cada linha da tabela é editável (0 a 10, vírgula ou ponto; ↑/↓ mudam 0,1; valor inválido fica marcado e não é aplicado). É uma hipótese local: nunca vai para a Adalove, fica no `localStorage` (`adalove:notas-editadas:<turma>`, por id da atividade — o `studentActivityUuid`, ou semana + título se ele vier vazio) e é marcada como "Simulada · original: …", com botão de desfazer por linha e "Descartar edições" geral. Cards, progresso e simulador recalculam com as notas efetivas (as reais com as edições por cima); editar a nota da prova faz ela contar como feita. Edições de atividades que não existem mais são descartadas ao abrir. O export `notas.md` usa só as notas reais.

**Nota necessária na prova** (aba Notas, painel "Simulação da nota final"):

- Itens com nota usam a nota. Itens sem nota (fora a prova) usam uma nota assumida: no modo padrão, **manter a média até o momento** (Σ peso × nota ÷ Σ peso do que já tem nota; 7 se ainda não houver nenhuma); no modo alternativo, uma nota por categoria (Ponderadas, Artefatos de projeto, Outras).
- Participação (A–E) multiplica a média final: A ×1,05, B ×1,00, C ×0,95, D ×0,90, E ×0,85. A meta efetiva é meta ÷ multiplicador (padrão: meta 7, participação B).
- necessária = (meta efetiva × peso total − Σ peso × nota usada dos demais itens) ÷ peso da prova, exibida entre 0 e 10. Status: abaixo de 0 → **folga**; acima de 10 → **impossível**; acima de 7 → **exigente**; senão **alcançável**.
- Se a prova já tem nota, não há "necessária": a média final usa a nota real.
- Média final projetada = Σ peso × nota usada ÷ peso total (a prova com a necessária limitada a 0..10, ou a real), também mostrada já multiplicada pela participação.

No dashboard, meta, participação, modo e notas assumidas são ajustáveis e recalculados ao vivo; as escolhas ficam no `localStorage` do navegador, por turma. O export `notas.md` traz a projeção com os valores padrão. A métrica "nota necessária" do menu **Progresso** (`dashboard_metrics.py`) é o mesmo cálculo no modo padrão, mas supondo a prova fixa em 20% do módulo.

**Aba Faltas** — um painel principal e a presença por dia. Um **check-in** é uma chamada: um período (`attendance1/2/3`) de um encontro.

- **Check-ins restantes:** o saldo abaixo (de `budget`) em número grande — com pesos diferentes, uma opção por peso ("5 de 1h · ou · 2 de 2h") — e, abaixo, um bloco por **dia completo** que ainda dá para faltar, dividido nas chamadas do encontro na proporção das horas (os check-ins que sobram, com peso uniforme, aparecem como um dia parcial). A legenda diz "ou 4 dias completos" (ou "equivale a 1 dia completo" com pesos diferentes, para não encadear dois "ou").
- **% de faltas:** medidor semicircular de 0 a 25% com a marca dos 20% e o trecho acima do limite tingido; a cor muda perto (≥ 15%) e no limite. Usa `absencesPercentage` da API (o percentual calculado pelas chamadas só aparece se a API não mandar o valor, ou como aviso de divergência). O SVG tem `role="img"` e `aria-label` com o valor e o limite.
- **Lateral "Presença por dia":** calendário com uma linha por semana (segunda a sexta; sábado/domingo só se houver encontro) e, em cada dia, a data e uma marca por chamada — P presente, F falta, – não lançado/futuro (cor + letra + `aria-label`/tooltip com período e horas). Dias com falta destacados, hoje com contorno e `aria-current="date"`, dias futuros esmaecidos, abono marcado com "A" (detalhes no tooltip); título e disciplina do encontro ficam no tooltip e no texto para leitor de tela. Ao abrir a aba, o calendário rola até a semana de hoje (ou do próximo encontro).

**Check-ins restantes** (saldo de faltas):

- Total = soma das horas de **todas** as chamadas do módulo, inclusive as ainda não lançadas (períodos com 0h não existem na turma). Máximo permitido = ⌊total × 20%⌋; restantes = máximo − horas faltadas (nunca negativo). Conferido na resposta real: 30h faltadas ÷ 276h (46 encontros × 6h) = 10,9%, e a API informa `absencesPercentage` 0,11.
- Se toda chamada tem as mesmas horas (ex.: 2/2/2), o saldo aparece como um número só de **check-ins** (horas ÷ peso, arredondando para baixo). Com pesos diferentes (ex.: 1/1/2), não existe um número único: o saldo vem em horas e o dashboard mostra as alternativas por peso ("12 de 1h **ou** 6 de 2h").
- Sem horas configuradas (`sectionHours*` zerados), cada chamada vale 1.
- **Dias completos** (`budget.remainingFullDays`): um dia completo é faltar todas as chamadas de um encontro. `fullDayHours` = soma de `sectionHours*` dos períodos usados (ex.: 2+2+2 = 6h, ou 1+1+2 = 4h); dias = ⌊horas restantes ÷ `fullDayHours`⌋. Sem horas, ⌊check-ins restantes ÷ nº de períodos por encontro⌋. Na T17: ⌊25h ÷ 6h⌋ = 4 dias.
- **Abono:** uma falta lançada (`attendance = 0`) **conta**, mesmo em encontro com abono. Nenhuma resposta real com abono preenchido foi observada até agora, então não dá pra saber se a Adalove muda o código da presença ao abonar; contar é o lado conservador. Quando há falta em encontro com abono, o dashboard (numa nota curta) e o export mostram também quanto restaria se o abono retirasse essas faltas.
- **Divergência com a API:** o percentual calculado pelas chamadas é comparado com `absencesPercentage` (que vem arredondado a duas casas). Se diferirem além do arredondamento, os dois são exibidos lado a lado, com um aviso, em vez de esconder a diferença.

Alguns campos usados em métricas do Progresso (`Activity.status == 3` para autoestudo "concluído", e a fórmula de nota necessária na prova) seguem a mesma lógica de suposição empírica, mas ainda não foram checados com a mesma profundidade — ver comentários em `adalove/models/dashboard_metrics.py`.

## Exportações do dashboard (botões "Exportar dados")

A opção **Abrir Dashboard** do menu gera um único arquivo `dashboard.html` autocontido (sem dependências externas, funciona offline) e abre ele no navegador. Cada uma das seis abas do dashboard — Calendário, Projeto, Prova, Ponderadas, Notas e Faltas — tem seu próprio botão de exportação, discreto no rodapé da página, que baixa um arquivo `.md` daquela aba. O Markdown é gerado em Python por `adalove/report/markdown.py`, a partir dos mesmos dados que desenham o dashboard (`adalove/report/model.py`), e vai embutido no próprio `dashboard.html` — como o arquivo é aberto localmente, sem servidor, o botão só entrega o texto já pronto. O formato é coberto pelos testes `tests/test_markdown_*.py`, `tests/test_notas_faltas.py` e `tests/test_projection.py`; o layout das abas Notas e Faltas, por `tests/test_notas_layout.py` e `tests/test_faltas_layout.py`.

| Aba | Arquivo baixado | Conteúdo |
|---|---|---|
| **Calendário** | `calendario.md` | Resumo do módulo por semana (ponderadas + composição por disciplina) e o cronograma de encontros por sprint, com a listagem de ponderadas de cada sprint. |
| **Projeto** | `projeto.md` | Todos os artefatos do projeto, organizados por sprint. |
| **Prova** | `prova-<disciplina>.md` | Só a disciplina selecionada no momento na navegação à esquerda da aba (não todas de uma vez) — Instruções por sprint, Autoestudo, Links e Referências a livros. O nome do arquivo muda conforme a disciplina escolhida (ex: `prova-matemática.md`). |
| **Ponderadas** | `ponderadas.md` | Todas as ponderadas por semana, com título, professor, peso e descrição. |
| **Notas** | `notas.md` | Resumo (total acumulado, média até o momento, média parcial, média do avaliado, avaliadas e peso avaliado), projeção da nota final com os valores padrão (nota necessária na prova e média final projetada) e uma tabela por grupo — Prova, Artefatos de projeto, Ponderadas, com o acumulado e a fatia do módulo de cada um — com semana, atividade, peso, nota (ou "Pendente") e professor/disciplina. |
| **Faltas** | `faltas.md` | Resumo (percentual vs. limite de 20%, períodos/horas com falta, encontros com falta e com abono), faltas restantes (em chamadas ou horas, com as alternativas por peso, dias completos, abono e divergência com a API, quando houver) e a tabela de encontros por data, com a presença de cada período e o abono, quando houver. |

A aba **Turma** não tem botão de exportação — ela só mostra, na própria tela, os dados da turma (módulo, orientador(a), grupo, data da sessão) e o mapeamento disciplina → professor(es).
