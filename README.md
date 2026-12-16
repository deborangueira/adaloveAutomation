# Adalove CLI

> Uma leitura pessoal e local dos dados da Adalove: um único `dashboard.html`, autocontido, que reúne em oito abas o calendário, o projeto, a prova, as ponderadas, as notas, as faltas, a participação e a turma de um módulo do Inteli.

![Aba Calendário do dashboard gerado pelo Adalove CLI, com o resumo do módulo por semana à esquerda e os encontros agrupados por sprint e semana à direita](images/dashboard-calendario.png)

## Sumário

1. [Introdução](#introdução)
2. [Adalove original e a proposta do Adalove CLI](#adalove-original-e-a-proposta-do-adalove-cli)
3. [O dashboard, aba por aba](#o-dashboard-aba-por-aba)
4. [Instalação](#instalação)
5. [Uso](#uso)
6. [Credenciais: como funciona por baixo dos panos](#credenciais-como-funciona-por-baixo-dos-panos)
7. [Arquitetura](#arquitetura)
8. [Estrutura dos arquivos gerados](#estrutura-dos-arquivos-gerados)
9. [Estrutura do projeto](#estrutura-do-projeto)
10. [Testes](#testes)
11. [Privacidade](#privacidade)
12. [Conclusão, limitações e próximos passos](#conclusão-limitações-e-próximos-passos)
13. [Créditos](#créditos)

## Introdução

A Adalove é a plataforma acadêmica em que o Inteli publica tudo o que compõe um módulo, das instruções de cada encontro às atividades ponderadas, aos artefatos de projeto e às notas, mas essa concentração de informação não se traduz, por si só, em uma visão clara do módulo: quem quer organizar o próprio calendário, entender quais sprints vão exigir mais tempo, saber quanto precisa tirar na Prova do Módulo ou simplesmente levar o material para o Notion acaba navegando por dezenas de cards, um de cada vez, e copiando o que importa à mão.

O **Adalove CLI** nasceu dessa necessidade, como uma ferramenta pessoal feita por uma estudante para o próprio módulo. A primeira intenção era apenas facilitar o planejamento de estudos, reunindo o material da prova e dando uma noção mais clara da carga de cada sprint; com o tempo, outras funções foram sendo incorporadas, e a ferramenta passou a acompanhar o módulo inteiro. Hoje ela se conecta à API da Adalove com a sessão da própria estudante, faz uma única leitura dos dados da turma e os reorganiza no vocabulário do Inteli (módulo de 10 semanas, 5 sprints de Planning a Review, encontros com três check-ins, ponderadas, artefatos, Prova do Módulo e participação de A a E), entregando o resultado em um `dashboard.html` que abre em qualquer navegador, no notebook ou no celular, sem servidor e sem dependências externas.

Este documento descreve, nessa ordem, o contraste entre a Adalove original e a proposta do CLI, o conteúdo de cada aba, a instalação e o uso, o funcionamento das credenciais, a arquitetura e a organização do código, os testes e as garantias de privacidade, e termina com as limitações conhecidas e os próximos passos.

## Adalove original e a proposta do Adalove CLI

![Tela da Adalove original, em que as informações do módulo ficam distribuídas em cards que precisam ser abertos um a um](images/adalove-original.png)

Na Adalove original, a informação do módulo está toda lá, mas espalhada em dezenas de cards, e a forma de consultá-la é a navegação card a card. Isso funciona quando se procura uma atividade específica, porém torna caro responder às perguntas que mais aparecem no dia a dia de um módulo, como "o que acontece nesta semana?", "o que vale nota?", "quanto preciso na prova?" e "quantas faltas ainda posso ter?", porque cada resposta exige abrir, comparar e somar o conteúdo de vários cards.

A proposta do Adalove CLI, mostrada na imagem do topo deste README, inverte essa lógica: em vez de a estudante ir até cada card, o CLI lê todas as atividades de uma vez e as organiza em visões prontas para cada pergunta. Na aba Calendário, por exemplo, o encontro de hoje aparece em destaque à esquerda, com a disciplina, os links e as referências em livros; logo abaixo, o resumo do módulo mostra, semana a semana, a composição por disciplina e as ponderadas, com a semana atual marcada; e à direita os encontros se agrupam por sprint e por semana, de Planning a Review, com a data e a sigla da disciplina em cada linha. O visual segue deliberadamente a linguagem de uma página da Apple, com fundo branco (preto no modo escuro), os neutros do sistema, o conteúdo agrupado por espaço em vez de cartões, a navegação numa cápsula de vidro, a fonte do sistema, o azul reservado para seleção, links e o "agora", o vermelho reservado para falta e risco, e as disciplinas escritas como siglas (PROG, UX, NEG, LID, MAT). As decisões de design estão registradas em [`DESIGN.md`](DESIGN.md), e o propósito e os princípios do produto, em [`PRODUCT.md`](PRODUCT.md).

## O dashboard, aba por aba

O dashboard é um único arquivo HTML, com CSS e JavaScript embutidos, que segue o tema claro ou escuro do sistema (`prefers-color-scheme`). Cada aba responde a um conjunto específico de perguntas, e quase todas têm um botão "Exportar dados" que baixa o mesmo conteúdo em Markdown.

| Aba | O que mostra |
|---|---|
| **Calendário** | O encontro de hoje, o resumo do módulo por semana (composição por disciplina e ponderadas) e os encontros de cada sprint, semana a semana. |
| **Projeto** | Os artefatos de projeto de cada sprint. |
| **Prova** | Os assuntos e os links das oito primeiras semanas, que são as avaliadas na Prova do Módulo, organizados por disciplina. |
| **Ponderadas** | Título, professor, peso e descrição de cada atividade ponderada, por semana. |
| **Notas** | Abre com a nota necessária na Prova do Módulo e a data da prova, segundo o calendário; logo abaixo, uma linha discreta com o total acumulado e a média até o momento; em seguida, o progresso por categoria, o simulador da média final e uma tabela ordenável das atividades avaliativas, na qual as notas podem ser editadas como simulação local. |
| **Faltas** | Uma frase-manchete com os check-ins que ainda podem ser perdidos até o limite de 20%, também convertidos em dias completos; o percentual de faltas numa régua que termina no limite; um simulador que projeta o efeito de usar um certo número de check-ins sem alterar os números reais; e, na lateral, a folha de chamada com a presença de cada check-in por dia, em que só a falta aparece em vermelho. |
| **Ficha** | A sub-aba Participação, lida de um snapshot da "Ficha do aluno" salvo à mão em `ficha/payload.local.json`: a faixa estimada de A a E, o melhor e o pior caso quando diferem da estimativa, a distribuição da turma comparada às cotas e a data do snapshot. |
| **Turma** | Os dados da turma ativa (módulo, descrição, grupo e data da sessão) e a lista de disciplinas e professores. |

A aba **Ficha** merece uma nota à parte, porque é a única cujos dados não vêm da API da Adalove. A "Ficha do aluno" é uma página externa que guarda o que exibe num objeto global `FICHA_PAYLOAD`; o CLI não acessa essa página, e a atualização é deliberadamente manual: a estudante copia o objeto pelo console do navegador, cola o conteúdo em `ficha/payload.local.json` e gera o dashboard de novo. Por isso a aba informa, no topo, a data do snapshot e há quantos dias ele foi tirado, avisa quando o snapshot pertence a outra turma e nunca calcula uma faixa por conta própria: toda letra exibida vem do payload exatamente como foi salvo. O passo a passo, o esquema de campos e a lista do que ainda está por verificar estão em [`docs/ficha.md`](docs/ficha.md).

A projeção da nota final (com o multiplicador de participação) e o cálculo de faltas restantes foram inspirados no projeto open source [gradesinteli](https://github.com/henriquegpb/gradesinteli) e reimplementados aqui sobre os dados que o CLI já busca da API. As fórmulas ficam em `adalove/report/projection.py`, espelhadas no JavaScript do simulador, e são descritas em [`docs/identificacao-e-exportacao.md`](docs/identificacao-e-exportacao.md), que também documenta como cada atividade é identificada no JSON da Adalove e o que cada botão de exportação gera.

### Exportação em Markdown

Os botões "Exportar dados" baixam, sob demanda, o Markdown de cada aba, no mesmo formato usado pelo comando `adalove fetch`, o que facilita levar o conteúdo para ferramentas como Notion e Obsidian. As prévias abaixo mostram esse formato.

**Calendário:** resumo do módulo por semana, encontros e ponderadas por sprint.

![Prévia do Markdown exportado pela aba Calendário](images/calendario.png)

**Ponderadas:** título, professor, peso e descrição de cada atividade, por semana.

![Prévia do Markdown exportado pela aba Ponderadas](images/ponderadas.png)

**Projeto:** artefatos de cada sprint.

![Prévia do Markdown exportado pela aba Projeto](images/projeto.png)

**Prova:** assuntos e links por disciplina.

![Prévia do Markdown exportado pela aba Prova](images/prova-conteudo.png)

## Instalação

O projeto exige Python 3.11 ou superior e é instalado em modo editável, porque o `config.json` e a pasta `output/` ficam ao lado do próprio código. O Playwright é opcional, mas recomendado, já que é ele que permite capturar as credenciais automaticamente pelo navegador.

```bash
git clone <repo>
cd adaloveAutomation
python -m venv .venv && source .venv/bin/activate
pip install -e .

# recomendado: captura automática de credenciais pelo navegador
pip install playwright && playwright install chromium

# opcional: dependências de desenvolvimento (pytest)
pip install -e ".[dev]"
```

## Uso

O CLI oferece um menu interativo no terminal e um servidor local que expõe o mesmo fluxo pelo navegador; os dois caminhos coexistem e levam ao mesmo dashboard.

```bash
adalove          # menu interativo principal
adalove setup    # (re)configurar credenciais
adalove fetch    # filtro livre por semana e disciplina, com saída em Markdown
adalove serve [--port 5050] [--idle-minutes 120]   # o mesmo fluxo, pelo navegador
```

![Menu interativo do Adalove CLI no terminal](images/cli.png)

Na primeira execução, escolha **Setup**; a partir daí basta rodar `adalove` e navegar pelo menu, que oferece as opções abaixo.

| Opção do menu | O que faz | Saída |
|---|---|---|
| **Abrir Dashboard** | Gera o HTML único com as oito abas | `dashboard.html`, aberto direto no navegador |
| **Trocar Turma** | Seleciona qual turma visualizar | — |
| **Progresso** | Mostra frequência e progresso acadêmico | só no terminal |
| **Setup** | Configura credenciais e o mapeamento de professores para disciplinas | `config.json` |

Ao escolher **Abrir Dashboard**, o CLI abre um seletor de pasta nativo do sistema perguntando onde salvar o `dashboard.html`; se a escolha for cancelada, ele usa a pasta `output/` do próprio projeto, e em seguida abre o arquivo no navegador padrão. O filtro livre por semana e disciplina não aparece no menu interativo, mas continua disponível diretamente pelo comando `adalove fetch`.

### Pelo navegador: `adalove serve`

O comando `adalove serve` sobe um servidor local, preso a `127.0.0.1`, e abre o navegador numa página com **Configurar credenciais**, **Abrir Dashboard** e a troca de turma, de modo que o fluxo inteiro pode ser feito sem o menu do terminal. Esse é um caminho adicional, e o menu continua funcionando como antes. Três comportamentos merecem atenção:

- **Porta:** o padrão é `5050`, ajustável com `--port`. A porta não é `5000` porque, no macOS, o Receptor AirPlay já escuta nela em todas as interfaces, e o navegador pode cair nele em vez do servidor, com a mensagem "Access to 127.0.0.1 was denied".
- **Encerramento:** o servidor se desliga sozinho depois de `--idle-minutes` sem uso (padrão 120; `0` desativa) ou com Ctrl+C, e rodar `adalove serve` de novo encerra antes qualquer instância anterior que ainda esteja de pé, para que nunca fique esquecido em segundo plano um servidor com código antigo.
- **Proteção:** o servidor não tem login, porque quem o alcança já conseguiria ler o `config.json`; em vez disso, ele só aceita requisições cujo host seja de loopback, e as ações que mudam algo (trocar a turma, abrir a janela de login) só acontecem por POST vindo da própria página, o que impede que uma página maliciosa aberta no navegador use o servidor.

A cada acesso a `/dashboard`, o servidor relê `ficha/payload.local.json`, de modo que basta recarregar a página depois de atualizar o snapshot da Ficha.

### Launcher de duplo clique (macOS)

O arquivo `Abrir Adalove.command`, na raiz do projeto, faz o mesmo sem que seja preciso digitar nada: com dois cliques, ele ativa o `.venv` do projeto e roda `adalove serve`. Se o `.venv` ainda não existir, ele avisa que a instalação precisa ser feita primeiro, e fechar a janela do Terminal encerra o servidor.

## Credenciais: como funciona por baixo dos panos

No primeiro acesso, o Setup abre um navegador dedicado, controlado pelo Playwright e separado do navegador do dia a dia, e segue três passos:

1. Uma janela pede login, que é feito normalmente, inclusive pelo Google.
2. O CLI navega até a página que dispara a chamada à API e intercepta automaticamente a URL e o token.
3. A sessão fica salva nesse perfil dedicado (`~/.adalove-browser`), de modo que as capturas seguintes rodam sozinhas, sem novo login.

Os tokens da Adalove expiram em cerca de uma hora. Antes de cada requisição, o CLI lê localmente o campo `exp` do token, sem nenhuma chamada de rede, e, se ele já tiver expirado, recaptura um novo antes mesmo de tentar a requisição; para a estudante, isso aparece apenas como uma mensagem avisando que o token está sendo renovado. A captura roda em um processo filho com tempo limite, para que um Playwright travado não prenda o servidor nem deixe um Chromium órfão.

Se o Playwright não estiver instalado, a configuração pode ser feita manualmente:

1. Abra a Adalove no navegador e faça login.
2. Na aba **Rede** do DevTools, localize uma requisição para `apiv2.inteli.edu.br`.
3. Copie a URL completa e o valor do cabeçalho `Authorization`.
4. Execute `adalove setup` e cole os valores quando forem pedidos.

## Arquitetura

O Adalove CLI não tem backend próprio, banco de dados nem conta de usuário: tudo roda na máquina da estudante, e o único estado persistente é o `config.json`, que guarda o token, a turma ativa e o mapeamento de professor para disciplina. O código se organiza em camadas com dependências que apontam só para baixo, de modo que `cli/` depende de `adalove/` e nada em `adalove/` importa `cli/`.

O fluxo principal, disparado por **Abrir Dashboard**, segue esta sequência:

1. O front-end carrega o `config.json` e renova o token se ele já tiver expirado.
2. `AdaloveClient.fetch_userdata()` faz **uma** requisição a `/sections/<uuid>/userdata`.
3. `adalove/report/model.py` transforma as atividades em dados estruturados: resumo por semana, sprints, projeto, prova, ponderadas, notas e faltas.
4. `adalove/report/markdown.py` gera o Markdown de cada aba a partir desses mesmos dados, e `adalove/report/ficha.py` lê o snapshot da Ficha, quando ele existe, mantendo só os campos que a aba desenha.
5. `adalove/writers/html.py` embute tudo como JSON num `dashboard.html` autocontido, a partir dos assets de `adalove/writers/html_assets/` (`template.html`, `style.css`, `script.js`).
6. O `script.js` apenas desenha a página e baixa o Markdown que já veio pronto, sem regra de formatação própria.

Concentrar o conteúdo do relatório em `adalove/report/` garante que o dashboard e as exportações em Markdown venham de uma única fonte, e que os testes protejam exatamente o código em uso. As decisões completas, com suas justificativas, estão em [`docs/architecture/architecture.md`](docs/architecture/architecture.md).

## Estrutura dos arquivos gerados

Quando nenhuma pasta é escolhida ao abrir o dashboard, tudo é gravado em `output/<turma>/`, em que `<turma>` é o identificador que a própria Adalove usa para a sessão (por exemplo, `2026-2A-T17`), de modo que o material de turmas diferentes nunca se mistura:

```
output/
  2026-2A-T17/
    dashboard.html          # Abrir Dashboard
    buscar/                 # adalove fetch
      <disciplina>_semana-<semanas>_<modo>.md
```

Os arquivos `.md` de cada aba não são gerados automaticamente nessa pasta: eles saem sob demanda, um de cada vez, pelo botão "Exportar dados" de cada aba, e o navegador os grava na pasta de downloads padrão dele, e não em `output/<turma>/`. O formato de cada exportação está descrito em [`docs/identificacao-e-exportacao.md`](docs/identificacao-e-exportacao.md).

## Estrutura do projeto

```
adalove/
  api/         # cliente HTTP para a API da Adalove (client.py)
  browser/     # captura automática de credenciais via Playwright
  config/      # caminhos, config.json, lista de disciplinas, cores e eixos
  filters/     # classificação de atividades (semana, disciplina, artefatos de
               # projeto, ponderadas, encontros do calendário)
  models/      # Activity, SectionInfo, StudentStatus, DashboardMetrics
  report/      # fonte única do conteúdo: model.py (dados estruturados),
               # markdown.py (exportações), projection.py (projeção de nota e
               # faltas), ficha.py (snapshot da Ficha), common.py (regras comuns)
  services/    # regras compartilhadas pelos front-ends (turmas, professores)
  writers/     # dashboard.html (html.py + html_assets/) e .md do `adalove fetch`
cli/
  main.py      # entry-point Typer com o menu interativo (Rich + questionary)
  commands/    # um módulo por comando (abrir_dashboard, fetch, progresso,
               # serve, setup, turma), registrados em main.py
  server.py    # app Flask do `adalove serve` (setup, dashboard, troca de turma)
  server_runtime.py  # ciclo de vida do servidor: desligamento por inatividade e PID file
  templates/   # páginas HTML (Jinja) do servidor local
docs/          # arquitetura, aba Ficha, identificação e exportação
ficha/         # payload.local.json, o snapshot da Ficha (gitignored)
images/        # capturas de tela usadas neste README
tests/         # testes pytest e Playwright; fixtures/ com dados fictícios
output/        # arquivos gerados (gitignored)
Abrir Adalove.command   # launcher de duplo clique (macOS)
```

## Testes

A suíte combina testes unitários em pytest, que cobrem filtros, modelos, o cliente da API, o servidor, as fórmulas de projeção e o formato das exportações, com testes Playwright que abrem o dashboard gerado e verificam o layout e o comportamento das abas. Nesta versão, são 319 testes, todos passando.

```bash
pytest -q
```

Os testes nunca leem dados reais: `tests/conftest.py` redireciona o caminho do snapshot da Ficha, e a aba é testada com `tests/fixtures/ficha_payload.json`, um payload fictício com a mesma estrutura do real.

## Privacidade

Por lidar com dados acadêmicos e com uma credencial de acesso, o projeto foi desenhado para que nada saia da máquina da estudante além das próprias leituras à API da Adalove:

- **Somente leitura:** o CLI apenas consulta a API da Adalove e renderiza o resultado localmente; nenhuma ação altera a conta.
- **Credenciais:** o `config.json` guarda o bearer token, é gravado com permissão `0600` e de forma atômica, e está no `.gitignore`.
- **Snapshot da Ficha:** `ficha/payload.local.json` contém dados pessoais e está no `.gitignore` pelo padrão `*.local.json`; do conteúdo dele, só os campos que a aba desenha são embutidos no dashboard.
- **Simulações:** a nota necessária na prova, a participação escolhida e as notas editadas ficam no `localStorage` do navegador e nunca são enviadas à Adalove.
- **Saídas:** a pasta `output/`, onde ficam os dashboards com os dados reais, também está no `.gitignore`.

## Conclusão, limitações e próximos passos

Em síntese, o Adalove CLI troca a navegação card a card da Adalove por uma leitura única dos dados da turma, transformada num dashboard local, estático e autocontido, que responde diretamente às perguntas recorrentes de um módulo do Inteli e que pode ser exportado em Markdown sempre que for útil levar o conteúdo para outro lugar. A ferramenta continua sendo, antes de tudo, pessoal: ela organiza os dados que a API já entrega para a sessão da própria estudante, sem backend e sem compartilhar nada com terceiros.

Essa escolha traz limitações conhecidas, que estão documentadas em vez de escondidas. O CLI usa apenas os endpoints `/sections` e `/sections/<uuid>/userdata`, e ainda não se sabe se a API entrega ao token de aluno os destaques e a distribuição da turma; por isso a aba Ficha depende de um snapshot manual, e a lógica com que a Ficha calcula o melhor e o pior caso de participação, que roda no servidor dela, segue marcada como "a verificar". O token fica em texto puro no `config.json`, ainda que com permissão restrita, e algumas premissas do comando Progresso aguardam validação contra a interface da Adalove. Os itens pendentes estão listados em [`docs/ficha.md`](docs/ficha.md) e em [`docs/architecture/architecture.md`](docs/architecture/architecture.md).

Os próximos passos seguem dessas lacunas: completar as demais partes da Ficha no dashboard, uma de cada vez, e avaliar se uma extensão de navegador conseguiria ler o `FICHA_PAYLOAD` direto da página, o que eliminaria o snapshot manual. Essa extensão, por ora, é apenas uma proposta, e sua viabilidade técnica ainda precisa ser verificada.

## Créditos

Este projeto foi desenvolvido a partir da base disponibilizada por **Rafael Josué** em um repositório público próprio, que implementava a estrutura inicial do CLI (cliente da API, filtros e modelos) e o processo de captura de credenciais utilizando Playwright. A partir dessa fundação, a solução foi expandida com a automação e as funcionalidades que compõem a versão atual do projeto.

A projeção da nota final e o cálculo de faltas restantes foram inspirados no projeto open source [gradesinteli](https://github.com/henriquegpb/gradesinteli) e reimplementados aqui sobre os dados que o CLI já busca da API, sem reaproveitamento de código ou de identidade visual.
