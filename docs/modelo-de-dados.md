# Modelo de dados

Intenção do banco (Postgres no Supabase): tabelas, relações, acesso e funções. A partir da fase 1, as migrations em `supabase/migrations` são a fonte da verdade, e este documento acompanha cada mudança no mesmo commit. Os códigos entre crases (`PED-03`) remetem a [regras-de-negocio.md](regras-de-negocio.md).

## Princípios

- **Uma loja no produto, separação por loja por dentro.** A instalação real tem uma loja só, mas toda tabela ligada à loja tem `loja_id`. É isso que permite à demonstração dar a cada visitante uma cópia isolada da loja ([DT-03](decisoes-tecnicas.md)).
- **Chaves compostas `(id, loja_id)`.** Os filhos referenciam o pai pelo par, então o banco recusa, por exemplo, um produto da loja A apontando para uma categoria da loja B.
- **RLS em todas as tabelas**, negando tudo por padrão. A equipe acessa por pertencimento (`membros_loja`). O cliente anônimo não tem acesso direto a nenhuma tabela, só a funções.
- **Permissão por coluna** nas tabelas que a equipe edita: `loja_id`, códigos e campos de controle nunca são alterados pelo navegador.
- **Dinheiro em centavos** (`integer`), datas em `timestamptz`, ids `uuid` (`gen_random_uuid()`), nomes em português `snake_case`.
- **Cópia no pedido**: os itens guardam nome e preço do momento do pedido (`PED-06`).
- **Exclusão protegida sem cascata**: onde a regra é "não pode excluir enquanto houver filhos", a chave usa `NO ACTION` (o padrão), não `RESTRICT`. Assim a exclusão de uma loja inteira, que apaga tudo em cascata, continua funcionando.

## Diagrama

```mermaid
erDiagram
  lojas ||--o{ membros_loja : "tem equipe"
  lojas ||--o{ horarios : "abre em"
  lojas ||--o{ categorias : "organiza"
  categorias ||--o{ produtos : "agrupa"
  produtos ||--o{ produto_grupos : "usa"
  grupos_adicionais ||--o{ produto_grupos : "aparece em"
  grupos_adicionais ||--o{ opcoes_adicionais : "oferece"
  lojas ||--o{ mesas : "tem"
  mesas ||--o{ comandas : "abre conta"
  comandas ||--o{ pedidos : "reúne"
  pedidos ||--o{ itens_pedido : "contém"
  itens_pedido ||--o{ itens_pedido_opcoes : "com"
  pedidos ||--o{ pedido_eventos : "histórico"
  mesas ||--o{ chamados : "chama"
  comandas |o--o{ chamados : "na conta"
  produtos |o--o{ itens_pedido : "copiado em"
  opcoes_adicionais |o--o{ itens_pedido_opcoes : "copiada em"
```

Toda tabela, exceto `lojas`, também tem `loja_id` apontando para `lojas` (omitido no diagrama).

## Tipos (enums)

| Tipo | Valores |
|---|---|
| `status_pedido` | `recebido`, `em_preparo`, `pronto`, `entregue`, `cancelado` |
| `status_comanda` | `aberta`, `fechada` |
| `tipo_chamado` | `garcom`, `conta` |
| `status_chamado` | `aberto`, `atendido` |
| `forma_pagamento` | `cartao`, `pix`, `dinheiro` |
| `tipo_loja` | `real`, `modelo`, `teste` |
| `papel_membro` | `dono` |
| `autor_evento` | `cliente`, `equipe`, `sistema` |

## Tabelas

Colunas comuns omitidas: `criado_em timestamptz default now()` em todas; `atualizado_em` onde indicado.

### lojas

| Coluna | Tipo | Regras |
|---|---|---|
| `id` | uuid | chave |
| `nome` | text | 2 a 60 caracteres |
| `descricao` | text, nulo | até 300 |
| `logo_path`, `capa_path` | text, nulo | caminho no Storage; só a plataforma altera na v1 |
| `fuso_horario` | text | padrão `America/Sao_Paulo` (`HOR-03`) |
| `formas_pagamento` | `forma_pagamento[]` | pelo menos uma (`PAG-02`) |
| `pedidos_pausados` | boolean | padrão falso (`HOR-05`) |
| `tipo` | `tipo_loja` | `real` na instalação real; `modelo` e `teste` na demonstração |
| `expira_em` | timestamptz, nulo | preenchido se e somente se `tipo = 'teste'` (`DEMO-05`) |
| `proximo_numero_pedido` | integer | padrão 1 (`PED-09`) |

