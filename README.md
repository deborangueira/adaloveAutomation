# Adalove CLI

O Adalove CLI é uma ferramenta local, escrita em Python, que lê os dados de um módulo do Inteli diretamente na API da plataforma acadêmica Adalove, usando a sessão de quem o executa, e os transforma num dashboard HTML único, autocontido e que funciona offline, com sete abas: Calendário, Projeto, Prova, Ponderadas, Notas, Faltas e Turma. Além do dashboard, construí um menu interativo no terminal, um servidor web local que expõe as mesmas ações no navegador e um comando de filtro livre que gera Markdown por disciplina.

Neste README, descrevo o que a ferramenta faz e como ela funciona por dentro: o caminho que os dados percorrem da API até o HTML, a captura das credenciais, o servidor local, a organização do código, a instalação, os comandos, os arquivos locais, os testes e as limitações conhecidas. Os detalhes de cada assunto ficam nos documentos de referência listados ao final, que aqui apenas resumo e aponto.

> **Documentação completa:** o ponto de entrada de toda a documentação é o [`docs/README.md`](docs/README.md), que apresenta o projeto, indica a ordem de leitura e encaminha para cada documento específico, da arquitetura às regras de dados e ao histórico.

## Como funciona

### Do JSON da Adalove ao dashboard

Todo carregamento começa com uma única requisição `GET` a `https://apiv2.inteli.edu.br/sections/<uuid>/userdata`, feita por `AdaloveClient.fetch_userdata()` (`adalove/api/client.py`) com o token do usuário no cabeçalho `Authorization` e um tempo-limite de 30 segundos. Essa resposta traz, numa lista única e sem rótulos, todas as atividades do módulo, além dos dados da turma (`section`) e do `studentStatus`, com médias e percentual de faltas. Como a API não diz o que cada atividade é, classifico-as em `adalove/filters/activity.py` pelos campos `type` e `gradeWeight`: encontros são `type 1` (projeto) e `type 2` (instrução), ponderadas e autoestudos são `type 11`, separados por `gradeWeight` positivo ou não, e artefatos de projeto são `type 21`. Descobri esse critério empiricamente, e registrei a investigação em [`docs/identificacao-e-exportacao.md`](docs/identificacao-e-exportacao.md).

Com as atividades classificadas, `adalove/report/model.py` (`build_report`) monta o relatório do módulo, que contém o resumo por semana, os sprints, o projeto, a prova (apenas as semanas 1 a 8), as ponderadas, as notas e as faltas; as fórmulas de projeção da nota final e do saldo de faltas ficam em `adalove/report/projection.py`. A partir desse mesmo relatório, `adalove/report/markdown.py` (`render_exports`) gera o Markdown de cada aba, e é por isso que o que aparece na tela e o que se exporta nunca divergem. Por fim, `adalove/writers/html.py` injeta o relatório e as exportações como JSON em `adalove/writers/html_assets/template.html`, embutindo `style.css` e `script.js` no mesmo arquivo. No navegador, o `script.js` apenas desenha as abas e entrega o Markdown que já veio pronto; a única lógica de cálculo que ele repete é a da projeção, espelhada do Python para que os simuladores recalculem ao vivo, e os testes garantem que as duas versões coincidam.

O dashboard não embute fontes, porque usa a fonte do sistema, e guarda no `localStorage` do navegador, por turma, apenas as simulações feitas na própria página (notas editadas, parâmetros do simulador da média e do simulador de faltas), que nunca são enviadas à Adalove.

### O que cada aba mostra

| Aba | Conteúdo |
|---|---|
| **Calendário** | Encontro de hoje, resumo do módulo por semana e cronograma de encontros e ponderadas por sprint |
| **Projeto** | Artefatos de cada sprint |
| **Prova** | Instruções, autoestudos, links e referências a livros das semanas 1 a 8, por disciplina |
| **Ponderadas** | Título, professor, peso e descrição de cada ponderada, por semana |
| **Notas** | Nota necessária na Prova do Módulo, total acumulado e média até o momento, progresso por categoria, simulador da média final e tabela de atividades com notas editáveis como hipótese |
| **Faltas** | Check-ins que ainda dá para faltar até o limite de 20%, também em dias completos, régua do percentual, simulador de faltas e folha de chamada por dia |
| **Turma** | Dados da turma e mapeamento de disciplina para professores |

