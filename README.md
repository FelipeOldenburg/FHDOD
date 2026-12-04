<p align="center">
  <img src="public/assets/fhdod-logo.png" alt="Fundação Hospitalar Dr. Oswaldo Diesel — FHDOD" width="300">
</p>

<h1 align="center">FHDOD · Experiência do paciente</h1>

<p align="center">
  <strong>Escutar cada paciente. Acompanhar cada setor. Melhorar o cuidado.</strong><br>
  Pesquisas de satisfação e gestão da experiência hospitalar.<br>
  <sub>🏥 Fundação Hospitalar Dr. Oswaldo Diesel · Em desenvolvimento · Aplicação web responsiva</sub>
</p>

<p align="center">
  <a href="#o-projeto">O projeto</a> ·
  <a href="#telas">Telas</a> ·
  <a href="#instalacao">Instalação</a> ·
  <a href="#acessos">Acessos</a> ·
  <a href="#documentacao">Documentação</a>
</p>

<p align="center">
  <img src="docs/assets/hospital-banner.svg" alt="Cuidar começa por ouvir. Experiência do paciente e gestão por setor no FHDOD." width="100%">
</p>

<p align="center">
  <img src="docs/assets/technology-stack.svg" alt="React 19 · TypeScript 7 · Node.js 24 ou superior · PostgreSQL · Vite 8" width="820">
</p>

<a name="o-projeto"></a>

## ❤️ O projeto

O **FHDOD** organiza a escuta dos pacientes em uma pesquisa digital por setor. As respostas alimentam indicadores e manifestações que ajudam a equipe a acompanhar a experiência de atendimento.

| 🫶 Para quem responde | 🏥 Para cada setor | 📊 Para a gestão |
| --- | --- | --- |
| Questionário sem login, uma pergunta por tela e avaliações com carinhas. | Um administrador próprio, perguntas do setor e acesso às suas respostas. | Indicadores, filtros e acompanhamento dos setores conforme as permissões. |

<p align="center">
  <strong>Cada resposta ajuda a cuidar.</strong><br>
  <picture>
    <img src="docs/assets/ezgif-765eb357ca937745.gif" alt="Traçado vermelho de um batimento cardíaco animado, sobre fundo transparente." width="320">
  </picture><br>
</p>


### O que já está funcionando

- **🔗 Pesquisa por setor:** URL pública e QR Code para responder pelo celular ou tablet.
- **💬 Escuta simples:** uma pergunta por tela; somente a nota NPS, de 0 a 10, é obrigatória.
- **🕒 Registro da experiência:** salvamento parcial, horário de cada resposta e data de atendimento separada.
- **📋 Formulários próprios:** perguntas configuráveis por setor, com versões que preservam o significado das respostas anteriores.
- **📈 Acompanhamento:** indicadores, filtros por período e setor e exportação XLSX conforme o perfil.
- **🤝 Ouvidoria:** manifestações com situação, notas internas e histórico próprios.
- **🔐 Acesso definido por função:** cinco perfis, permissões aplicadas na API e registro de auditoria.

Após o envio confirmado, a tela de agradecimento retorna ao início em **10 segundos por padrão**. O Super Admin pode ajustar esse tempo; o botão **Finalizar** permite voltar antes. **Preciso de mais tempo** pausa esse retorno para permitir a leitura da confirmação, e **Retomar retorno automático** inicia novamente a espera.

A pesquisa identifica as perguntas e mensagens para leitores de tela, mantém o foco no título de cada etapa e permite responder pelo teclado. Ao escolher Muito ruim ou Ruim, ou uma nota NPS de 0 a 6, o paciente pode escrever o comentário geral e informar contato antes de continuar. Nas demais alternativas a pesquisa avança automaticamente. Notas, respostas e comentários são salvos enquanto o paciente preenche a pesquisa e permanecem como parciais se ela não for enviada. Telefone e pedido de retorno são enviados somente ao concluir; o comentário só gera uma manifestação na conclusão. Se o salvamento falhar, a tela oferece nova tentativa. A saída imediata ou a perda de conexão podem impedir o salvamento da última edição; a retomada após fechar a página não está disponível. Sugestões opcionais e contextuais podem ser combinadas ao texto existente, editadas ou apagadas pelo paciente. Texto ampliável, contraste, foco visível e controles de toque também fazem parte desse fluxo.

