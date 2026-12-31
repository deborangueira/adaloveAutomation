# Identificação de atividades, regras de cálculo e exportações

> Documento canônico das regras de dados do Adalove CLI: como cada atividade é reconhecida, como notas e faltas são calculadas e o que cada exportação em Markdown contém. A organização em camadas que executa essas regras está em [`architecture/architecture.md`](architecture/architecture.md), e o desenho visual das abas, em [`../DESIGN.md`](../DESIGN.md).

## Introdução

Tudo o que o dashboard mostra vem de uma única resposta da API da Adalove, e essa resposta não diz, em lugar nenhum, o que cada atividade é. Por isso, antes de qualquer gráfico ou simulador, precisei responder a uma pergunta mais básica: como saber, a partir de campos numéricos sem rótulo, se um card é uma ponderada, um autoestudo, um encontro ou um artefato de projeto? Neste documento, registro essa investigação, explico as fórmulas de notas e faltas que construí sobre ela e descrevo o conteúdo de cada arquivo exportado, de modo que quem precise corrigir um número saiba de onde ele vem e quanta confiança merece.

## Como as atividades são identificadas

Depois da autenticação, todos os dados vêm de uma única requisição HTTP a um endpoint REST da API (`apiv2.inteli.edu.br/sections/<uuid>/userdata`), que devolve um JSON contendo, no campo `activities`, uma lista única com todas as atividades do módulo: aulas, autoestudos, ponderadas, artefatos de projeto e encontros, tudo misturado e sem nenhum campo que diga explicitamente "isso é uma ponderada" ou "isso é um encontro".

Por isso surgiu a necessidade de procurar, entre os campos brutos que cada atividade traz, um identificador confiável que separasse os tipos entre si. Encontrei esse identificador no campo numérico `type`, mas ele vem sem rótulo nenhum, e precisei criar critérios que fossem confiáveis o suficiente para categorizar as atividades corretamente.

A confiança no resultado vem, portanto, de uma descoberta empírica que uniu evidências de vários lugares. A legenda dos próprios cards evidenciou o `type 11`, já que todo card com "Autoestudo" no título era sempre desse tipo, e o selo "Atividade ponderada: X pontos", que a interface mostra para cada nota, evidenciou o `gradeWeight` como critério complementar para separar os autoestudos ponderados dos não ponderados. Além disso, a presença de datas foi o diferencial que separou os cards de encontro de todos os outros, identificados como `type 1` ou `type 2`. Os artefatos de projeto, por sua vez, foram identificados pelo `type 21`, o único valor que aparece exclusivamente nas semanas pares do módulo, exatamente a cadência das entregas de sprint. Cruzando essas pistas, cheguei aos cinco critérios abaixo.

| Identificação | Classificação | Onde é usada |
|---|---|---|
| `type == 1` | Encontro de **projeto** | Dashboard (Calendário e Faltas) |
| `type == 2` | Encontro de **instrução** | Dashboard (Calendário, Faltas e Prova, na seção Instruções agrupada por sprint) |
| `type == 11` e `gradeWeight > 0` | **Ponderada** | Dashboard (Ponderadas e Calendário), `adalove fetch` (marca "(Ponderada)") e Progresso |
| `type == 11` e `gradeWeight <= 0` | **Autoestudo** | Dashboard (Prova, na seção Autoestudo) e Progresso |
| `type == 21` | **Artefato de projeto** | Dashboard (Projeto e Calendário) |

Qualquer alteração não documentada que a Adalove fizer nesses valores pode quebrar essa classificação sem aviso e gerar resultados incorretos. Por isso, no caso de inconsistência, sugiro começar pela checagem desses identificadores, que estão concentrados em `adalove/filters/activity.py`.

Defini ainda duas regras complementares que decidem o que entra em cada aba. A aba Prova considera apenas as semanas 1 a 8 (`PROVA_WEEKS`, em `adalove/report/common.py`), porque são essas as semanas cobradas na Prova do Módulo, e atribui cada material à disciplina usando somente o mapeamento de professor para disciplina salvo à mão, para nunca colocar conteúdo na disciplina errada. Nas demais abas, quando um professor não foi mapeado à mão, a disciplina é inferida pelo eixo curricular da atividade (`AXIS_TO_SUBJECT`, em `adalove/config/subjects.py`).

## Campos usados em Notas e Faltas