Cada aba, exceto Turma, tem um botão "Exportar dados" que baixa o Markdown correspondente; na Prova, o arquivo contém só a disciplina selecionada. As imagens abaixo mostram quatro abas do dashboard.

| Calendário | Ponderadas |
|---|---|
| ![Aba Calendário do dashboard](images/calendario.png) | ![Aba Ponderadas do dashboard, com a roda de semanas](images/ponderadas.png) |

| Projeto | Prova |
|---|---|
| ![Aba Projeto do dashboard, com a roda de sprints](images/projeto.png) | ![Aba Prova do dashboard, com a roda de disciplinas](images/prova-conteudo.png) |

As regras de cálculo de Notas e Faltas e o conteúdo exato de cada exportação estão em [`docs/identificacao-e-exportacao.md`](docs/identificacao-e-exportacao.md), e as decisões visuais, em [`DESIGN.md`](DESIGN.md).

### Captura de credenciais

O token da Adalove é um JWT que vale cerca de uma hora. Para que ele não precise ser copiado à mão a cada uso, `adalove/browser/capture.py` abre, com o Playwright, um Chromium dedicado com perfil persistente em `~/.adalove-browser/`, navega até `https://adalove.inteli.edu.br/academic-life` e espera, por até três minutos, que a própria página dispare a requisição a `/sections/<uuid>/userdata`. Quando ela aparece, a URL da requisição e o cabeçalho `authorization` tornam-se as credenciais; se houver mais de uma resposta compatível, vence a de maior corpo. Como a sessão fica salva nesse perfil, o login (inclusive via Google) só é necessário na primeira vez. A captura usada pelo servidor local roda num processo filho com tempo máximo, de modo que um navegador travado não prenda o servidor nem deixe um Chromium órfão.

A política de renovação fica em `cli/auth.py` (`_call_api`). Antes de cada requisição, o campo `exp` do JWT é verificado localmente, com 30 segundos de folga, e, se o token já venceu, ele é recapturado; se ainda assim a API responder com 401 ou 403, o CLI recaptura uma vez e tenta de novo. Sem o Playwright instalado, ou quando a captura falha por tempo, o Setup pede a URL e o token manualmente; quando a falha é a própria sessão da Adalove, ele para e pede login.

### Servidor local

`adalove serve` sobe um app Flask (`cli/server.py`) que oferece no navegador o mesmo que o menu: configurar credenciais, abrir o dashboard e trocar de turma. Ele ouve apenas em `127.0.0.1`, na porta `5050` por padrão, e não na `5000`, porque no macOS o Receptor AirPlay ocupa essa porta em todas as interfaces. O ciclo de vida fica em `cli/server_runtime.py`: o servidor grava o próprio PID em `~/.adalove-server.pid`, encerra uma instância anterior ao subir e desliga sozinho após `--idle-minutes` sem requisições.

| Rota | Método | Função |
|---|---|---|
| `/` | GET | Página inicial com as ações |
| `/setup` | POST | Inicia a captura de credenciais pelo navegador |
| `/setup/manual` | GET, POST | Formulário de URL e token manuais |
| `/setup/subjects` | POST | Grava o mapeamento de professores para disciplinas |
| `/capture/wait` | GET | Página de espera enquanto uma captura está em andamento |
| `/dashboard` | GET | Gera o dashboard em `output/<turma>/` e o devolve como HTML |
| `/turma` | POST | Troca a turma ativa e volta ao dashboard |

