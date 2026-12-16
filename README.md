# Adalove CLI

![Python 3.11+](https://img.shields.io/badge/python-3.11%2B-3776AB)
![Testes](https://img.shields.io/badge/testes-319%20passando-2ea44f)
![Somente leitura](https://img.shields.io/badge/API-somente%20leitura-555)

Uma leitura local da API da Adalove, organizada num único `dashboard.html` com o módulo inteiro do Inteli.

![Aba Calendário do dashboard: resumo do módulo por semana à esquerda e encontros agrupados por sprint e semana à direita](images/dashboard-calendario.png)

## Por quê

Na Adalove, a informação de um módulo existe, mas fica espalhada em dezenas de cards, consultados um a um. Perguntas simples ("o que acontece nesta semana?", "quanto preciso na prova?", "quantas faltas ainda posso ter?") exigem abrir e somar vários cards.

O Adalove CLI faz uma leitura da API com a sua própria sessão e reorganiza os dados no vocabulário do Inteli: 10 semanas, 5 sprints, encontros com check-ins, ponderadas, Prova do Módulo e participação de A a E. O resultado é um `dashboard.html` autocontido, sem servidor e sem dependências externas, que abre em qualquer navegador.

## As abas

| Aba | O que mostra |
|---|---|
| **Calendário** | O encontro de hoje, o resumo do módulo por semana e os encontros de cada sprint. |
| **Projeto** | Os artefatos de projeto de cada sprint. |
| **Prova** | Assuntos e links das oito semanas avaliadas na Prova do Módulo, por disciplina. |
| **Ponderadas** | Título, professor, peso e descrição de cada atividade ponderada, por semana. |
| **Notas** | Nota necessária na prova, progresso por categoria, simulador da média final e tabela editável das atividades. |
| **Faltas** | Check-ins que ainda podem ser perdidos até o limite de 20%, régua de faltas, simulador e folha de chamada. |
| **Ficha** | Sub-aba Participação: faixa estimada de A a E, melhor e pior caso, distribuição da turma e data do snapshot. |
| **Turma** | Módulo, grupo, data da sessão e a lista de disciplinas e professores. |

A maioria das abas tem um botão **Exportar dados**, que baixa o mesmo conteúdo em Markdown (útil para Notion e Obsidian). O formato de cada exportação está em [`docs/identificacao-e-exportacao.md`](docs/identificacao-e-exportacao.md).

### A aba Ficha

A Ficha é a única aba que não vem da API. Ela lê um snapshot manual do objeto `FICHA_PAYLOAD` da página "Ficha do aluno", salvo em `ficha/payload.local.json` (ignorado pelo Git).

- A atualização é manual: copie o objeto pelo console do navegador, cole no arquivo e gere o dashboard de novo.
- A aba mostra a data do snapshot e avisa quando ele pertence a outra turma.
- Nenhuma faixa é calculada pelo CLI: toda letra vem do payload, como foi salva.

Passo a passo, esquema de campos e pendências: [`docs/ficha.md`](docs/ficha.md).

## Começo rápido

### Instalação

Requer Python 3.11 ou superior.

```bash
git clone <repo>
cd adaloveAutomation
python -m venv .venv && source .venv/bin/activate
pip install -e .

# recomendado: captura automática de credenciais
pip install playwright && playwright install chromium

# opcional: dependências de teste
pip install -e ".[dev]"
```

### Comandos

```bash
adalove                 # menu interativo (Abrir Dashboard, Trocar Turma, Progresso, Setup)
adalove setup           # configurar ou reconfigurar credenciais
adalove check           # verificar se a configuração atual ainda funciona
adalove fetch           # filtro por semana e disciplina, com saída em Markdown
adalove serve [--port 5050] [--idle-minutes 120]   # o mesmo fluxo, pelo navegador
```

Na primeira execução, rode o **Setup**. Depois, **Abrir Dashboard** gera o `dashboard.html` e o abre no navegador. Se nenhuma pasta for escolhida, o arquivo vai para `output/<turma>/` (por exemplo, `output/2026-2A-T17/`).

### `adalove serve`

| Aspecto | Comportamento |
|---|---|
| Endereço | `127.0.0.1`, porta `5050` por padrão |
| Por que não 5000 | No macOS, o Receptor AirPlay já ocupa a porta 5000 |
| Desligamento | Após 120 min sem uso (`--idle-minutes 0` desativa) ou com Ctrl+C |
| Nova execução | Encerra antes qualquer instância anterior |
| Proteção | Só aceita host de loopback; ações que mudam algo exigem POST da própria página |
| Ficha | O snapshot é relido a cada acesso a `/dashboard`; basta recarregar a página |

No macOS, o arquivo `Abrir Adalove.command` faz tudo com dois cliques: ativa o `.venv` e roda `adalove serve`.

## Como funciona

```
API da Adalove ──> adalove/report ──> adalove/writers/html.py ──> dashboard.html
```

1. O CLI carrega o `config.json` e renova o token, se já tiver expirado.
2. `AdaloveClient.fetch_userdata()` faz uma requisição a `/sections/<uuid>/userdata`.
3. `adalove/report/model.py` estrutura os dados: semanas, sprints, projeto, prova, ponderadas, notas e faltas.
4. `adalove/report/markdown.py` gera as exportações, e `adalove/report/ficha.py` lê o snapshot da Ficha, quando existe.
5. `adalove/writers/html.py` embute tudo como JSON num HTML único, a partir de `html_assets/`.
6. O `script.js` só desenha a página; não tem regra de negócio própria.

### Credenciais

- O Setup abre um Chromium dedicado (Playwright), com perfil próprio em `~/.adalove-browser`.
- Você faz login normalmente; o CLI intercepta a URL e o token da API.
- O token dura cerca de 1 hora. O CLI lê o `exp` localmente e recaptura um novo antes de cada requisição, quando necessário.
- Sem Playwright: copie a URL e o cabeçalho `Authorization` de uma requisição a `apiv2.inteli.edu.br` no DevTools e cole em `adalove setup`.

Decisões e justificativas: [`docs/architecture/architecture.md`](docs/architecture/architecture.md).

## Privacidade

- **Somente leitura:** o CLI só consulta a API; nenhuma ação altera a conta.
- **Credenciais:** `config.json` guarda o token, é gravado com permissão `0600` e está no `.gitignore`.
- **Snapshot da Ficha:** `*.local.json` está no `.gitignore`; só os campos que a aba desenha entram no dashboard.
- **Saídas:** a pasta `output/` está no `.gitignore`.
- **Simulações:** notas editadas, participação escolhida e nota necessária ficam no `localStorage` do navegador.

## Estrutura do projeto

```
adalove/
  api/         # cliente HTTP da API da Adalove
  browser/     # captura de credenciais via Playwright
  config/      # caminhos, config.json, disciplinas
  filters/     # classificação de atividades
  models/      # Activity, SectionInfo, StudentStatus, DashboardMetrics
  report/      # fonte única do conteúdo: model, markdown, projection, ficha
  services/    # turmas e professores
  writers/     # dashboard.html (html.py + html_assets/) e saída do fetch
cli/
  main.py      # entry-point Typer e menu interativo
  commands/    # abrir_dashboard, fetch, progresso, serve, setup, turma
  server.py    # app Flask do `adalove serve`
  templates/   # páginas do servidor local
docs/          # arquitetura, Ficha, identificação e exportação
ficha/         # payload.local.json (ignorado pelo Git)
tests/         # pytest + Playwright; fixtures fictícios
Abrir Adalove.command
```

## Testes

```bash
pytest -q
```

A suíte combina pytest (filtros, modelos, cliente, servidor, projeção, exportações) e Playwright (layout e comportamento das abas). São 319 testes, todos passando. Nenhum teste lê dados reais: a Ficha é testada com `tests/fixtures/ficha_payload.json`, um payload fictício.

## Evolução

O projeto começou no terminal, gerando arquivos Markdown, e chegou ao dashboard em HTML com a aba Ficha. O registro visual de cada versão está em [`docs/historico-de-desenvolvimento.md`](docs/historico-de-desenvolvimento.md).

## Limitações e próximos passos

- A aba Ficha depende de um snapshot manual do `FICHA_PAYLOAD`.
- O critério da Ficha para o melhor e o pior caso de participação roda no servidor dela e está **a verificar**.
- Não se sabe se a API entrega ao token de aluno os destaques e a distribuição da turma.
- O token fica em texto puro no `config.json`, ainda que com permissão restrita.
- Próximos passos: trazer as demais partes da Ficha, uma de cada vez, e avaliar uma extensão de navegador que leia o `FICHA_PAYLOAD` direto da página (por ora, apenas proposta).

Pendências detalhadas em [`docs/ficha.md`](docs/ficha.md) e [`docs/architecture/architecture.md`](docs/architecture/architecture.md).

## Créditos

- Base inicial de **Rafael Josué**, em repositório público próprio: cliente da API, filtros, modelos e captura de credenciais via Playwright.
- Projeção da nota final e cálculo de faltas inspirados no [gradesinteli](https://github.com/henriquegpb/gradesinteli) e reimplementados aqui, sem reaproveitamento de código ou identidade visual.
- Design e princípios de produto em [`DESIGN.md`](DESIGN.md) e [`PRODUCT.md`](PRODUCT.md).