As abas Notas e Faltas usam campos da mesma resposta `/userdata`, sem nenhuma requisição extra. A tabela resume o significado de cada campo, tal como o entendi a partir das respostas reais.

| Campo | Significado | Onde é usado |
|---|---|---|
| `gradeWeight > 0` | Atividade avaliativa, de qualquer `type` | Notas |
| `gradeResult` | Nota de 0 a 10; `"-1.0"` significa que ainda não há nota ("Pendente") | Notas |
| `attendance1/2/3` (encontros `type 1` e `type 2`) | Presença por período: `10` presente, `0` falta, `-1` não lançado | Faltas |
| `sectionHoursOne/Two/Three` | Horas de cada período do encontro | Faltas (horas faltadas e saldo) |
| `absenceAllowance*`, `absencePeriod`, `ticketNumber` | Abono de falta | Faltas (marca "A" e nota sobre abono) |
| `sectionHideGrades` e `sectionHideAttendance` | A turma oculta notas ou frequência | As abas mostram apenas um aviso |
| `studentStatus.evaluationResult` | Média parcial: Σ peso × nota ÷ peso total do módulo | Notas |
| `studentStatus.doneEvaluationResult` | Média do avaliado: Σ peso × nota ÷ peso já avaliado | Notas |
| `studentStatus.absencesPercentage` | Percentual de faltas (o limite é 20%) | Faltas |

Conferi as duas fórmulas de média contra uma resposta real da API. O campo `studentStatus.absencesCount`, por outro lado, não é exibido, porque não consegui confirmar a unidade dele.

## Regras de cálculo de Notas

