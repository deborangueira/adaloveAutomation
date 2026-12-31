# Arquitetura do Adalove CLI

> Última revisão: 2026-12-31 · Escopo: o projeto inteiro (pacote `adalove/` e front-ends em `cli/`) · Documento canônico de arquitetura e de decisões técnicas

## Introdução

O Adalove CLI busca os dados do módulo na API da Adalove e os apresenta de três maneiras: um menu no terminal, um servidor web local e um dashboard HTML único, que pode exportar o conteúdo de cada aba em Markdown. Tudo roda na máquina de quem usa a ferramenta, e essa é a restrição que mais moldou as minhas escolhas de arquitetura: não existe backend próprio, banco de dados nem conta de usuário, de modo que o único estado persistente é o `config.json`, que guarda o token, a turma ativa e o mapeamento de professor para disciplina. Neste documento, descrevo como dividi o código em camadas, como os dados percorrem essas camadas nos fluxos principais e por que tomei as decisões estruturais, incluindo as dívidas técnicas que ainda permanecem.

As regras de negócio propriamente ditas, isto é, como uma atividade é classificada como ponderada ou artefato e como notas e faltas são calculadas, não são repetidas aqui; registrei-as em [`../identificacao-e-exportacao.md`](../identificacao-e-exportacao.md). O sistema visual do dashboard, por sua vez, está em [`../../DESIGN.md`](../../DESIGN.md).

## Camadas e regra de dependência

Dividi o projeto em dois pacotes Python. O pacote `adalove/` contém toda a lógica, sem saber que existe um terminal ou um servidor, enquanto o pacote `cli/` contém os dois front-ends, que apenas coletam a entrada do usuário, chamam o pacote de baixo e mostram o resultado. O diagrama a seguir mostra essa divisão.

```
 cli/main.py  app Typer + menu           cli/server.py  servidor local (Flask)
 cli/commands/  um módulo por comando      cli/server_runtime.py  inatividade e PID file
 cli/auth.py   credenciais + _call_api     cli/templates/  páginas Jinja
 cli/ui.py, cli/files.py
        │                                      │
        └──────────────┬───────────────────────┘
                       ▼
            adalove/services/        regras compartilhadas pelos front-ends
              turmas.py                ordenar, rotular e trocar turma; seletor do dashboard
              teachers.py              mapear professor → disciplina
                       │
     ┌─────────────────┼──────────────────────┐
     ▼                 ▼                      ▼
adalove/api/      adalove/report/        adalove/writers/
  client.py         model.py               html.py   → dashboard.html
  (HTTP, token)     markdown.py            fetch.py  → .md do `adalove fetch`
                    projection.py          html_assets/ (template.html, style.css, script.js)
                    common.py
     │                 │
     ▼                 ▼
adalove/models/  ◄── adalove/filters/      adalove/config/
  Activity, SectionInfo,  (classificação      paths.py    (todos os caminhos)
  StudentStatus,           das atividades)    settings.py (config.json, 0600)
  DashboardMetrics                            subjects.py (disciplinas, cores, eixos)
adalove/browser/capture.py — captura o token pelo Chromium (Playwright), em processo isolado
```

A regra de dependência que adotei é simples e deve ser preservada: as setas apontam só para baixo. Assim, `cli/` depende de `adalove/`, mas nada em `adalove/` importa `cli/`; `report/` não sabe nada de HTML, e `writers/html.py` não contém regra de negócio, apenas apresentação. Fiz essa separação para que a mesma lógica sirva igualmente ao terminal, ao servidor e, se a proposta de [extensão de navegador](browser-extension.md) for adiante, a um terceiro front-end.

No primeiro nível de detalhe, cada pasta tem uma responsabilidade única. `adalove/api/` concentra o cliente HTTP e a verificação local de expiração do token; `adalove/browser/` captura as credenciais pelo navegador; `adalove/config/` define caminhos, leitura e gravação do `config.json` e as constantes de disciplinas; `adalove/filters/` classifica as atividades por tipo, semana e disciplina; `adalove/models/` contém as classes de dados (`Activity`, `SectionInfo`, `StudentStatus` e `DashboardMetrics`); `adalove/report/` transforma as atividades no relatório do módulo e no seu Markdown; e `adalove/writers/` grava os arquivos de saída. Do lado de `cli/`, `main.py` registra os comandos e desenha o menu, `commands/` tem um módulo por comando (`abrir_dashboard`, `fetch`, `progresso`, `serve`, `setup` e `turma`), `server.py` é o app Flask do `adalove serve`, e `server_runtime.py` cuida do ciclo de vida desse servidor. Os testes, escritos com `pytest`, ficam em `tests/`, e os arquivos gerados, fora do controle de versão, em `output/`.

