# Guia de contribuição — Gestor de Caronas

Obrigado por contribuir com o Gestor de Caronas! Este documento define como organizar o desenvolvimento, os commits, as branches e os pull requests do projeto.

O repositório reúne o aplicativo mobile e os recursos do backend. O objetivo do ciclo atual é entregar, em **7 dias corridos**, um MVP funcional para validação em um piloto fechado. Por isso, as contribuições devem ser pequenas, integráveis diariamente e orientadas aos requisitos prioritários.

> **Regra principal:** preservar o fluxo essencial e a segurança dos dados é mais importante do que adicionar funcionalidades fora do escopo.

## 1. Contexto e escopo do MVP

O MVP organiza **caronas entre usuários** que se deslocam na região de Camaçari, Dias d’Ávila e Simões Filho — Bahia. Motoristas publicam viagens avulsas; passageiros consultam ofertas e reservam um assento. Depois da confirmação da reserva, as partes podem conversar pelo WhatsApp.

### Funcionalidades prioritárias (P0)

- Cadastro, login, logout e persistência segura da sessão.
- Perfil básico com nome de exibição e telefone/WhatsApp.
- Publicação de uma viagem por oferta, com origem, destino, pontos públicos, data, horário, turno, vagas e informações básicas do veículo.
- Listagem de viagens futuras, abertas e com vagas disponíveis.
- Filtros combináveis por data, turno, bairro/origem e destino.
- Tela de detalhes da viagem.
- Reserva de **um assento por passageiro**, com bloqueio de auto-reserva, duplicidade e falta de vagas.
- Cancelamento da própria reserva, com devolução da vaga uma única vez.
- Área de minhas viagens para o motorista e minhas reservas para o passageiro.
- Cancelamento de uma viagem pelo motorista, bloqueando novas reservas.
- Acesso ao WhatsApp do motorista somente após uma reserva ativa.

### Funcionalidades secundárias (P1)

ViaCEP para auxiliar o preenchimento de pontos públicos por CEP e visualização de reservas recebidas pelo motorista podem ser implementados se os fluxos P0 estiverem concluídos e testados. Não comprometa os requisitos críticos para incluir itens P1.

### Fora do escopo deste ciclo

Não inclua, neste MVP, fretamento empresarial, rotas recorrentes automáticas, mapas ou rastreamento GPS em tempo real, chat próprio, notificações push, painel administrativo completo, verificação documental automatizada, aplicativo web separado, publicação iOS ou processamento de pagamentos.

O aplicativo **não processa Pix e não confirma pagamentos**. Qualquer contribuição ou rateio é combinado diretamente entre os usuários. Não implemente estados ou telas que indiquem pagamento confirmado.

## 2. Organização do repositório

O front-end e os recursos do backend devem permanecer versionados no mesmo repositório, mas organizados em áreas distintas. A estrutura abaixo é a referência para localizar cada responsabilidade; adapte os caminhos se o repositório já tiver uma organização equivalente.

```text
/
├── apps/
│   └── mobile/                 # React Native + Expo + TypeScript
│       ├── app/                # Rotas e telas (Expo Router)
│       └── src/
│           ├── components/     # Componentes reutilizáveis
│           ├── features/       # auth, rides, bookings, profile
│           ├── lib/            # Clientes e integrações (Supabase, ViaCEP)
│           ├── types/          # Tipos TypeScript
│           ├── utils/          # Funções auxiliares
│           ├── validations/    # Validações de formulários e dados
│           └── constants/     # Constantes da aplicação
├── packages/
│   └── backend/                # Recursos versionados do backend Supabase
│       └── supabase/
│           ├── migrations/     # Migrações SQL versionadas
│           └── seed.sql        # Dados de desenvolvimento, se necessários
├── .gitignore
├── .env.example
└── README.md
```

O backend deste MVP é gerenciado pelo **Supabase**: Auth, PostgreSQL, Data API, políticas RLS e funções RPC. Portanto, `packages/backend` organiza os recursos de banco e configuração do Supabase; não representa necessariamente um servidor Node.js independente. O aplicativo mobile consome os serviços pelo SDK oficial `supabase-js`.

### Responsabilidade por área

| Área | Responsabilidade |
|---|---|
| `apps/mobile/` | Telas, navegação, formulários, filtros, sessão, estados de interface e deep links. |
| `packages/backend/supabase/migrations/` | Tabelas, relacionamentos, índices, constraints, funções RPC, políticas RLS e demais alterações do banco. |
| `packages/backend/supabase/seed.sql` | Dados fictícios para desenvolvimento e testes, sem dados pessoais reais. |
| Documentação na raiz | Instalação, configuração, decisões técnicas, limitações e instruções de demonstração. |

