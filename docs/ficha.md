# Aba Ficha

A aba Ficha reproduz, no dashboard, partes da "Ficha do aluno", uma página externa (Google Apps Script) que mostra a situação da estudante no módulo. A primeira parte implementada é a sub-aba **Participação**.

## Legenda

| Marca | Significado |
|---|---|
| (sem marca) | Fato verificado: lido no `FICHA_PAYLOAD` real de 2026-12-16, visto na tela da Ficha pela usuária ou no código deste repositório |
| **[A VERIFICAR]** | Ninguém confirmou ainda. Depende de como a Ficha ou a API da Adalove se comportam |
| **[SUPOSIÇÃO]** | Inferência razoável, sem evidência direta. Pode estar errada |

## De onde vêm os dados

A Ficha guarda tudo o que mostra num objeto global `FICHA_PAYLOAD`. O CLI não acessa a Ficha: a estudante copia esse objeto à mão.

1. Abra a Ficha no navegador e, no console do DevTools, rode `copy(JSON.stringify(FICHA_PAYLOAD, null, 2))`.
2. Cole o conteúdo em `ficha/payload.local.json`, na raiz do projeto.
3. Gere o dashboard de novo (`adalove` → Abrir Dashboard) ou recarregue a página do `adalove serve`, que relê o arquivo a cada `/dashboard`.

O arquivo tem dado pessoal (notas, presença, histórico) e está no `.gitignore` (`*.local.json`). Os testes nunca o leem: `tests/conftest.py` redireciona o caminho padrão, e os testes usam `tests/fixtures/ficha_payload.json`, que é fictício e tem a mesma estrutura.

A atualização é manual, e a aba diz isso no topo, com a data do snapshot e há quantos dias ele foi tirado. Se o snapshot for de outra turma (`meta.turma` diferente da turma do dashboard), a aba avisa.

## Esquema do `FICHA_PAYLOAD`

Estes são os nomes de campo do payload real. `adalove/report/ficha.py` usa só os marcados com ✓; o resto não é embutido no dashboard.

```
meta: section_id, turma ✓, trimestre, modulo, periodo, semana_corte, total_alunos ✓,
      sprint_corrente, sprint_fecha_em, grupo_ranking, modo
aluno:
  user_id, grupo, percentil, cra, modulo12
  faixa: n_min, n_atual, n_max, peso_avaliado, peso_total
  quartis: {prova, projeto, autoestudo}: nota, quartil
  autoestudo[]: eixo, eixo_nome, media, media_turma, qtd_atividades
  projeto[]: semana, sprint, atividade, peso, nota_grupo, fator_performance, nota_final,
             alunos_avaliados_turma, nota_grupo_turma, fator_turma, nota_final_turma,
             nota_final_min_turma, nota_final_max_turma
  provas[]: prova_id, nota, contribuicao_20pct
  faixa_participacao: faixa ✓, fator ✓, atualizado_em
  participacao: ciclo_fechado ✓, fechamento_previsto ✓, faixa_provavel ✓,
                faixa_provavel_melhor ✓, faixa_provavel_pior ✓, margem_pp
  engajamento: presenca_pct, faltas_pct, presenca_origem{fonte, data}, faltas_folga_pp,
               faltas_risco, conclusao_pct, pct_a_fazer, pct_fazendo, pct_feito, pct_outro,
               atividades_vencidas
  sprint_corrente: sprint, semanas[], fecha_em, total_atividades, vencidas, a_fazer,
                   fazendo, feito, outro
  historico[]: trimestre, modulo, turma, nota, nota_regular, presenca_pct, status,
               corrente, optativas[]
  historico_origem: fonte, data ✓
  serie: {semana: nota acumulada}
turma:
  participacao_distribuicao[]: faixa ✓, alunos_turma ✓, pct_turma ✓, alunos_inteli,
                               pct_inteli, pct_norma ✓, snapshot_date, origem ✓
  faixa_top25: n_min, n_atual, n_max
  engajamento: presenca, conclusao, pct_a_fazer, pct_fazendo, pct_feito, pct_outro,
               pct_a_fazer_top25, pct_fazendo_top25, conclusao_top25
  serie: {semana: {media, top25}}
  autoestudo: {eixo: média da turma}
provas[]: prova_id, ordem, nome, peso, semana
```

## Sub-aba Participação

| Bloco | Campos | Origem |
|---|---|---|
| Data do snapshot | `aluno.historico_origem.data` | Pedido da usuária. **[SUPOSIÇÃO]** Essa data é a da leitura do registro acadêmico pela Ficha e serve como data do snapshot inteiro |
| "A faixa oficial ainda não fechou" + fechamento previsto | `participacao.ciclo_fechado` (`false`), `participacao.fechamento_previsto` | Visto na tela da Ficha |
| Ciclo fechado: "Sua faixa oficial é X" e o multiplicador | `faixa_participacao.faixa`, `faixa_participacao.fator` | **[SUPOSIÇÃO]** A tela da Ficha com o ciclo fechado nunca foi vista, e nesse estado os dois campos vieram `null` |
| Estimativa: frase e caixas A–E | `participacao.faixa_provavel` | Visto na tela da Ficha |
| Colchete "melhor e pior caso" | `faixa_provavel_melhor`, `faixa_provavel_pior` | Estão no payload, mas não aparecem na tela da Ficha. O colchete só aparece quando eles diferem da faixa provável |
| Sua turma: barra (turma) e traço (cota) por faixa, selo HOJE | `turma.participacao_distribuicao[]`: `alunos_turma`, `pct_turma`, `pct_norma`, `origem` | Visto na tela da Ficha. As cotas vêm de `pct_norma` (A 15, B 50, C 20, D 10, E 5) |
| Aviso de cota, ajuste da coordenação e multiplicador | texto fixo | Visto na tela da Ficha |

Nada na aba calcula faixa. Toda letra vem do payload como foi salvo.

## A verificar

- **[A VERIFICAR]** Como a Ficha calcula `faixa_provavel_melhor` e `faixa_provavel_pior`. A lógica roda no servidor da Ficha, e a aba diz que o critério não é público.
- **[A VERIFICAR]** O que é `participacao.margem_pp` (pontos percentuais até a faixa vizinha?). Ele não é exibido.
- **[A VERIFICAR]** Por que `distribuicao[].origem` é `"estimada"` e `snapshot_date` é `null`. A aba mostra "distribuição estimada pela Ficha".
- **[A VERIFICAR]** Como fica a tela e o payload com `ciclo_fechado: true`.
- **[A VERIFICAR]** Se a API da Adalove entrega destaques e a distribuição da turma para o token de aluno. O CLI hoje só chama `/sections` e `/sections/<uuid>/userdata` (`adalove/api/client.py`), e nenhum dos dois traz isso. Pode ser que o token de aluno não tenha acesso.
- **[A VERIFICAR]** A fonte `adalove:student_record` citada em `historico_origem` e `presenca_origem` aponta para um endpoint da Adalove que o CLI não usa. Falta confirmar se ele existe para o token de aluno.
- **[A VERIFICAR]** Se uma extensão de navegador consegue ler o `FICHA_PAYLOAD` direto da página, o que seria a etapa 2. Um content script roda num "isolated world" e não vê variáveis globais da página. Seria preciso injetar um script no "main world" e checar se o Apps Script serve a página dentro de um iframe de outro domínio (`*.googleusercontent.com`), o que muda as permissões necessárias. Fica como proposta.