Os testes de interface `src/frontend/tests/patient-survey.html`, `src/frontend/tests/patient-partial.html?kind=comment`, `src/frontend/tests/patient-partial.html?kind=text` e `src/frontend/tests/mobile-navigation.html`, `src/frontend/tests/floating-help.html`, `src/frontend/tests/patient-context.html`, `src/frontend/tests/patient-pending-rating.html`, `src/frontend/tests/patient-draft-race.html` e `src/frontend/tests/patient-draft-race.html?reset` verificam os fluxos em um navegador com o servidor Vite em execução, usando dados fictícios.

**Ouvir tela**, no cabeçalho da pesquisa, lê as instruções e alternativas desde as boas-vindas até a confirmação. O backend do FHDOD gera o áudio com a [voz neural Faber, do Piper](https://huggingface.co/rhasspy/piper-voices/blob/661e39caff61dcfcbbd2178a7c2dd0144b858b0e/pt/pt_BR/faber/medium/MODEL_CARD), em português do Brasil. O navegador reproduz o áudio como mídia. O botão permite cancelar a espera ou parar a reprodução, e mudar de etapa também a encerra. Valores preenchidos, como comentários e telefone, ficam fora do texto enviado para gerar o áudio. Ouvir a confirmação pausa o retorno automático.

<a name="telas"></a>

## 🖥️ Conheça as telas

> As capturas abaixo são do **ambiente de demonstração, com dados fictícios**.

### Painel administrativo

Indicadores, avaliações e acompanhamento da experiência do paciente em uma visão por setor e período.

[![Painel administrativo do FHDOD com indicadores e filtro de setor, usando dados fictícios.](docs/assets/painel-administrativo.jpg)](docs/assets/painel-administrativo.jpg)

### Questionário do paciente

Controles maiores, rótulos legíveis e cinco expressões para avaliar o atendimento. As demais perguntas podem ser puladas; apenas o NPS é obrigatório.

<p align="center">
  <picture>
    <img src="docs/assets/faces_reactions.gif" alt="Ilustração das cinco expressões de avaliação, do roxo ao verde." width="620">
  </picture><br>
  <sub>Cada avaliação faz parte da escuta. Ilustração de apresentação, sem dados de pacientes.</sub>
</p>

## 🩺 Como a experiência acontece

| Etapa | No sistema |
| --- | --- |
| **1 · Acessar** | O paciente abre o link ou o QR Code do setor, sem precisar entrar com uma conta. |
| **2 · Responder** | Informa o contexto do atendimento, se souber, e responde uma pergunta por vez. |
| **3 · Recomendar** | Escolhe uma nota NPS de 0 a 10, a única resposta obrigatória. |
| **4 · Compartilhar** | Pode deixar um comentário e solicitar retorno da ouvidoria. |
| **5 · Acompanhar** | A equipe consulta os registros, os indicadores e as manifestações conforme seu acesso. |

<a name="instalacao"></a>

## 🚀 Comece por aqui

**Para entrega em VPS ou execução com Docker:** siga o [guia de implantação](docs/docker.md). Ele cobre aplicação e PostgreSQL persistente, primeiro administrador, HTTPS, atualização, backup e banco externo. O desenvolvimento local abaixo continua disponível.

**Requisitos:** Node.js **24 ou superior**, npm, Git e uma instância PostgreSQL.

```powershell
git clone https://github.com/FelipeOldenburg/FHDOD.git
cd FHDOD
npm install
Copy-Item .env.example .env
# Preencha DATABASE_URL no .env com seu banco, usuário e senha.
npm run dev
```

Abra **[http://127.0.0.1:5173](http://127.0.0.1:5173)**.

Crie antes o banco PostgreSQL `fhdod` na sua instância. A API aplica migrações versionadas ao iniciar, preservando instalações PostgreSQL existentes. O Vite encaminha `/api` para a API própria em `127.0.0.1:3001`; a conexão usa `DATABASE_URL`, lida do `.env` na raiz ou do ambiente do processo. Se já existir um `.env`, edite-o sem sobrescrever suas configurações. Senhas com caracteres reservados na URL, como `@`, devem ser codificadas no formato de URL.

Se `DATABASE_URL` não estiver preenchida, `npm run dev` encerra antes de iniciar os servidores. Isso evita a interface aberta com erros `502` no proxy. No modo demo, é exigida `FHDOD_DEMO_DATABASE_URL`, sem usar o banco principal como alternativa.

Para manter os dados locais existentes, pare a aplicação SQLite e rode a migração para um PostgreSQL vazio:

```sh
npm run db:migrate -- data/fhdod.sqlite
```

O comando usa `DATABASE_URL`, mantém o arquivo SQLite intacto e cancela se encontrar dados nas tabelas do PostgreSQL. Para migrar a demonstração, configure `FHDOD_DEMO_DATABASE_URL` e selecione explicitamente o modo demo:

```powershell
$env:FHDOD_DEMO="1"
npm run db:migrate -- data/demo.sqlite
Remove-Item Env:FHDOD_DEMO
```

Nesse modo, o comando exige `FHDOD_DEMO_DATABASE_URL` e não usa `DATABASE_URL` como alternativa. A importação verifica o destino vazio e copia os dados em uma transação; se falhar, os dados importados e as mudanças nos triggers são revertidos.

### Primeiro acesso

1. Abra a aplicação localmente e informe nome, e-mail e a senha pessoal do **Super Admin**.
2. Use uma senha de **12 a 128 caracteres**. Como ela é definida pelo próprio Super Admin, o painel é liberado imediatamente após a configuração.
3. Cadastre os setores e seus administradores pela tela **Setores**.
4. Configure as perguntas e compartilhe a URL ou o QR Code do questionário com os pacientes.

**Não existem credenciais fixas.** A configuração inicial exige acesso local ao servidor. O paciente usa uma URL no formato `/avaliar/<slug-do-setor>`, sem login administrativo.

<details>
<summary><strong>🧪 Explorar com dados fictícios</strong></summary>

Configure um banco PostgreSQL separado em `FHDOD_DEMO_DATABASE_URL`, depois encerre a execução anterior e use:

```sh
npm run dev:demo
```

Esse modo usa o banco indicado por **`FHDOD_DEMO_DATABASE_URL`**, separado do banco padrão, e identifica a demonstração na interface. Também exige a criação do primeiro administrador.

Não aponte a variável de demonstração para o banco com dados reais.

</details>

<details>
<summary><strong>📦 Executar o build local</strong></summary>

```sh
npm run build
npm start
```

Abra **[http://127.0.0.1:3001](http://127.0.0.1:3001)**. A API serve os arquivos gerados em `dist/`.

Os servidores escutam somente no endereço local.

</details>

<a name="acessos"></a>

## 🔑 Acessos e responsabilidades

| Perfil | Responsabilidade |
| --- | --- |
| **Super Admin** | Administra usuários, setores, configurações e pesquisas; acompanha todos os setores. |
| **Admin de Setor** | Um único login por setor, com acesso às perguntas e respostas daquele setor. |
| **Gestão** | Consulta indicadores dos setores associados à conta. |
| **Ouvidoria** | Acompanha manifestações e contatos dos setores autorizados. |
| **Visualizador** | Consulta indicadores dos setores associados à conta. |

### Cadastro e recuperação de acesso

- Na tela **Setores**, o Super Admin informa o setor e o e-mail do administrador. A API cria o setor e a conta juntos; se houver erro, nenhum dos dois é salvo.
- A senha temporária aparece **uma única vez** e deve ser trocada no primeiro login. Setores antigos sem conta ficam pendentes de configuração, sem credenciais preenchidas automaticamente.
- Super Admin e Admin de Setor usam a **mesma tela de login**. A conta autenticada define as permissões.
- Desativar a conta ou o setor bloqueia o acesso e as sessões existentes. Redefinir a senha também invalida as sessões anteriores.
- A tela **Usuários** administra os demais perfis e permite editar acessos. O perfil e o vínculo de um Admin de Setor válido permanecem fixos; vínculos antigos incorretos podem ser corrigidos sem excluir respostas.

**Os registros originais são preservados:** respostas enviadas e comentários dos pacientes não podem ser alterados pelos administradores, incluindo o Super Admin. A ouvidoria trabalha com suas próprias notas e seu histórico.

## 🛠️ Tecnologia e organização

| Camada | Implementação |
| --- | --- |
| **Interface** | React 19, TypeScript 7 e Vite 8. |
| **API** | Node.js, servidor HTTP, controllers por domínio e permissões aplicadas no servidor. |
| **Persistência** | PostgreSQL com o driver `pg`. |
| **Interface visual** | Inter local, ícones Lucide e marca institucional. |
| **Exportação** | ExcelJS carregado sob demanda para gerar XLSX no navegador. |
| **Verificações** | Testes integrados com o executor nativo do Node.js. |

```text
src/
├── backend/
│   ├── app.mjs          # composição da aplicação e ciclo do servidor
│   ├── routes/          # métodos, URLs e controllers correspondentes
│   ├── controllers/     # entrada e saída HTTP, cookies e códigos de resposta
│   ├── services/        # regras por domínio e coordenação das transações
│   ├── middleware/      # autenticação, permissões, JSON, origem e limites
│   ├── models/          # conexão PostgreSQL, execução SQL e transações
│   │   └── migrations/  # evolução versionada do schema e integridade
│   └── tests/           # testes HTTP, banco, migração e concorrência
├── frontend/
│   ├── app/             # entrada e composição React
│   ├── views/           # telas e páginas
│   ├── components/      # componentes reutilizáveis
│   ├── controllers/     # composição dos filtros usados nas consultas
│   ├── models/          # tipos usados pela interface
│   ├── services/        # cliente HTTP e erros da API
│   └── styles/          # CSS
└── shared/
    └── contracts.ts     # perfis, tipos de pergunta e valores do contrato
```

As rotas apenas mapeiam endpoints. Controllers traduzem requisições e respostas; não executam SQL. Services aplicam as regras e coordenam operações atômicas usando o model de acesso ao PostgreSQL. Não recebem objetos HTTP. O `app.mjs` conecta esses módulos e controla a inicialização e o encerramento. O frontend não importa módulos do backend; contratos comuns ficam em `shared/` e podem ser usados pelo Node.js 24 e pelo TypeScript da interface.

As migrações são registradas em `schema_migrations` e executadas uma vez, sob trava transacional. Funções e triggers deixam de ser recriados em cada inicialização. Cadastros de contas, envios e histórico da ouvidoria também são protegidos contra gravações simultâneas.

`GET /api/health` verifica o PostgreSQL e retorna `503` quando o banco está indisponível. A API fornece `X-Request-Id` e inclui esse identificador nos erros internos do servidor, sem expor detalhes do banco na resposta. Conexões aguardam até 5 segundos e consultas até 15 segundos por padrão; parâmetros explícitos na URL PostgreSQL podem substituir esses valores.

### Testar rotas no Swagger UI

Configure `FHDOD_TEST_DATABASE_URL` no `.env` com um PostgreSQL de teste cujo usuário possa criar esquemas. Na raiz do projeto, execute:

```sh
npm ci
npm run swagger
```

Abra o [Swagger UI em 127.0.0.1:4177](http://127.0.0.1:4177/swagger). O comando sobe a API e o Swagger no mesmo endereço, em um esquema temporário com setores, pesquisas e avaliações fictícias. Ao encerrar pelo terminal com `Ctrl+C`, o esquema da sessão é removido.

1. Em **Saúde**, abra `GET /api/health`, clique em **Try it out** e depois em **Execute**. O resultado esperado é **200** com `"ok": true`.
2. Em **Sessão**, execute `GET /api/auth/setup`. Se `needsSetup` for `true`, execute `POST /api/auth/setup` com o exemplo. Isso cria o administrador fictício e já abre a sessão. Para entrar de novo use `POST /api/auth/login` com o e-mail e a senha definidos na configuração inicial.
3. Execute `GET /api/sectors` ou `GET /api/auth/me` para conferir a sessão. O navegador envia o cookie automaticamente. Depois de `POST /api/auth/logout`, essas rotas devem responder **401**.
4. Para testar uma avaliação, execute `GET /api/public/sectors/{slug}` com `pronto-atendimento`. Use `sector.id` no início da avaliação e os identificadores e o token retornados pela API nas etapas seguintes.

A [especificação OpenAPI](docs/openapi.json) também pode ser [aberta ou baixada no laboratório](http://127.0.0.1:4177/openapi.json).

<details>
<summary><strong>⚙️ Variáveis de ambiente</strong></summary>

Os comandos `npm run dev`, `npm run dev:demo`, `npm start`, `npm test` e `npm run db:migrate` carregam o **`.env` na raiz do projeto** usando o suporte nativo do Node.js. Variáveis já definidas no ambiente do processo têm prioridade. Após editar o `.env`, reinicie o comando. O arquivo é ignorado pelo Git; `.env.example` contém apenas um modelo sem credenciais reais.

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | URL de conexão da instância PostgreSQL principal. |
| `FHDOD_DEMO_DATABASE_URL` | URL de conexão PostgreSQL exclusiva para a demonstração. |
| `FHDOD_TEST_DATABASE_URL` | URL de um banco de teste isolado para os testes integrados. |
| `FHDOD_DEMO=1` | Ativa a demonstração; `dev:demo` já configura essa variável. |
| `PORT` | Porta da API, com padrão `3001`. O proxy do Vite está configurado para `3001`. |
| `HOST` | Endereço de escuta, com padrão local `127.0.0.1`; a imagem Docker usa `0.0.0.0`. |
| `FHDOD_ORIGIN` | Origem adicional aceita na proteção contra requisições entre sites. |
| `FHDOD_COOKIE_SECURE=1` | Exige HTTPS para envio do cookie de sessão. |

O banco local, os arquivos de ambiente e as dependências instaladas ficam fora do versionamento.

</details>

<details>
<summary><strong>✅ Comandos e cobertura dos testes</strong></summary>

```powershell
$env:FHDOD_TEST_DATABASE_URL="postgresql://usuario:senha@localhost:5432/fhdod_test"
npm test
```

Os testes integrados cobrem os cinco perfis, isolamento de setores, troca e redefinição de senha, preservação de respostas e versões, indicadores, NPS, distribuição das avaliações, proteção contra requisições entre sites, datas em São Paulo e auditoria de exportações. Configure `FHDOD_TEST_DATABASE_URL` para executá-los; cada teste cria e remove seu próprio schema. Sem essa variável, a validação falha explicitamente em vez de terminar com todos os testes pulados. A suíte também verifica a migração SQLite, rollback, destino demo, concorrência dos cadastros e envios e preservação do histórico da ouvidoria.

Com o Vite em execução, abra `/src/frontend/tests/read-aloud.html` para verificar a leitura em voz alta. O resultado esperado é **PASSOU**. Esse teste simula o player e cobre as cinco etapas, privacidade dos campos, parada, falha e nova tentativa. O teste da API verifica o WAV e as requisições parciais usadas por navegadores móveis.

| Comando | Finalidade |
| --- | --- |
| `npm run dev` | Iniciar o ambiente local de desenvolvimento. |
| `npm run dev:demo` | Iniciar com dados fictícios em banco separado. |
| `npm run build` | Verificar os tipos e gerar o build da interface. |
| `npm start` | Servir o build local pela API. |
| `npm test` | Executar os testes integrados. |
| `npm run db:migrate -- caminho.sqlite` | Migrar SQLite para o PostgreSQL configurado. |

O override de `uuid` mantém a correção da dependência transitiva usada pelo ExcelJS sem reduzir sua versão.

</details>

<a name="documentacao"></a>

## 📚 Documentação e próximos passos

- **[Contexto do produto](PRODUCT.md):** usuários, objetivos, regras e decisões em aberto.
- **[Sistema visual](DESIGN.md):** cores, tipografia, componentes e comportamento da interface.
- **[Referência no Figma](https://www.figma.com/design/KarxSPvzNUwEGQgLbMbhB2):** base visual fornecida para o projeto.
- **[Histórico do desenvolvimento](https://github.com/FelipeOldenburg/FHDOD/commits/main/):** evolução do projeto por alteração.
- **TV Wall:** prévia administrativa em `/tv-wall` e telas vinculadas por código em `/tv`. Cada dispositivo recebe acesso próprio, pode exibir setores e indicadores diferentes e continua independente das demais TVs.

### Vincular uma televisão

1. O Super Admin abre **Configurações → Dispositivos TV Wall** ou `/tv-dispositivos`.
2. Cadastra a tela, escolhe período, intervalo de atualização, setores, indicadores e o setor da pesquisa exibida no QR Code.
3. Na televisão, abre `/tv` e informa o código de 6 dígitos. O código é válido por 10 minutos e funciona uma única vez.

A televisão não recebe credenciais administrativas. A vinculação usa um token próprio em cookie protegido; revogar ou gerar um novo código para um dispositivo não desconecta as outras telas. O painel administrativo também mostra o estado da conexão e o último acesso de cada TV.

### Importar escalas médicas

1. O Super Admin abre **Configurações → Escalas médicas** ou `/escalas`.
2. Baixa o modelo e preenche as colunas `Data`, `Início`, `Fim`, `Setor` e `Profissional`. `CRM` e `Especialidade` são opcionais.
3. Importa o arquivo `.xlsx`. A importação é validada por inteiro e registrada na auditoria.

Quando a avaliação possui data e horário do atendimento, o detalhe cruza a informação com os plantões do setor. Se o paciente não informar a hora e responder no mesmo dia do atendimento, o sistema usa a hora de início da avaliação como estimativa e identifica isso na tela. O resultado indica presença em escala; não atribui responsabilidade individual automaticamente.

### Em desenvolvimento

Os itens abaixo **ainda não estão implementados**:

- [ ] Backup e retenção conforme a política institucional.
- [ ] Envio automático de e-mails.
- [ ] Relatórios em PDF.
- [ ] Recuperação local segura do acesso do único Super Admin.
- [ ] Paginação de listagens e exportação em lotes para históricos volumosos.
- [ ] Limites por cliente atrás de proxy e armazenamento compartilhado antes de usar múltiplas instâncias.

A consulta detalhada busca as respostas das perguntas em lote. O período selecionado ainda é carregado em memória. A política de retenção depende de definição institucional; a infraestrutura de produção e essas funcionalidades não são ativadas automaticamente.

<details>
<summary><strong>🎨 Créditos visuais e imagens</strong></summary>

A marca em `public/assets/fhdod-logo.png` veio do **[site oficial da FHDOD](https://www.fhdod.com.br/images/logo.png)** e foi preservada. A inspeção do Figma ocorreu pelo navegador: o conector exigia acesso de editor e não forneceu automaticamente contexto nem assets.

As carinhas da interface são SVGs recriados por aproximação da referência de avaliação enviada durante o desenvolvimento. As capas, os símbolos e os GIFs deste README são gráficos de apresentação, sem representar dados clínicos ou resultados reais. As duas capturas da aplicação usam dados fictícios.

O GIF de pulso é o arquivo **Gigaton Sticker by Pearl Jam.gif**, fornecido para este README e preservado sem alterações.

As imagens ficam no próprio repositório. A animação do pulso se repete e tem uma versão estática para leitura com menos movimento; a animação de avaliações é breve e se repete.

</details>

---

<p align="center">
  <strong>🏥 Cuidar começa por ouvir.</strong><br>
  <sub>Fundação Hospitalar Dr. Oswaldo Diesel · Experiência do paciente</sub>
</p>