Optei por não colocar login no servidor, porque quem já alcança a porta local também consegue ler o `config.json`. Em vez disso, fiz com que ele recusasse requisições cujo `Host` não seja de loopback, o que impede *DNS rebinding*, e POSTs cujo `Origin` não seja o próprio servidor, o que impede CSRF; por isso, toda ação que muda algo, inclusive abrir a janela de login, só acontece por POST. Apenas uma captura roda por vez, e cliques extras recebem a página de espera. O raciocínio completo está em [`docs/architecture/architecture.md`](docs/architecture/architecture.md).

## Estrutura do código

Dividi o projeto em dois pacotes. `adalove/` contém toda a lógica e não importa nada de `cli/`, que contém os dois front-ends; essa regra de dependência de mão única é o que permite que terminal e servidor compartilhem exatamente o mesmo comportamento.

```
adalove/
  api/client.py        cliente HTTP, erros normalizados, verificação de expiração do token
  browser/capture.py   captura de credenciais com Playwright (direta e em processo isolado)
  config/
    paths.py           todos os caminhos usados (config.json, output/, perfil do navegador, PID)
    settings.py        leitura e gravação atômica do config.json, com permissão 0600
    subjects.py        disciplinas, cores e mapeamento de eixo curricular para disciplina
  filters/activity.py  classificação por type/gradeWeight, semana, sprint e disciplina
  models/              Activity, SectionInfo, StudentStatus, DashboardMetrics
  report/
    model.py           relatório do módulo (build_report e uma função por aba)
    projection.py      fórmulas de nota necessária, média projetada e saldo de faltas
    markdown.py        Markdown de cada aba
    common.py          datas, filtros de links, semanas da prova, resolução de disciplinas
  services/            funções puras compartilhadas pelos front-ends (turmas, professores)
  writers/
    html.py            monta o dashboard.html autocontido
    fetch.py           Markdown do comando `adalove fetch`
    html_assets/       template.html, style.css e script.js do dashboard
cli/
  main.py              app Typer, registro dos comandos e menu interativo (Rich + questionary)
  commands/            abrir_dashboard, fetch, progresso, serve, setup, turma
  auth.py              política de token, recaptura e setup compartilhado
  server.py            app Flask do `adalove serve`
  server_runtime.py    desligamento por inatividade e arquivo de PID
  templates/           páginas Jinja do servidor
  ui.py, files.py      componentes de terminal e seletor de pasta nativo
tests/                 testes pytest (unitários e de layout com Playwright)
Abrir Adalove.command  launcher de duplo clique para macOS
```

## Requisitos e instalação

O projeto exige Python 3.11 ou mais recente. As dependências obrigatórias, declaradas em `pyproject.toml`, são `typer`, `questionary`, `requests`, `flask` e `rich`; o extra `browser` acrescenta o `playwright`, necessário para a captura automática, e o extra `dev` acrescenta `pytest` e `pytest-mock`. O `requirements.txt` apenas instala o pacote com os dois extras.

```bash
git clone <repo>
cd adaloveAutomation
python -m venv .venv && source .venv/bin/activate

pip install -e ".[browser]"      # aplicação + captura automática
playwright install chromium      # baixa o Chromium usado na captura

# ambiente de desenvolvimento (aplicação, captura e testes):
pip install -r requirements.txt
```

Mantenho a instalação editável (`-e`) por um motivo prático: o `config.json` e a pasta `output/` ficam na raiz do próprio checkout, ao lado do código, conforme definido em `adalove/config/paths.py`.

## Uso

O ponto de entrada é o comando `adalove`, registrado em `pyproject.toml` como `cli.main:app`.

| Comando | O que faz |
|---|---|
| `adalove` | Abre o menu interativo: Abrir Dashboard, Trocar Turma, Progresso, Setup e Sair |
| `adalove setup` | Captura as credenciais (ou as pede manualmente) e mapeia cada professor para uma disciplina |
| `adalove check` | Verifica se a configuração atual ainda funciona e oferece reconfigurar; sem `config.json`, vai para o Setup |
| `adalove turma` | Lista as turmas da conta e troca a turma ativa |
| `adalove fetch` | Filtro livre: escolhe semanas, disciplinas e o modo de conteúdo ("Só link", "Só descrição" ou "Ambos juntos") e grava um Markdown por disciplina |
| `adalove serve [--port 5050] [--idle-minutes 120]` | Sobe o servidor local e abre o navegador; `--idle-minutes 0` desativa o desligamento automático |