- Índice único parcial garante **uma única loja que não é de teste**: `create unique index on lojas ((true)) where tipo <> 'teste'`.
- A equipe só altera `nome`, `descricao`, `formas_pagamento` e `pedidos_pausados` (permissão por coluna).

### membros_loja

| Coluna | Tipo | Regras |
|---|---|---|
| `loja_id` | uuid | → `lojas`, cascata |
| `user_id` | uuid | → `auth.users`, cascata |
| `papel` | `papel_membro` | padrão `dono` |

Chave `(loja_id, user_id)`. Só é preenchida pelos dados iniciais, pela plataforma e por `criar_loja_teste()`.

### horarios

| Coluna | Tipo | Regras |
|---|---|---|
| `id`, `loja_id` | uuid | |
| `dia_semana` | smallint | 0 (domingo) a 6 |
| `abre` | time | |
| `fecha` | time | `abre <> fecha`; até `24:00` |

`fecha > abre`: fecha no mesmo dia. `fecha < abre`: passa da meia-noite (`HOR-02`). `00:00`–`24:00`: dia inteiro. Um gatilho recusa intervalos sobrepostos no mesmo dia (`HOR-01`).

### categorias

`id`, `loja_id`, `nome` (1 a 40, único na loja), `ordem` (integer), `visivel` (boolean). Único `(id, loja_id)` para servir de alvo das chaves compostas.

### produtos

| Coluna | Tipo | Regras |
|---|---|---|
| `id`, `loja_id` | uuid | único `(id, loja_id)` |
| `categoria_id` | uuid | `(categoria_id, loja_id)` → `categorias`, sem cascata (`PAIN-10`) |
| `nome` | text | 1 a 60 |
| `descricao` | text, nulo | até 300 |
| `preco_centavos` | integer | 1 a 999.999 (`CARD-03`) |
| `foto_path` | text, nulo | caminho no Storage |
| `visivel`, `esgotado` | boolean | `CARD-04` |
| `ordem` | integer | |
| `atualizado_em` | timestamptz | |

### grupos_adicionais

`id`, `loja_id`, `nome` (1 a 40), `minimo` (smallint ≥ 0), `maximo` (smallint, 1 a 20), com `minimo <= maximo` (`CARD-06`). Único `(id, loja_id)`.

### opcoes_adicionais

`id`, `loja_id`, `grupo_id` (`(grupo_id, loja_id)` → `grupos_adicionais`, cascata), `nome` (1 a 40), `preco_centavos` (0 a 99.999), `esgotado`, `ordem`. Único `(id, loja_id)`.

### produto_grupos

`loja_id`, `produto_id`, `grupo_id`, `ordem`. Chave `(produto_id, grupo_id)`. `(produto_id, loja_id)` → `produtos` e `(grupo_id, loja_id)` → `grupos_adicionais`, ambas em cascata (`CARD-05`, `PAIN-10`).

### mesas

| Coluna | Tipo | Regras |
|---|---|---|
| `id`, `loja_id` | uuid | único `(id, loja_id)` |
| `nome` | text | 1 a 20, único na loja |
| `codigo` | text | único no banco; gerado pelo banco (16 bytes aleatórios em base64url) (`MESA-01`) |
| `ativa` | boolean | `MESA-04` |
| `ordem` | integer | |

A equipe cria informando só `nome` e `ordem`, e altera só `nome`, `ativa` e `ordem`. O `codigo` muda apenas por `gerar_novo_codigo_mesa()` (`MESA-03`). Desativar mesa com conta aberta é recusado por gatilho (`MESA-05`).

### comandas (conta da mesa)

| Coluna | Tipo | Regras |
|---|---|---|
| `id`, `loja_id` | uuid | único `(id, loja_id)` |
| `mesa_id` | uuid | `(mesa_id, loja_id)` → `mesas`, sem cascata (`MESA-05`) |
| `status` | `status_comanda` | padrão `aberta` |
| `aberta_em` | timestamptz | |
| `fechada_em` | timestamptz, nulo | preenchida se e somente se fechada |
| `fechada_por` | uuid, nulo | → `auth.users`, anula ao excluir |