## Fluxos principais

### Abrir Dashboard

O fluxo mais importante é o que gera o `dashboard.html`, e desenhei-o para que houvesse uma única fonte de verdade para o conteúdo. Primeiro, o front-end carrega o `config.json` e, antes de qualquer requisição, verifica localmente o campo `exp` do JWT (`token_expired`, com 30 segundos de folga); se o token já venceu, ele é recapturado. Em seguida, `AdaloveClient.fetch_userdata()` faz uma única requisição a `/sections/<uuid>/userdata`, que devolve tudo o que o dashboard precisa. A função `report.model.build_report()` transforma então as atividades em dados estruturados (resumo por semana, sprints, projeto, prova, ponderadas, notas e faltas), e `report.markdown.render_exports()` gera o Markdown de cada aba a partir desses mesmos dados, de modo que o que se vê na tela e o que se exporta nunca divergem.

Por fim, `writers/html.py` embute tudo como JSON (o relatório, o HTML já escapado dos textos ricos e o Markdown de cada aba) num `dashboard.html` autocontido, com CSS e JavaScript inline. O arquivo não embute fontes: ele usa a fonte do sistema, que é a SF nos aparelhos da Apple. No navegador, o `script.js` apenas desenha a página e entrega o Markdown que já veio pronto; ele não contém regras de formatação. A única exceção que mantive de propósito é a projeção de notas e faltas, que precisa recalcular ao vivo quando o simulador é alterado e por isso tem um espelho em JavaScript de `report/projection.py`, delimitado por marcadores e testado contra o Python em `tests/test_projection.py`.

### Captura de credenciais

A captura abre um Chromium dedicado com perfil persistente (`~/.adalove-browser/`), navega até `https://adalove.inteli.edu.br/academic-life` e observa as respostas da API até que uma requisição a `/sections/<uuid>/userdata` apareça, o que acontece logo, quando a sessão já existe, ou depois do login, dentro de uma janela de até três minutos. Quando mais de uma resposta compatível aparece, vence a de maior corpo, e a URL dessa resposta e o cabeçalho `authorization` da requisição correspondente tornam-se as novas credenciais. Fiz a captura não depender de nenhum elemento visual da Adalove justamente porque versões anteriores que clicavam em itens da interface quebravam a cada mudança de layout da plataforma (ver [`../historico.md`](../historico.md)).

A política de uso do token fica em `cli/auth.py`, na função `_call_api`: ela renova o token antes da requisição se ele já expirou e, se ainda assim a API responder com 401 ou 403, recaptura uma vez e tenta de novo. Quando o Playwright não está instalado ou a captura falha por tempo, o CLI recorre à digitação manual da URL e do token; quando o problema é a própria sessão da Adalove, ele para e pede um novo login.

### Servidor local

O `adalove serve` oferece, numa página web local, as mesmas ações do menu: configurar credenciais, abrir o dashboard e trocar de turma. Ele ouve apenas em `127.0.0.1`, na porta 5050 por padrão, encerra-se sozinho após um período de inatividade e registra o próprio PID para que uma nova execução substitua a anterior. As páginas são templates Jinja em `cli/templates/`, e o dashboard servido é o mesmo arquivo gerado pelo fluxo anterior, cujo seletor de turma, quando aberto pelo servidor, faz um POST para `/turma` em vez de navegar entre arquivos.

## Decisões técnicas

Registrei as decisões abaixo na reorganização de 2026-11, quando dividi o código nas camadas descritas acima. A coluna "Por quê" resume o problema que cada uma resolveu; quando houve alternativa descartada, ela está indicada.