Mantenha a lógica organizada por funcionalidade. Evite concentrar regras de autenticação, viagens, reservas e perfil em um único arquivo. Tipos e contratos usados na comunicação entre o mobile e o backend devem permanecer consistentes.

## 3. Organização da equipe e rotina de desenvolvimento

A equipe é composta por duas pessoas. A divisão abaixo reduz conflitos e deixa claras as responsabilidades iniciais, mas **não impede colaboração ou revisão cruzada**.

| Frente | Responsabilidade principal |
|---|---|
| Pessoa A — Mobile / UX | Estrutura Expo, navegação, telas, componentes, formulários, filtros, estados de carregamento/erro/vazio e integração visual com o Supabase. |
| Pessoa B — Backend / dados / API | Modelo PostgreSQL, migrations, Auth, RLS, constraints, índices, funções RPC, consultas e proteção dos dados privados. |

### Acordos de integração

1. **Definam os contratos antes de integrar.** Combinem nomes de tabelas, campos, enums/status, parâmetros e retornos das funções RPC, além dos tipos consumidos pelo mobile.
2. **Trabalhem em branches curtas.** Evitem acumular vários dias de alterações sem integração.
3. **Integre diariamente.** Ao final de cada dia, o estado integrado deve continuar executável ou ter seus bloqueios documentados.
4. **Avisem sobre mudanças compartilhadas.** Alterações em schema, tipos, autenticação, políticas RLS ou contratos de API devem ser comunicadas antes de serem consumidas pela outra frente.
5. **Registrem decisões relevantes.** Se uma decisão mudar o escopo, o modelo de dados ou um fluxo, atualizem a documentação correspondente.
6. **Façam uma sincronização diária curta.** Informem o que foi concluído, o próximo objetivo e os bloqueios que podem afetar a outra pessoa.

### Marcos sugeridos para os 7 dias

| Dia | Prioridade de desenvolvimento | Resultado esperado |
|---|---|---|
| 1 | Estrutura do repositório, Expo, navegação inicial, projeto Supabase, modelo de dados e ambiente. | Aplicativo inicial executável e Supabase conectado. |
| 2 | Autenticação, sessão, perfil básico, tabela de contatos e políticas iniciais de RLS. | Cadastro/login e perfil persistidos com permissões verificadas. |
| 3 | Publicação, listagem e filtros de viagens; schema, constraints, índices e consultas. | Motorista publica e passageiro localiza ofertas. |
| 4 | Detalhes, minhas viagens/reservas, reserva e cancelamento via RPC transacional. | Fluxo de reserva integrado e regras críticas protegidas no banco. |
| 5 | WhatsApp, proteção de contato, mensagens de erro e, se houver folga, ViaCEP. | Integrações e privacidade mínima concluídas. |
| 6 | Testes de jornada, RLS, regras de negócio, concorrência e correção de bugs. | Versão candidata sem bugs críticos conhecidos. |
| 7 | Migrations finais, variáveis, build Android, smoke tests, documentação e demonstração. | MVP demonstrável e backlog pós-MVP registrado. |

Se houver atraso, retire primeiro o ViaCEP (P1) e depois funcionalidades secundárias de gestão. **Não corte** RLS, reserva transacional, validação de capacidade ou proteção do telefone.

## 4. Configuração do ambiente

Consulte o `README.md` do repositório para os comandos exatos de instalação e execução. Como scripts e gerenciador de pacotes dependem da configuração efetiva do projeto:

- Use o gerenciador de pacotes definido pelo projeto e respeite o lockfile versionado.
- Instale as dependências a partir do diretório do aplicativo mobile.
- Configure as variáveis locais com base no `.env.example`.
- Use um projeto/ambiente Supabase de desenvolvimento para testar migrations e políticas.
- Execute o aplicativo em Android real ou emulador compatível, que é a plataforma prioritária de validação do MVP.

Não adicione valores reais de ambiente ao `.env.example`. O arquivo deve conter somente os nomes das variáveis necessárias e valores ilustrativos não sensíveis.

## 5. Padrão de branches

A branch `main` deve permanecer em estado integrado, revisado e demonstrável. Para este projeto de curta duração, use branches de curta vida e abra pull requests diretamente para `main`; não é necessário manter uma branch `develop` de longa duração.

Padrões de nome:

```text
feature/<assunto>
fix/<assunto>
docs/<assunto>
chore/<assunto>
test/<assunto>
```

Exemplos:

```text
feature/auth-login
feature/rides-search-filters
feature/bookings-reserve-seat
fix/bookings-release-seat-once
docs/setup-instructions
chore/supabase-rls-policies
test/bookings-concurrency
```

Boas práticas:

- Crie a branch a partir da versão atualizada de `main`.
- Trabalhe em uma única funcionalidade ou correção por branch.
- Sincronize a branch com `main` antes de concluir o PR, resolvendo conflitos com cuidado.
- Não envie diretamente para `main`.
- Exclua a branch depois do merge, quando não houver motivo para mantê-la.

## 6. Padrão de commits

Use **Conventional Commits** para manter o histórico legível. Escreva a mensagem em português ou inglês, mas mantenha o tipo e o escopo consistentes em todo o repositório. Prefira mensagens curtas, específicas e no imperativo.

Formato:

```text
<tipo>(<escopo>): <descrição objetiva>
```

Tipos recomendados:

| Tipo | Quando utilizar |
|---|---|
| `feat` | Nova funcionalidade. |
| `fix` | Correção de comportamento incorreto. |
| `refactor` | Reorganização interna sem mudar o comportamento esperado. |
| `test` | Inclusão ou alteração de testes. |
| `docs` | Documentação. |
| `style` | Formatação ou ajustes que não alteram a lógica. |
| `chore` | Configuração, dependências e tarefas de manutenção. |
| `perf` | Melhoria de desempenho. |

Exemplos:

```text
feat(auth): implementa cadastro e login
feat(rides): adiciona filtros por data e turno
feat(bookings): integra reserva com RPC reserve_seat
fix(bookings): impede devolução duplicada de vaga
chore(supabase): adiciona políticas RLS para contatos
test(bookings): cobre disputa pela última vaga
docs: documenta configuração do ambiente
```

Regras para commits:

- Faça commits pequenos, cada um representando uma alteração lógica.
- Não misture refatoração extensa, alteração funcional e formatação sem necessidade.
- Não use mensagens vagas como `ajustes`, `corrige`, `final`, `teste` ou `coisas`.
- Não inclua arquivos temporários, builds, logs, dependências instaladas ou segredos.
- Antes de commitar, revise `git status` e o conteúdo do diff.

## 7. Pull requests (PRs)

Todo PR deve ter como destino `main` e ser revisado pela outra pessoa da dupla. Mesmo em um time pequeno, a revisão cruzada ajuda a identificar falhas de integração, regras de negócio quebradas e exposição indevida de dados.

### Título

Use o mesmo padrão dos Conventional Commits:

```text
feat(rides): adiciona publicação de caronas
fix(bookings): corrige cancelamento de reserva
```

### Descrição obrigatória

Todo PR deve explicar:

1. **Objetivo:** o que foi implementado ou corrigido?
2. **Requisito relacionado:** informe o identificador do requisito, quando aplicável (por exemplo, RF-03, RF-07 ou RNF-01).
3. **Alterações:** quais telas, funções, tabelas, políticas ou arquivos foram modificados?
4. **Como testar:** passos objetivos para reproduzir e validar a alteração.
5. **Impacto no backend:** informa se há migration, mudança de schema, policy RLS, constraint, índice ou função RPC.
6. **Evidências:** inclua screenshots ou gravações curtas para alterações de interface, quando útil.
7. **Riscos ou pendências:** liste limitações conhecidas e tarefas que ficaram para depois.

### Checklist do autor

- [ ] O PR resolve um objetivo delimitado e está relacionado ao escopo do MVP.
- [ ] O código segue a organização existente e não introduz dependências desnecessárias.
- [ ] Foram executadas as verificações e os testes relevantes.
- [ ] Estados de carregamento, vazio e erro foram considerados quando aplicável.
- [ ] Regras de validação também são protegidas no backend quando necessário.
- [ ] Migrations SQL foram incluídas e estão versionadas, se houve alteração no banco.
- [ ] RLS e permissões foram revisadas, se houve alteração em dados expostos pela API.
- [ ] Nenhuma chave, senha, token ou dado pessoal real foi incluído.
- [ ] A documentação e o `.env.example` foram atualizados, se necessário.
- [ ] O aplicativo continua iniciando e o diff não contém arquivos acidentais.

### Checklist do revisor

- [ ] A implementação atende ao requisito descrito no PR.
- [ ] O fluxo funciona com usuário autenticado e trata falhas de rede/API.
- [ ] As regras críticas não dependem somente do estado local do aplicativo.
- [ ] Não há exposição pública de telefone ou outros dados privados.
- [ ] Alterações de banco são compatíveis com o código mobile e não apagam dados indevidamente.
- [ ] O PR não amplia o escopo sem acordo explícito da dupla.