Índice único parcial `(mesa_id) where status = 'aberta'`: uma conta aberta por mesa (`CONTA-01`).

### pedidos

| Coluna | Tipo | Regras |
|---|---|---|
| `id`, `loja_id` | uuid | único `(id, loja_id)` |
| `comanda_id` | uuid | `(comanda_id, loja_id)` → `comandas`, cascata |
| `numero` | integer | único na loja (`PED-09`) |
| `codigo_cliente` | text | único, aleatório; usado para cancelar (`STAT-05`) |
| `chave_idempotencia` | uuid | única na loja (`PED-07`) |
| `cliente_nome` | text, nulo | até 30 (`PED-02`) |
| `observacao` | text, nulo | até 280 |
| `status` | `status_pedido` | padrão `recebido` |
| `total_centavos` | integer | ≥ 0, calculado pelo banco (`PED-05`) |
| `cancelado_por` | `autor_evento`, nulo | preenchido se e somente se cancelado |
| `motivo_cancelamento` | text, nulo | até 200; obrigatório quando a equipe cancela (`STAT-04`) |
| `atualizado_em` | timestamptz | |

Índice `(loja_id, status, criado_em)` para o quadro e o histórico. A mesa vem da comanda.

### itens_pedido

`id`, `loja_id`, `pedido_id` (`(pedido_id, loja_id)` → `pedidos`, cascata), `produto_id` (nulo; `(produto_id, loja_id)` → `produtos` com `on delete set null (produto_id)`, recurso do Postgres 15+), `nome_produto`, `preco_unitario_centavos` (preço do produto, sem opções), `quantidade` (1 a 20), `observacao` (até 140), `total_centavos` ((preço + opções) × quantidade), `posicao` (ordem da linha no carrinho; todos os itens são gravados no mesmo instante, então `criado_em` não ordena).

### itens_pedido_opcoes

`id`, `loja_id`, `item_id` (`(item_id, loja_id)` → `itens_pedido`, cascata), `opcao_id` (nulo; `on delete set null (opcao_id)`), `nome_grupo`, `nome_opcao`, `preco_centavos`, `posicao` (ordem do cardápio: grupo, depois opção).

### pedido_eventos

`id` (bigint identity), `loja_id`, `pedido_id` (`(pedido_id, loja_id)` → `pedidos`, cascata), `status`, `autor` (`autor_evento`), `user_id` (nulo). Uma linha por mudança de status, incluindo a criação (`STAT-06`).

### chamados

| Coluna | Tipo | Regras |
|---|---|---|
| `id`, `loja_id` | uuid | |
| `mesa_id` | uuid | `(mesa_id, loja_id)` → `mesas` |
| `comanda_id` | uuid, nulo | `(comanda_id, loja_id)` → `comandas`, cascata; obrigatório se `tipo = 'conta'` (`CHAM-03`) |
| `tipo` | `tipo_chamado` | |
| `forma_pagamento` | `forma_pagamento`, nulo | obrigatória se `tipo = 'conta'` (`CHAM-02`) |
| `troco_para_centavos` | integer, nulo | só com `dinheiro` |
| `status` | `status_chamado` | padrão `aberto` |
| `atendido_em` | timestamptz, nulo | |

Índice único parcial `(mesa_id, tipo) where status = 'aberto'` (`CHAM-04`).

## Acesso (RLS)

As políticas usam `privado.pode_acessar(loja_id)`: verdadeiro quando o usuário logado é membro da loja. A função é `security definer`, para ler `membros_loja` sem recursão de políticas.

| Tabela | Equipe (membro da loja) | Cliente anônimo |
|---|---|---|
| `lojas` | ler; alterar as colunas permitidas | nada |
| `membros_loja` | ler as próprias linhas | nada |
| `horarios`, `categorias`, `produtos`, `grupos_adicionais`, `opcoes_adicionais`, `produto_grupos` | ler, criar, alterar e excluir (sem mudar `loja_id`) | nada |
| `mesas` | ler, criar, alterar as colunas permitidas, excluir | nada |
| `comandas`, `pedidos`, `itens_pedido`, `itens_pedido_opcoes`, `pedido_eventos`, `chamados` | só ler; mudanças apenas pelas funções abaixo | nada |