| # | Decisão | Por quê |
|---|---------|---------|
| D1 | Uma única fonte para o conteúdo do relatório (`adalove/report/`) | Antes, as mesmas regras (resumo, Prova, filtros de links, datas) existiam em `html.py`, em quatro writers Python sem uso e no `script.js`, e os testes protegiam justamente a cópia que ninguém usava. |
| D2 | O Markdown é gerado em Python e embutido no dashboard | Assim o formato fica testado (`tests/test_markdown_*.py`) e o JavaScript fica só com a apresentação. |
| D3 | `adalove/services/` com funções puras, que recebem dados em vez de clientes | O terminal e o servidor tinham três cópias da troca de turma e três do mapeamento de professores; funções puras eliminaram as cópias sem obrigar a mudar os pontos de *mock* dos testes. |
| D4 | Uma requisição por carregamento (`fetch_userdata`) | Os quatro métodos `fetch_*` repetiam o mesmo GET e o mesmo tratamento de erro. Eles continuam existindo, por compatibilidade, como visões finas sobre a mesma resposta. |
| D5 | `config.json` gravado com permissão 0600 e de forma atômica | O arquivo guarda um *bearer token*, e uma falha no meio da gravação não pode corrompê-lo; por isso ele é escrito num arquivo temporário e depois substituído. |
| D6 | Captura do token em processo filho, com tempo máximo | Um Playwright travado não pode prender o servidor nem deixar um Chromium órfão; ao fim do prazo, o processo filho e todo o seu grupo são encerrados. |
| D7 | Servidor local sem login, preso a 127.0.0.1, com duas guardas: o `Host` precisa ser de loopback e todo POST com `Origin` precisa vir do próprio servidor | Quem já alcança o servidor consegue ler o `config.json` diretamente, de modo que um login não protegeria nada; as guardas, por outro lado, impedem que uma página maliciosa aberta no navegador use o servidor por CSRF ou por *DNS rebinding*. |
| D8 | Páginas do servidor em templates Jinja (`cli/templates/`) | O escape de HTML passa a ser automático; antes ele era manual, em f-strings, e fácil de esquecer. |
| D9 | `cli/main.py` só registra comandos e mostra o menu, e cada comando fica em `cli/commands/` | O arquivo chegou a ter cerca de mil linhas, misturando prompts, credenciais, o gráfico ASCII e o servidor. |
| D10 | Porta padrão 5050 para o `adalove serve` | No macOS, o Receptor AirPlay ocupa a porta 5000 em todas as interfaces, e o navegador podia cair nele em vez do servidor. |
| D11 | Dashboard com a fonte do sistema, sem fontes embutidas | Decorre da direção visual "à la apple.com" que escolhi em 2026-12 (ver [`../../DESIGN.md`](../../DESIGN.md)); as direções anteriores embutiam fontes em base64 (primeiro Overpass e Overpass Mono, depois Fraunces e Schibsted Grotesk). Não registrei nenhum motivo técnico para a troca além da própria direção visual. |

## Convenções

Alguns acordos que segui atravessam o código e deveriam ser mantidos em qualquer alteração. Todos os caminhos do sistema de arquivos vêm de `adalove/config/paths.py`, de modo que nenhum módulo monta caminhos por conta própria. Os erros da API são normalizados em três tipos, `PermissionError` (token expirado ou inválido), `ConnectionError` (rede) e `ValueError` (token ou URL impossíveis de enviar), e os front-ends tratam esses três explicitamente, evitando `except Exception`.

No mapeamento de disciplinas, o mapeamento salvo à mão vence o inferido a partir do eixo da atividade (`report.common.resolve_subjects`), e a aba Prova usa exclusivamente o mapeamento salvo, porque considero que colocar material de estudo na disciplina errada é pior do que deixá-lo de fora. Por último, o dashboard é sempre um arquivo só, sem dependência externa em tempo de execução, já que ele precisa abrir direto do sistema de arquivos, sem servidor e sem rede.

## Dívida técnica conhecida

| Item | Impacto | Sugestão |
|------|---------|----------|
| Ajuste de `sys.path` para o `.venv`, hoje em `cli/__init__.py` | Baixo | Remover depois de reproduzir o problema original que o motivou; não consegui reproduzi-lo na reorganização, então mantive o ajuste por precaução. |
| Token em texto puro no `config.json`, ainda que com permissão 0600 | Baixo, por ser uso local | Opcionalmente, guardar no chaveiro do sistema (`keyring`). |
| Funções compartilhadas entre módulos do CLI ainda com prefixo `_` (`_call_api`, `_ok` e outras) | Baixo, apenas cosmético | Renomear sem o `_` numa próxima passada. |
| Premissas não verificadas em `DashboardMetrics` (prova valendo 20% e `status == 3` como "concluído") | Médio, no comando Progresso | Validar contra a interface da Adalove. |
| Textos desatualizados no código: o rótulo do menu "Abrir Dashboard" cita só quatro abas, a mensagem final do Setup manda escolher "Buscar" no menu, e o comentário de `pyproject.toml` ainda menciona uma fonte embutida | Baixo, apenas texto | Atualizar numa story de limpeza. |

## Resumo

O Adalove CLI é um pacote de lógica (`adalove/`) com dois front-ends finos (`cli/`), ligados por uma regra de dependência de mão única. Cada carregamento faz uma única requisição à API, transforma a resposta num relatório em `adalove/report/` e gera, a partir dele, tanto o dashboard quanto o Markdown exportado, o que garante que tela e exportação nunca divirjam. A segurança se apoia em três pontos: o `config.json` gravado com permissão restrita, a captura de credenciais isolada num processo com tempo máximo e o servidor local preso ao loopback e protegido contra CSRF. As dívidas que restam são pequenas e estão listadas acima, e a evolução possível para uma extensão de navegador está descrita em [`browser-extension.md`](browser-extension.md).