O PR pode ser aprovado quando as verificações aplicáveis estiverem concluídas e não houver bloqueios. Se uma alteração for urgente, mantenha o PR pequeno e registre qualquer teste manual ou limitação que não tenha sido possível cobrir.

## 8. Diretrizes de implementação

### 8.1 Mobile

- Utilize React Native, Expo, TypeScript e Expo Router, conforme a base configurada no projeto.
- Organize telas e lógica por funcionalidade (`auth`, `rides`, `bookings` e `profile`).
- Defina tipos para entidades e respostas do backend; evite `any` quando for possível tipar corretamente.
- Valide formulários antes do envio e apresente mensagens compreensíveis.
- Trate estados de carregamento, lista vazia, erro de rede, sessão expirada, falta de vagas e viagem cancelada.
- Faça filtros no backend, com paginação ou limite de resultados; não carregue todas as ofertas para filtrá-las apenas no dispositivo.
- Exiba datas e horários no fuso `America/Bahia`. Preserve o fuso ao armazenar e transmitir timestamps.
- O botão do WhatsApp só deve ser disponibilizado depois de a reserva ativa ter sido confirmada pelo backend.

### 8.2 Backend, banco de dados e API

- Versione toda alteração de estrutura ou regra do banco em `supabase/migrations/`.
- Não altere silenciosamente uma migration que já foi aplicada em outro ambiente; crie uma nova migration corretiva.
- Mantenha `Row Level Security (RLS)` habilitado em todas as tabelas acessíveis pela API e crie políticas explícitas para leitura e escrita.
- Use a identidade da sessão (`auth.uid()`) para validar o usuário. Não confie em `driver_id` ou `passenger_id` arbitrários enviados pelo cliente.
- Aplique constraints e índices para proteger integridade e apoiar os filtros usados nas consultas.
- Faça operações críticas por funções RPC com validação no banco, privilégios mínimos e comportamento transacional.
- Não dependa de uma consulta prévia feita pelo aplicativo para garantir disponibilidade de assentos.

### 8.3 Regras de negócio que não podem ser quebradas

- A viagem deve ter data e horário futuros ao ser publicada.
- A quantidade total de vagas deve ser um inteiro positivo; vagas disponíveis nunca podem ser negativas nem superar o total.
- Uma reserva corresponde a exatamente um assento.
- O motorista não pode reservar a própria viagem.
- Um passageiro não pode manter duas reservas ativas para a mesma viagem.
- Viagens canceladas ou sem vagas não aceitam novas reservas.
- A reserva deve validar a disponibilidade, atualizar a vaga e criar o registro de reserva na **mesma transação**. Duas solicitações simultâneas pela última vaga não podem ser confirmadas juntas.
- O cancelamento deve alterar o status e devolver a vaga uma única vez. Chamadas repetidas não podem aumentar a capacidade.
- Cancelar uma viagem bloqueia novas reservas; reservas existentes permanecem registradas para consulta e comunicação.
- O telefone do motorista não deve aparecer na busca pública. Seu acesso deve ser permitido somente ao participante com reserva ativa, conforme as políticas de acesso.
- Pontos de embarque e desembarque devem ser públicos e específicos. Não solicite nem publique endereço residencial.
- Não implemente processamento ou confirmação de Pix.

## 9. Segurança, privacidade e dados sensíveis

Esta aplicação lida com dados pessoais e informações de deslocamento. Toda contribuição deve aplicar o princípio da coleta mínima e preservar o controle de acesso.

- **Nunca** inclua a chave `service_role` do Supabase no aplicativo, em arquivos versionados, screenshots, logs ou exemplos. Essa chave ignora RLS.
- No aplicativo, utilize somente a URL do projeto e a chave publicável/anon apropriada, com RLS e permissões configuradas corretamente.
- Mantenha segredos em variáveis de ambiente locais. Arquivos `.env` reais devem permanecer fora do Git; versione apenas `.env.example` sem valores secretos.
- Não registre tokens, senhas, números de telefone, mensagens privadas ou outros dados pessoais em logs.
- Separe informações de contato dos dados públicos do perfil e restrinja sua leitura conforme a regra de reserva ativa.
- Utilize somente dados fictícios em seeds, screenshots, testes e documentação.
- Não solicite CPF, documentos, placa completa, dados de saúde ou endereço residencial no MVP sem necessidade aprovada e justificativa.
- Se identificar segredo ou dado pessoal exposto no histórico do Git, avise imediatamente a dupla e providencie a rotação/revogação da credencial; apagar o arquivo em um commit posterior não elimina a exposição do histórico.