Inspirei as fórmulas de projeção no projeto open source [gradesinteli](https://github.com/henriquegpb/gradesinteli) e as reimplementei aqui em `adalove/report/projection.py`, com um espelho em `html_assets/script.js` para que o simulador recalcule ao vivo; os testes em `tests/test_projection.py` garantem que as duas versões dão o mesmo resultado. Todos os insumos vêm dos campos acima, sem upload, importação de arquivo ou requisição extra.

**Escala.** Na resposta real da turma 2026-2B-T17, os `gradeWeight` somam 100 e `gradeResult` vai de 0 a 10; o `evaluationResult` (4,37) bate com Σ peso × nota ÷ 100, e o `doneEvaluationResult` (7,53) com Σ peso × nota ÷ 58, que era o peso já avaliado. Por isso toda média da projeção divide pelo peso total, em vez de supor que ele valha 1, 10 ou 100, e assim meta, médias e nota da prova ficam sempre entre 0 e 10, na mesma escala da API.

**Prova.** A prova é o grupo de encontros (`type 1` ou `type 2`) com `gradeWeight > 0`; na resposta real, o único é o card "Prova do Módulo", com 20 pontos. A data mostrada ao lado da nota necessária vem do calendário, isto é, do encontro cujo título corresponde ao da prova.

**Total acumulado e média até o momento.** O total acumulado é Σ peso × nota ÷ peso total do módulo, em pontos de 0 a 10 (o mesmo valor de `evaluationResult`), acompanhado do teto já disputado, 10 × peso avaliado ÷ peso total; a média até o momento é Σ peso × nota ÷ peso já avaliado. O progresso por categoria (Ponderadas, Artefatos, Outras e Prova, apenas as que têm peso) mostra os pontos já avaliados sobre o total de cada categoria, junto com a fatia que ela representa no módulo.

**Nota necessária na prova.** Os itens que já têm nota usam a nota real, e os que ainda não têm (exceto a prova) usam uma nota assumida: no modo padrão, mantém-se a média até o momento (ou 7, se ainda não houver nenhuma nota), e no modo alternativo informa-se uma nota por categoria. A participação, de A a E, multiplica a média final (A ×1,05, B ×1,00, C ×0,95, D ×0,90, E ×0,85), de modo que a meta efetiva é a meta dividida pelo multiplicador; os valores padrão são meta 7 e participação B. A nota necessária é então (meta efetiva × peso total − Σ peso × nota usada dos demais itens) ÷ peso da prova, e o resultado recebe um status: abaixo de 0 há **folga**, acima de 10 é **impossível**, acima de 7 é **exigente** e, nos demais casos, **alcançável**. Quando a prova já tem nota, não existe "necessária", e o destaque da aba passa a ser a média final projetada, já multiplicada pela participação.

**Notas editadas.** A nota de cada linha da tabela de atividades pode ser editada como hipótese (0 a 10, com vírgula ou ponto; as setas mudam 0,1, e um valor inválido fica marcado e não é aplicado). Essa edição nunca vai para a Adalove: ela fica no `localStorage` do navegador, na chave `adalove:notas-editadas:<turma>`, indexada pelo `studentActivityUuid` (ou por semana e título, quando ele vem vazio), e a linha passa a exibir "Simulada · original: …", com um botão de desfazer por linha e outro para descartar todas as edições. O total, o progresso e o simulador recalculam com as notas efetivas, que são as reais com as edições por cima, e editar a nota da prova faz com que ela conte como realizada; edições de atividades que deixaram de existir são descartadas ao abrir. A tabela pode ser ordenada pelo cabeçalho (com as atividades sem nota sempre no fim) e filtrada por categoria e pela presença de nota.

As escolhas do simulador (meta, participação, modo e notas assumidas) também ficam no `localStorage`, por turma, na chave `adalove:simulador:<turma>`. O arquivo `notas.md` exportado, ao contrário, usa somente as notas reais e a projeção com os valores padrão, porque uma exportação deveria refletir os dados oficiais, e não uma hipótese.

A métrica "nota necessária" do comando **Progresso**, no terminal, é um cálculo mais antigo e mais simples (`adalove/models/dashboard_metrics.py`), equivalente ao modo padrão, mas que supõe a prova fixa em 20% do módulo e a média de aprovação em 7. Essa suposição, assim como a de que `Activity.status == 3` significa autoestudo "concluído", segue a mesma lógica empírica da classificação, mas ainda não foi checada com a mesma profundidade, conforme os comentários daquele arquivo.

## Regras de cálculo de Faltas

Um **check-in** é uma chamada, isto é, um período (`attendance1`, `attendance2` ou `attendance3`) de um encontro; esse é o vocabulário que adotei em todo o dashboard.

**Saldo de faltas.** O total de horas é a soma das horas de todas as chamadas do módulo, inclusive as ainda não lançadas, já que períodos com 0 hora não existem na turma. O máximo permitido é ⌊total × 20%⌋, e o saldo é esse máximo menos as horas já faltadas, nunca negativo. Conferi a conta na resposta real: 30 horas faltadas ÷ 276 horas (46 encontros × 6 horas) dão 10,9%, e a API informa `absencesPercentage` de 0,11.

**Pesos das chamadas.** Quando todas as chamadas têm as mesmas horas (por exemplo, 2/2/2), o saldo aparece como um número só de check-ins (horas ÷ peso, arredondando para baixo). Quando os pesos diferem (por exemplo, 1/1/2), não existe um número único, e o dashboard mostra as alternativas por peso ("5 check-ins de 1h ou 2 de 2h"). Sem horas configuradas (`sectionHours*` zerados), cada chamada vale 1.

**Dias completos.** Um dia completo é faltar todas as chamadas de um encontro. As horas de um dia completo (`fullDayHours`) são a soma de `sectionHours*` dos períodos usados (2+2+2 = 6 horas, ou 1+1+2 = 4 horas), e os dias restantes são ⌊horas restantes ÷ `fullDayHours`⌋; sem horas, são ⌊check-ins restantes ÷ número de períodos por encontro⌋. Na turma T17, ⌊25 h ÷ 6 h⌋ = 4 dias.

**Percentual e régua.** O percentual exibido é o `absencesPercentage` da API, que é o oficial; o percentual calculado pelas chamadas só o substitui quando a API não envia o valor. Os dois são comparados, e, se diferirem além do arredondamento de duas casas da API, o dashboard mostra ambos com um aviso, em vez de esconder a diferença, porque um número que parece certo mas diverge do oficial é mais perigoso do que uma divergência explícita.

**Simulador de faltas.** Informa-se quantos check-ins se pretende usar (com pesos mistos, escolhe-se também de qual peso eles são, sendo o mais leve o padrão), e o simulador mostra quanto sobraria, quantos dias completos isso representa e qual seria o percentual projetado, somando as horas simuladas ao percentual da régua. O valor fica limitado ao que ainda cabe no saldo, é guardado no `localStorage` (`adalove:simulador-faltas:<turma>`) e nunca altera os números reais.

**Abono.** Uma falta lançada (`attendance = 0`) conta, mesmo em encontro com abono. Como até agora não observei nenhuma resposta real com abono preenchido, não há como saber se a Adalove muda o código da presença ao abonar, e por isso escolhi o lado conservador, que é contar a falta. Quando há falta em encontro com abono, o dashboard, numa nota curta, e a exportação mostram também quanto restaria se o abono retirasse essas faltas.

**Folha de chamada.** A lateral da aba mostra a presença por dia num calendário com uma linha por semana (de segunda a sexta, e sábado ou domingo apenas quando há encontro) e uma marca por chamada: P para presente, F para falta e – para não lançado ou futuro, sempre com letra além da cor e com descrição acessível. Dias com abono recebem a marca "A".

## Exportações do dashboard

O dashboard é um único arquivo autocontido, sem dependências externas, que funciona offline. Cada uma de suas seis abas de conteúdo (Calendário, Projeto, Prova, Ponderadas, Notas e Faltas) tem um botão "Exportar dados", no rodapé da página, que baixa um arquivo `.md` daquela aba. Esse Markdown é gerado em Python por `adalove/report/markdown.py`, a partir dos mesmos dados que desenham o dashboard (`adalove/report/model.py`), e vai embutido no próprio HTML; como o arquivo é aberto localmente, sem servidor, o botão apenas entrega um texto que já veio pronto. O formato é coberto pelos testes `tests/test_markdown_*.py`, `tests/test_notas_faltas.py` e `tests/test_projection.py`.

| Aba | Arquivo baixado | Conteúdo |
|---|---|---|
| **Calendário** | `calendario.md` | Resumo do módulo por semana (ponderadas e composição por disciplina) e o cronograma de encontros por sprint, com as ponderadas de cada sprint. |
| **Projeto** | `projeto.md` | Todos os artefatos do projeto, organizados por sprint. |
| **Prova** | `prova-<disciplina>.md` | Apenas a disciplina selecionada no momento (não todas de uma vez), com Instruções por sprint, Autoestudo, Links e Referências a livros; o nome do arquivo acompanha a disciplina escolhida, como em `prova-matemática.md`. |
| **Ponderadas** | `ponderadas.md` | Todas as ponderadas por semana, com título, professor, peso e descrição. |
| **Notas** | `notas.md` | Resumo (total acumulado, média até o momento, média parcial, média do avaliado, atividades avaliadas e peso avaliado), projeção da nota final com os valores padrão e uma tabela por grupo (Prova, Artefatos de projeto, Ponderadas), com semana, atividade, peso, nota ou "Pendente" e professor ou disciplina. |
| **Faltas** | `faltas.md` | Resumo (percentual em relação ao limite de 20%, períodos e horas com falta, encontros com falta e com abono), faltas restantes (em chamadas ou horas, com as alternativas por peso, dias completos e, quando houver, abono e divergência com a API) e a tabela de encontros por data, com a presença de cada período. |

A aba **Turma** não tem exportação, porque apenas mostra, na própria tela, os dados da turma (módulo, orientador ou orientadora, grupo e data da sessão) e o mapeamento de disciplina para professores.

O comando `adalove fetch`, fora do dashboard, gera um Markdown próprio por disciplina, em `output/<turma>/buscar/<disciplina>_semana-<semanas>_<modo>.md`, depois da escolha das semanas, das disciplinas e do modo de conteúdo ("Só link", "Só descrição" ou "Ambos juntos").

## Conclusão

A confiabilidade de todos os números do Adalove CLI depende de uma premissa frágil: a de que os códigos `type` e o campo `gradeWeight` continuem significando o que significam hoje, numa API interna que a Adalove pode mudar sem aviso. Lido com essa fragilidade de três maneiras: concentrando a classificação num único módulo, conferindo as fórmulas de média e de faltas contra respostas reais e, sempre que um cálculo local diverge do valor oficial, mostrando os dois em vez de escolher um em silêncio.

## Resumo

As atividades são classificadas por `type` e `gradeWeight` (encontros 1 e 2, ponderadas e autoestudos 11, artefatos 21), um critério descoberto empiricamente e concentrado em `adalove/filters/activity.py`. Notas usa pesos e notas da mesma resposta para calcular total acumulado, média até o momento e nota necessária na prova, com participação e notas editáveis guardadas só no navegador. Faltas conta horas por chamada, contra o limite de 20%, e traduz o saldo em check-ins e dias completos, tratando abono de forma conservadora. Cada aba exporta seu Markdown, gerado em Python a partir dos mesmos dados da tela.