Na primeira execução, o caminho é escolher **Setup** no menu, que no menu passa antes pela verificação de `check`. O mapeamento de professores é inferido sozinho pelo eixo curricular sempre que possível, e só os professores que sobram são perguntados; o mapeamento salvo à mão sempre vence o inferido, e a aba Prova usa apenas o mapeamento salvo.

**Abrir Dashboard** busca os dados da turma ativa, abre o seletor de pasta nativo do sistema (AppleScript no macOS, PowerShell no Windows e `zenity` ou `kdialog` no Linux) e grava `dashboard.html` em `<pasta escolhida>/<turma>/`, ou em `output/<turma>/` se a escolha for cancelada, abrindo-o em seguida no navegador padrão. **Progresso** desenha no terminal, com `rich`, uma pizza do saldo de faltas e uma grade de métricas. No macOS, o arquivo `Abrir Adalove.command` faz o mesmo que `adalove serve` com dois cliques: ativa o `.venv` do projeto, avisa se ele não existir e encerra o servidor quando a janela do Terminal é fechada.

## Configuração e arquivos locais

A aplicação não lê variáveis de ambiente. Todo o seu estado fica nos arquivos abaixo, nenhum deles versionado; o `.env` e o `.env.example` da raiz pertencem ao framework AIOX usado no desenvolvimento, e não à aplicação.

| Caminho | Conteúdo |
|---|---|
| `config.json` (raiz) | `api_url` (URL de `/userdata` da turma ativa), `token` (valor completo do `Authorization`, com `Bearer`), `teacher_subjects` (professor → disciplina) e `section_caption` (nome da turma). Gravado com permissão 0600 e de forma atômica; o formato de exemplo está em `config.example.json` |
| `output/<turma>/dashboard.html` | Dashboard gerado; a pasta usa o identificador da turma na Adalove (por exemplo, `2026-2A-T17`) |
| `output/<turma>/buscar/<disciplina>_semana-<semanas>_<modo>.md` | Saída do `adalove fetch` |
| `~/.adalove-browser/` | Perfil persistente do Chromium usado na captura, que guarda a sessão da Adalove |
| `~/.adalove-server.pid` | PID do `adalove serve` em execução |

As exportações das abas não são gravadas em `output/`: elas são baixadas pelo navegador, para a pasta de downloads dele, no momento em que se clica em "Exportar dados".

A configuração manual, sem o Playwright, consiste em abrir a Adalove já logada no navegador, localizar na aba **Rede** do DevTools uma requisição a `apiv2.inteli.edu.br`, copiar a URL completa e o valor do cabeçalho `Authorization` e colar os dois quando `adalove setup` os pedir.

## Testes

```bash
pytest -q
```

A suíte, em `tests/`, cobre o cliente da API, os modelos, os filtros, a projeção de notas e faltas (inclusive a equivalência entre o Python e o espelho em JavaScript, executado com `node` e pulado quando ele não está instalado), o Markdown de cada aba, o writer do dashboard, as rotas e as guardas do servidor e o ciclo de vida dele. Os testes de layout (`test_notas_layout.py`, `test_faltas_layout.py` e `test_motion_layout.py`) abrem o dashboard num Chromium com Playwright e são pulados automaticamente quando o Playwright ou o Chromium não estão disponíveis. Não há integração contínua configurada no repositório.

## Limitações conhecidas