Defesa extra: a mesma função recusa usuários anônimos da demonstração (`is_anonymous` no token) em qualquer loja que não seja do tipo `teste`, mesmo que alguém os vincule a ela.

Permissões: `authenticated` nunca recebe `INSERT` ou `UPDATE` na tabela inteira, só nas colunas listadas na migration `regras_de_acesso`; `anon` não recebe nenhuma permissão em tabela. Um teste pgTAP (`01_estrutura`) garante essas duas regras.

Erros de negócio em gatilhos e funções usam SQLSTATE `P0001`, com a mensagem igual a um código curto (`horario_sobreposto`, `mesa_com_conta_aberta`). A interface traduz o código para o texto da regra.

## Funções

Todas `security definer`, com `set search_path = ''`. Erros esperados de negócio voltam como resultado estruturado (`{ ok: false, erro: 'loja_fechada', detalhes: [...] }`) para a interface mostrar a mensagem certa; exceções ficam para o inesperado.

**Públicas (anon e authenticated)**

| Função | O que faz | Regras |
|---|---|---|
| `cardapio_da_mesa(codigo)` | Loja (com os horários), mesa, situação (aberta, pausada, próxima abertura) e cardápio visível | `CARD-*`, `HOR-04`, `HOR-08`, `MESA-04` |
| `cardapio_principal()` | O mesmo, sem mesa, da loja que não é de teste (só consulta) | `CARD-10` |
| `mesa_de_demonstracao()` | Código da primeira mesa ativa da loja modelo, para "Abrir o cardápio como cliente"; nulo numa instalação real | `DEMO-01`, `DEMO-12` |
| `pedidos_da_mesa(codigo)` | Pedidos da conta aberta (número, status, nome, itens com opções, total, motivo do cancelamento), total da conta, chamados abertos e a hora do servidor. Nunca devolve o código do cliente nem ids | `CONTA-02` a `CONTA-04`, `CHAM-04` |
| `criar_pedido(codigo_mesa, chave, itens, total_esperado, nome, observacao)` | Valida tudo, recalcula, cria pedido, itens, cópias e evento; abre a conta se preciso. Devolve número e código do cliente | `PED-*`, `CONTA-01` |
| `cancelar_pedido_cliente(codigo_cliente)` | Cancela se ainda estiver `recebido`; cancelar de novo não dá erro | `STAT-05` |
| `chamar(codigo_mesa, tipo, forma_pagamento, troco_para_centavos)` | Abre chamado ou devolve o já aberto (`ja_existia`); funciona com a loja fechada ou pausada | `CHAM-*`, `HOR-07` |

**Detalhes de `criar_pedido`**

- `itens`: lista de `{ produto_id, quantidade, observacao, opcoes: [opcao_id] }`, na ordem do carrinho.
- Recusas (`{ ok: false, erro }`), conferidas nesta ordem: `mesa_inativa`, `loja_expirada`, `pedido_invalido` (chave ou total ausentes), `loja_fechada` e `loja_pausada` (com a `situacao`), `limite_demonstracao`, `pedido_invalido` (nome ou observação longos, formato de linha errado), `carrinho_vazio`, `carrinho_grande`, `itens_indisponiveis` e `escolhas_invalidas` (com os `indices` das linhas), `preco_mudou` (com o `total_centavos` e os preços atuais de cada linha, para o carrinho se atualizar).
- A chave de envio é conferida antes do horário: um reenvio depois que a loja fechou ainda devolve o pedido já criado (`PED-07`).
- Trava a linha da loja no início: pedidos da mesma loja entram um de cada vez, o que mantém a numeração, o limite diário e a chave de envio consistentes.
- Trava a conta aberta da mesa (`for update`) antes de gravar. `fechar_conta` também trava a conta antes de conferir os pedidos em andamento; assim, um pedido enviado durante o fechamento espera e entra numa conta nova (`CONTA-07`).

**Equipe (authenticated, conferem pertencimento)**

