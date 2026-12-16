# VaiJunto - Gestor de Caronas

Alunos: [Guilherme Lamarão](https://github.com/Guilherme-Lamarao) e [Higor Palmeira](https://github.com/HigorPalmeira)

Aplicativo mobile para organização de **caronas entre usuários** na região de **Camaçari, Dias d’Ávila e Simões Filho — Bahia**. O projeto reúne o aplicativo React Native (Expo) e os recursos versionados do backend Supabase em um único repositório.

O ciclo atual tem como objetivo entregar, em **7 dias corridos**, um MVP funcional para validação em um piloto fechado, com foco em **Android** (dispositivo real ou emulador compatível).

> **Aviso importante:** este aplicativo **não processa Pix e não confirma pagamentos**. Qualquer contribuição ou rateio é combinado diretamente entre os usuários.

## Sobre o fluxo principal

Motoristas publicam viagens avulsas informando trajeto, pontos públicos de embarque/desembarque, data, horário, turno, vagas e dados básicos do veículo. Passageiros consultam as ofertas, aplicam filtros e reservam **um assento por vez**. Após a confirmação da reserva pelo backend, o passageiro passa a ter acesso ao contato de **WhatsApp** do motorista.

Todas as datas e horários são exibidos e preservados no fuso horário `America/Bahia`.

## Escopo do MVP

### Funcionalidades prioritárias (P0)

- Cadastro, login, logout e persistência segura da sessão.
- Perfil básico com nome de exibição e telefone/WhatsApp.
- Publicação de uma viagem por oferta (origem, destino, pontos públicos, data, horário, turno, vagas e informações básicas do veículo).
- Listagem de viagens futuras, abertas e com vagas disponíveis.
- Filtros combináveis por data, turno, bairro/origem e destino (processados no backend, com paginação ou limite).
- Tela de detalhes da viagem.
- Reserva de **um assento por passageiro**, com bloqueio de auto-reserva, duplicidade e falta de vagas.
- Cancelamento da própria reserva, com devolução da vaga uma única vez.
- Áreas de **Minhas viagens** (motorista) e **Minhas reservas** (passageiro).
- Cancelamento de viagem pelo motorista, bloqueando novas reservas.
- Acesso ao WhatsApp do motorista somente após uma reserva ativa.

### Funcionalidades secundárias (P1)

Implementadas apenas se todos os fluxos P0 estiverem concluídos e testados:

- Integração com **ViaCEP** para auxiliar o preenchimento de pontos públicos por CEP.
- Visualização de reservas recebidas pelo motorista.

### Fora do escopo deste ciclo

- Fretamento empresarial e rotas recorrentes automáticas.
- Mapas ou rastreamento GPS em tempo real.
- Chat próprio e notificações push.
- Painel administrativo completo e verificação documental automatizada.
- Aplicativo web separado e publicação iOS.
- Processamento ou confirmação de pagamentos/Pix.

## Arquitetura e tecnologias

- **Mobile (`apps/mobile`):** React Native, Expo, TypeScript, Expo Router e SDK oficial `supabase-js`.
- **Backend (`packages/backend`):** Supabase — Auth, PostgreSQL, Data API, políticas Row Level Security (RLS) e funções RPC transacionais.
- **Integrações:** WhatsApp (via deep link após reserva ativa) e ViaCEP (opcional/P1).

> O diretório `packages/backend` versiona os recursos de banco e configuração do Supabase; não representa necessariamente um servidor Node.js independente.

## Estrutura do repositório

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
│           └── constants/      # Constantes da aplicação
├── packages/
│   └── backend/                # Recursos versionados do backend Supabase
│       └── supabase/
│           ├── migrations/     # Migrações SQL versionadas
│           └── seed.sql        # Dados de desenvolvimento, se necessários
├── .gitignore
├── .env.example
├── CONTRIBUTING.md             # Guia de contribuição do projeto
└── README.md
```

| Área | Responsabilidade |
| --- | --- |
| `apps/mobile/` | Telas, navegação, formulários, filtros, sessão, estados de interface e deep links. |
| `packages/backend/supabase/migrations/` | Tabelas, relacionamentos, índices, constraints, funções RPC, políticas RLS e demais alterações do banco. |
| `packages/backend/supabase/seed.sql` | Dados fictícios para desenvolvimento e testes, sem dados pessoais reais. |
| Documentação na raiz | Instalação, configuração, decisões técnicas, limitações e instruções de demonstração. |

## Configuração do ambiente

### Pré-requisitos

- Gerenciador de pacotes adotado pelo projeto (respeite o lockfile versionado).
- Projeto/ambiente **Supabase** de desenvolvimento para aplicar migrations e testar políticas RLS.
- Dispositivo **Android** físico ou emulador compatível.

### Passo a passo

1. **Clone o repositório:**

   ```bash
   git clone https://github.com/HigorPalmeira/vaijunto.git
   cd vaijunto
   ```

2. **Configure o backend no Supabase:**
   - Crie ou conecte um projeto Supabase de desenvolvimento.
   - Aplique as migrations versionadas em `packages/backend/supabase/migrations/` (`<comando-ou-passo-para-aplicar-migrations>`).
   - Se necessário, carregue os dados fictícios de `packages/backend/supabase/seed.sql`.

3. **Configure as variáveis de ambiente:**
   - Copie `.env.example` para um arquivo `.env` local (mantido fora do Git).
   - Preencha os nomes de variáveis definidos em `.env.example` apenas com a **URL do projeto** e a **chave publicável/anon** do Supabase.
   - **Nunca** utilize a chave `service_role` no aplicativo mobile ou em arquivos versionados.

4. **Instale as dependências do aplicativo mobile:**

   ```bash
   cd apps/mobile
   npm install
   ```

5. **Execute o aplicativo (Android):**

   ```bash
   npx expo start
   ```

## Regras de negócio críticas

- A viagem publicada deve ter data e horário futuros.
- O total de vagas deve ser um inteiro positivo; vagas disponíveis nunca podem ficar negativas nem superar o total.
- Cada reserva corresponde a exatamente **um assento**.
- O motorista não pode reservar a própria viagem e um passageiro não pode manter duas reservas ativas na mesma viagem.
- Viagens canceladas ou sem vagas não aceitam novas reservas.
- A reserva deve validar disponibilidade, atualizar a vaga e criar o registro na **mesma transação** (evitando dupla confirmação na última vaga).
- O cancelamento deve alterar o status e devolver a vaga **uma única vez**, mesmo em chamadas repetidas.
- Cancelar uma viagem bloqueia novas reservas, mas mantém as reservas existentes registradas para consulta e comunicação.
- O telefone do motorista não aparece na busca pública — é acessível somente ao participante com reserva ativa.
- Pontos de embarque e desembarque devem ser públicos e específicos (não solicitar nem publicar endereço residencial).

## Segurança e privacidade

- **Row Level Security (RLS)** habilitado em todas as tabelas expostas pela API, com políticas explícitas de leitura e escrita.
- Validação de identidade no backend por meio de `auth.uid()` (não confiar em `driver_id` ou `passenger_id` enviados pelo cliente).
- Separação entre dados públicos do perfil e informações privadas de contato.
- Nenhum log deve expor tokens, senhas, telefones, mensagens privadas ou outros dados pessoais.
- Proibida a coleta de CPF, documentos, placa completa, dados de saúde ou endereço residencial sem necessidade aprovada.
- Seeds, testes, screenshots e documentação devem conter exclusivamente **dados fictícios**.
- Se algum segredo ou dado pessoal for exposto no histórico do Git, avise a equipe imediatamente e faça a rotação/revogação da credencial.

## Demonstração e testes

### Fluxo de demonstração do MVP (ponta a ponta)

```text
Cadastro / login
      → publicação de uma viagem
      → busca e filtros
      → detalhes da viagem
      → reserva de um assento
      → abertura do WhatsApp
      → cancelamento da reserva
```

### Cenários de validação (P0)

Antes de encerrar o ciclo, valide os fluxos críticos e testes negativos de RLS detalhados na seção 10 do [CONTRIBUTING.md](./CONTRIBUTING.md) (`T-01` a `T-12`), incluindo:

- Cadastro/login e bloqueio de ações para usuário não autenticado.
- Validação de viagem no passado ou sem vagas e filtros por turno, origem e destino.
- Disputa simultânea pela última vaga (apenas uma reserva confirmada).
- Bloqueio de auto-reserva e de reserva ativa duplicada.
- Cancelamento devolvendo a vaga exatamente uma vez.
- Bloqueio de leitura do telefone do motorista sem reserva ativa e abertura correta do WhatsApp com reserva ativa.
- Falha graciosa do ViaCEP mantendo preenchimento manual (se P1 estiver incluso).

## Organização da equipe e cronograma (7 dias)

| Frente | Responsabilidade principal |
| --- | --- |
| Pessoa A — Mobile / UX | Estrutura Expo, navegação, telas, componentes, formulários, filtros, estados de interface e integração visual com o Supabase. |
| Pessoa B — Backend / dados / API | Modelo PostgreSQL, migrations, Auth, RLS, constraints, índices, funções RPC, consultas e proteção dos dados privados. |

| Dia | Prioridade | Resultado esperado |
| --- | --- | --- |
| 1 | Estrutura, Expo, navegação inicial, projeto Supabase e modelo de dados. | App inicial executável e Supabase conectado. |
| 2 | Auth, sessão, perfil básico, tabela de contatos e RLS inicial. | Cadastro/login e perfil persistidos com permissões verificadas. |
| 3 | Publicação, listagem e filtros; schema, constraints, índices e consultas. | Motorista publica e passageiro localiza ofertas. |
| 4 | Detalhes, minhas viagens/reservas, reserva e cancelamento via RPC transacional. | Fluxo de reserva integrado e protegido no banco. |
| 5 | WhatsApp, proteção de contato, erros e ViaCEP (se houver folga). | Integrações e privacidade mínima concluídas. |
| 6 | Testes de jornada, RLS, concorrência e correção de bugs. | Versão candidata sem bugs críticos conhecidos. |
| 7 | Migrations finais, variáveis, build Android, smoke tests, docs e demo. | MVP demonstrável e backlog pós-MVP registrado. |

> Em caso de atraso, corte primeiro o ViaCEP (P1) e itens secundários de gestão. **Não corte** RLS, reserva transacional, validação de capacidade ou proteção do telefone.

## Como contribuir

1. Crie branches curtas a partir da `main` usando os prefixos `feature/`, `fix/`, `docs/`, `chore/` ou `test/`.
2. Utilize **Conventional Commits** (`<tipo>(<escopo>): <descrição objetiva>`).
3. Abra Pull Requests diretamente para `main` e aguarde revisão cruzada antes do merge.

Consulte o [CONTRIBUTING.md](./CONTRIBUTING.md) para convenções completas, checklists de PR, regras de implementação e *Definition of Done*.

## Limitações conhecidas e próximos passos

- **Limitações atuais / riscos do piloto:** ...
- **Backlog pós-MVP:** itens fora do escopo deste ciclo (ex.: rotas recorrentes, chat interno, notificações, iOS, verificação documental, entre outros) devem ser registrados separadamente após a validação do piloto.

## Referência de produto

Este repositório segue o **Documento de Requisitos, Revisão Técnica e Planejamento do MVP — Gestor de Caronas e Fretados**, versão 1.0, de 02 de dezembro de 2026.