A limitação mais importante é que a API usada é interna e não documentada. A classificação por `type` e `gradeWeight` é empírica, e uma mudança da Adalove nesses valores pode quebrar as abas sem aviso; do mesmo modo, a captura de credenciais depende de a página `/academic-life` continuar disparando a requisição a `/userdata`. O token fica em texto puro no `config.json`, protegido apenas pela permissão 0600, e o comando **Progresso** usa suposições ainda não verificadas: que a prova vale 20% do módulo e que `status == 3` significa autoestudo concluído. O tratamento de abono de falta é conservador, porque nenhuma resposta real com abono preenchido foi observada até agora, e a unidade de `studentStatus.absencesCount` não foi confirmada, por isso ele não é exibido.

Há ainda limites de alcance. A ferramenta precisa de Python, ambiente virtual e, para a captura, do Chromium do Playwright, o que dificulta o uso por quem não programa; uma alternativa em forma de extensão de navegador está descrita como proposta, ainda não implementada, em [`docs/architecture/browser-extension.md`](docs/architecture/browser-extension.md). O launcher de duplo clique existe apenas para macOS, e alguns textos do código ainda estão desatualizados, como o rótulo de "Abrir Dashboard" no menu, que cita só quatro abas, e a mensagem final do Setup, que manda escolher "Buscar", opção que já não existe no menu.

## Documentação

| Documento | Assunto |
|---|---|
| [`docs/README.md`](docs/README.md) | Ponto de entrada da documentação e ordem de leitura |
| [`docs/architecture/architecture.md`](docs/architecture/architecture.md) | Camadas, fluxos, decisões técnicas (D1 a D11), convenções e dívida técnica |
| [`docs/identificacao-e-exportacao.md`](docs/identificacao-e-exportacao.md) | Classificação das atividades, fórmulas de Notas e Faltas e conteúdo das exportações |
| [`docs/historico.md`](docs/historico.md) | Trajetória do projeto de maio a dezembro de 2026 |
| [`DESIGN.md`](DESIGN.md) | Sistema visual do dashboard |
| [`PRODUCT.md`](PRODUCT.md) | Público, propósito e princípios do produto |

## Motivação e créditos

A Adalove concentra todas as informações acadêmicas do módulo, mas nem sempre é fácil enxergar o panorama completo. Se você quiser organizar seu calendário, entender quais sprints vão exigir mais tempo ou simplesmente levar essas informações para o Notion, por exemplo, acaba precisando navegar por dezenas de cards e copiar tudo manualmente.

Foi dessa necessidade que surgiu o **Adalove CLI**. No começo, a ideia era simplesmente facilitar meu próprio planejamento de estudos, reunindo os materiais para a prova e me dando uma visão mais clara da carga de cada sprint. Com o tempo, outras funcionalidades foram sendo adicionadas, transformando a ferramenta em um apoio para acompanhar o módulo de forma mais simples.

Este projeto foi desenvolvido a partir da base disponibilizada por **Rafael Josué** em um repositório público próprio, que implementava a estrutura inicial do CLI (cliente da API, filtros e modelos) e o processo de captura de credenciais utilizando Playwright. A partir dessa fundação, expandi a solução, desenvolvendo a automação e as funcionalidades que compõem a versão atual do projeto.

A projeção da nota final, com participação, e o cálculo de faltas restantes foram inspirados no projeto open source [gradesinteli](https://github.com/henriquegpb/gradesinteli) e reimplementados aqui sobre os dados que o CLI já busca da API, sem reaproveitar código nem visual.

## Resumo

O Adalove CLI faz uma única requisição à API da Adalove por carregamento, classifica as atividades por `type` e `gradeWeight`, monta um relatório em `adalove/report/` e gera, a partir dele, tanto o `dashboard.html` autocontido quanto o Markdown de cada aba. O token é capturado e renovado automaticamente por um Chromium dedicado, e a ferramenta pode ser usada pelo menu `adalove`, pelos subcomandos `setup`, `check`, `turma` e `fetch` ou pelo servidor local `adalove serve`, preso a `127.0.0.1:5050` e protegido contra CSRF e *DNS rebinding*. O estado fica apenas em arquivos locais, os testes rodam com `pytest -q`, e a maior fragilidade continua sendo a dependência de uma API interna que pode mudar sem aviso.