| Função | O que faz | Regras |
|---|---|---|
| `atualizar_status_pedido(pedido_id, status_atual, novo_status, motivo)` | Muda o status e grava o evento com quem mudou. Recusas: `pedido_nao_encontrado` (inclusive de outra loja), `ja_atualizado` (o status mudou desde que a tela carregou; devolve o de agora), `transicao_invalida`, `motivo_obrigatorio` (cancelar exige 1 a 140 caracteres) | `STAT-01` a `STAT-04`, `STAT-06` |
| `fechar_conta(comanda_id)` | Trava a conta; recusa `pedidos_em_andamento` (com os `numeros`) e `ja_fechada`; fecha, encerra os chamados abertos da mesa e devolve o total | `CONTA-05` a `CONTA-07` |
| `atender_chamado(chamado_id)` | Marca como atendido; atender de novo não dá erro | `CHAM-05` |
| `gerar_novo_codigo_mesa(mesa_id)` | Troca o código por outro aleatório; o QR antigo para na hora | `MESA-03` |
| `reordenar(tabela, ids)` | Grava a ordem de uma lista inteira (`categorias`, `produtos`, `opcoes_adicionais` ou `mesas`) num comando só. Roda com as permissões de quem chama (*security invoker*): o RLS limita às linhas da loja | `PAIN-09` |
| `definir_grupos_do_produto(produto_id, grupos)` | Troca os grupos de adicionais do produto, na ordem recebida (*security invoker*) | `CARD-05` |
| `definir_horarios(loja_id, horarios)` | Troca todos os intervalos da loja de uma vez; recusa `horario_sobreposto` e `horario_invalido` sem apagar os que estavam (*security invoker*) | `HOR-01`, `HOR-02` |

O restante do cadastro do cardápio, das mesas e da loja usa as tabelas direto, protegido pelo RLS e pelas permissões por coluna. Erros esperados: nome repetido (`23505`), categoria com produtos ou mesa com histórico (`23503`), mesa com conta aberta (`mesa_com_conta_aberta`).

**Demonstração**

| Função | Quem executa | O que faz |
|---|---|---|
| `criar_loja_teste(p_criar_outra)` | usuário anônimo autenticado | Devolve a loja ainda válida do usuário ou cria uma cópia da loja modelo, com horário de dia inteiro e os pedidos de exemplo, respeitando o limite (`DEMO-03` a `DEMO-06`, `DEMO-10`, `HOR-08`). Recusas: `so_visitante`, `sem_demonstracao`, `loja_expirada` (sem `p_criar_outra`) e `demonstracao_cheia` |
| `limpar_demo()` | só `service_role` | Apaga lojas de teste vencidas, os visitantes anônimos sem loja válida (os das lojas vencidas e os que entraram há mais de 24 h sem criar loja) e, na loja modelo, contas paradas e chamados com mais de 24 h; devolve os ids das lojas apagadas para a remoção das fotos (`DEMO-09`) |

**Internas (schema `privado`, fora da API)**

- Acesso: `pode_acessar(loja_id)`, `uuid_ou_nulo(texto)` (caminhos do Storage).
- Horário: `minutos(hora)`, `faixa_semanal(dia, abre, fecha)` e `semana_seguinte(faixa)` (cada intervalo vira uma faixa de minutos da semana, com domingo 00:00 = 0) e `situacao_loja(loja_id, momento)`, que devolve `aberta`, `pausada`, `aceita_pedidos`, `proxima_abertura` e `fuso_horario`.
- Cardápio: `dados_publicos_loja(loja_id)` e `montar_cardapio(loja_id)`.
- Status: `transicao_permitida(de, para)` (`STAT-01`).
- Gatilhos: `validar_horario()` (`HOR-01`), `validar_desativacao_mesa()` (`MESA-05`), `definir_atualizado_em()`.
- Demonstração: `copiar_loja(origem, destino)` (cardápio, adicionais e mesas com códigos novos), `criar_pedido_de_exemplo(...)` e `criar_pedidos_de_exemplo(loja)` (`DEMO-06`).
- Login: `antes_de_criar_usuario(event)`, gancho "antes de criar usuário" do Supabase que só aceita o cadastro anônimo (`PAIN-01`, DT-25). Só o papel `supabase_auth_admin` executa.
- Outras: `gerar_codigo()`.