## 10. Testes e validação

Durante o prazo de uma semana, priorize testes dos fluxos P0 e, especialmente, das regras de reserva, cancelamento e privacidade. Testes automatizados são bem-vindos; quando não forem viáveis no tempo disponível, registre a execução dos casos manuais abaixo.

| ID | Cenário | Resultado esperado |
|---|---|---|
| T-01 | Cadastro e login com credenciais válidas. | Sessão criada e perfil carregado. |
| T-02 | Publicar viagem no passado ou sem vagas. | Envio impedido e validação apresentada. |
| T-03 | Buscar por turno, origem e destino. | Somente ofertas compatíveis são exibidas. |
| T-04 | Reservar uma vaga disponível. | Reserva criada e disponibilidade reduzida em uma unidade. |
| T-05 | Dois usuários tentam reservar simultaneamente a última vaga. | Apenas uma reserva é confirmada. |
| T-06 | Motorista tenta reservar a própria viagem. | Operação recusada pelo backend. |
| T-07 | Usuário tenta reservar novamente a mesma viagem. | Reserva ativa duplicada recusada. |
| T-08 | Passageiro cancela uma reserva ativa. | Reserva cancelada e vaga devolvida exatamente uma vez. |
| T-09 | Usuário sem reserva ativa tenta consultar o telefone do motorista. | Acesso negado pela RLS. |
| T-10 | Passageiro com reserva ativa abre o WhatsApp. | Link abre a conversa com o contato correto e mensagem contextualizada. |
| T-11 | ViaCEP retorna CEP inexistente ou falha de rede. | Erro informado e preenchimento manual continua disponível. |
| T-12 | Usuário não autenticado tenta publicar ou reservar. | Ação bloqueada e usuário direcionado ao login. |

Ao testar RLS, valide também os cenários negativos: um usuário não deve conseguir ler ou alterar dados privados de outro sem a relação autorizada.

## 11. Definition of Done (DoD)

Uma funcionalidade ou entrega está pronta quando:

- [ ] Atende ao critério de aceite do requisito correspondente.
- [ ] Está integrada à branch `main` por meio de PR revisado.
- [ ] Funciona no Android real ou emulador validado, quando envolver o aplicativo.
- [ ] Trata carregamento, sucesso e erro de forma compreensível, quando aplicável.
- [ ] Possui testes automatizados ou casos manuais registrados para os riscos relevantes.
- [ ] Alterações de banco estão em migrations versionadas.
- [ ] RLS está habilitado e os testes básicos de acesso negativo foram executados.
- [ ] Reserva e cancelamento continuam protegidos por funções transacionais.
- [ ] Não há `service_role`, segredos ou dados pessoais reais no aplicativo ou no repositório.
- [ ] A documentação necessária foi atualizada.

### DoD da demonstração do MVP

A dupla deve conseguir demonstrar, de ponta a ponta:

```text
Cadastro / login
      → publicação de uma viagem
      → busca e filtros
      → detalhes da viagem
      → reserva de um assento
      → abertura do WhatsApp
      → cancelamento da reserva
```

A entrega também deve incluir as migrations finais, a configuração documentada do Supabase e um registro das limitações e riscos conhecidos.

## 12. Comunicação e decisões de escopo

- Use as issues do repositório (ou uma lista compartilhada acordada pela dupla) para registrar tarefas, bugs e decisões pendentes.
- Associe cada tarefa a um requisito ou a um problema observável sempre que possível.
- Sinalize bloqueios assim que surgirem, principalmente quando dependerem de alteração no contrato entre mobile e backend.
- Não adicione funcionalidades fora do escopo por iniciativa isolada. Discuta a mudança com a dupla e avalie o impacto no prazo.
- Durante esta semana, mantenha o foco nos requisitos P0. Funcionalidades adiadas devem ir para o backlog pós-MVP, não ser encaixadas às pressas no fluxo principal.

## 13. Referência de produto

As contribuições devem seguir o documento **Documento de Requisitos, Revisão Técnica e Planejamento do MVP — Gestor de Caronas e Fretados**, versão 1.0, de 02 de dezembro de 2026. Em caso de dúvida sobre funcionalidades, regras ou critérios de aceite, consulte principalmente as seções de escopo do MVP, requisitos funcionais e não funcionais, regras de negócio, arquitetura, planejamento de sete dias, estratégia de testes e Definition of Done.

Este guia define o processo de contribuição do repositório. Ele não substitui o documento de requisitos nem autoriza ampliar o escopo do MVP.