A execução padrão para `public` é revogada em tudo que não é público. O Postgres concede essa permissão a todos por padrão.

## Tempo real

A publicação `supabase_realtime` inclui `pedidos`, `chamados` e `comandas`. O Realtime respeita o RLS, e o painel assina filtrando por `loja_id`; cada evento faz o painel ler de novo os dados em andamento ([DT-22](decisoes-tecnicas.md)). O cliente não usa tempo real: consulta `pedidos_da_mesa` a cada 10 segundos ([DT-09](decisoes-tecnicas.md)).

## Fotos (Storage)

- Bucket `fotos`, público para leitura; até 2 MB; tipos `image/jpeg`, `image/png` e `image/webp`.
- Caminho `{loja_id}/{uuid}.webp`. Políticas em `storage.objects`: criar, alterar e excluir só para membros da loja do primeiro segmento do caminho.
- **Fotos da loja modelo** não ficam no bucket: são arquivos estáticos do site em `public/fotos/modelo/`, e o caminho guardado no banco começa com `modelo/` (ex.: `modelo/duplo-smash.webp`). Assim o banco de produção não precisa de envio de arquivos, e ninguém consegue gravar nesse caminho (o primeiro segmento não é o id de uma loja). Ver DT-21.
- As lojas de teste usam as fotos da loja modelo pelo mesmo caminho, sem copiar.
- Arquivos são removidos pela API do Storage, na rota de limpeza (a exclusão direta na tabela do Storage é bloqueada pelo Supabase).

## Dados iniciais

- **Local e produção** (`supabase/seeds/01_loja_modelo.sql`): loja modelo "Brasa & Fumaça Burger" (id fixo `00000000-0000-4000-8000-000000000001`, `tipo = 'modelo'`, horário de dia inteiro, foto de capa), Mesas 1 a 6 (copiadas para cada loja de teste) e o cardápio: 4 categorias, 17 produtos com preços fictícios e 8 grupos de adicionais. O "Petit gâteau" e a opção "Ovo frito" vêm esgotados de propósito, e a "Batata com cheddar e bacon" vem sem foto, para a demo mostrar esses estados.
- **Só local** (`supabase/seeds/02_somente_local.sql`): conta da equipe `equipe@example.com` / `senha-local-123` e o código fixo `mesa-1-local` na Mesa 1 (http://localhost:3000/mesa/mesa-1-local).
- **Produção:** a conta do dono é criada à mão no painel do Supabase, fora do Git.
- **Testes:** os testes pgTAP criam os próprios dados (incluindo uma segunda loja) dentro de transações desfeitas no final.

## Testes de isolamento (pgTAP, mínimo)

1. Membro da loja A não lê nenhuma linha da loja B, em todas as tabelas.
2. Membro da loja A não altera nem exclui linhas da loja B.
3. Ninguém consegue mudar o `loja_id` de uma linha.
4. Produto da loja A com categoria da loja B é recusado (chave composta).
5. O papel `anon` não lê nenhuma tabela.
6. O papel `anon` não executa funções da equipe, da limpeza nem as internas.
7. Usuário anônimo da demonstração só alcança a própria loja de teste.
8. `pedidos_da_mesa` não devolve pedidos de outra mesa nem de contas fechadas.
9. Envio de foto para a pasta de outra loja é recusado.
10. Transições de status fora de `STAT-01` são recusadas.

As funções do cadastro, com as exclusões de `PAIN-10` e `MESA-05`, estão em `07_cadastro.test.sql`; a loja de teste, o isolamento entre visitantes, o limite e a limpeza, em `08_demonstracao.test.sql`. Os itens 1 a 7 e 9 estão em `supabase/tests/database/02_isolamento.test.sql`; o item 8, com as recusas do pedido, o cancelamento e os chamados, em `05_pedidos.test.sql`; o item 10, com as ações da equipe, em `06_painel.test.sql`. Para conferir que esses testes realmente pegam falhas, a função `pode_acessar` foi sabotada de propósito no banco local (passando a devolver sempre verdadeiro): 37 dos 39 testes falharam, como esperado.

## Retenção

- Instalação real: sem exclusão automática na v1.
- Demonstração: `DEMO-09`.
