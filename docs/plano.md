# Plano de desenvolvimento

## Objetivo

Convencer um dono de pequeno negócio de que o sistema funciona de verdade. Ele abre a demo, lê o QR code de uma mesa no celular, faz um pedido e vê o pedido chegar no painel da loja, onde pode mudar o status, atender a mesa e fechar a conta. A página do projeto no portfólio terá problema, funcionalidades, demo, vídeo, prints, stack e decisões técnicas, e o link do GitHub.

## Situação

- **2026-12-17:** planejamento concluído e documentos criados.
- **2026-12-18:** fase 0 concluída (projeto Next.js, Supabase local, testes e CI).
- **2026-12-18:** fase 1 concluída (estrutura do banco, regras de acesso, cardápio público, fotos, dados da loja modelo e 84 testes pgTAP).
- **2026-12-18:** fase 2 quase concluída (identidade visual, fotos, página inicial, cardápio da mesa e de consulta, produto com adicionais, carrinho e estados). Falta confirmar o Lighthouse ≥ 90 em `/mesa/[codigo]`: localmente deu entre 85 e 92.
- **2026-12-18:** fase 3 concluída (envio do pedido, "Pedidos da mesa", cancelamento, chamar o garçom e pedir a conta, com 67 testes pgTAP novos).
- **2026-12-19:** fase 4 concluída (login, quadro de pedidos em tempo real, chamados, mesas com fechamento de conta, histórico e impressão, com 31 testes pgTAP novos).
- **2026-12-19:** fase 5 concluída (cardápio, adicionais, cadastro de mesas com QR codes e configurações no painel, com 26 testes pgTAP novos).
- **2026-12-19:** fase 6 concluída (loja de teste por visitante com pedidos de exemplo, guia inicial, loja vencida, demonstração cheia e limpeza diária, com 36 testes pgTAP novos).
- **2026-12-20:** adiantados itens da fase 8 sem depender das contas: gancho que só aceita cadastro anônimo (DT-25), teste de ponta a ponta com Playwright + axe no CI, rascunho do README e Lighthouse de `/entrar` (96 a 97) e `/mesa/[codigo]` (91 a 92) localmente.
- **Próximo passo:** fase 7 (publicação), assim que existirem o repositório no GitHub e as contas do Supabase e da Vercel. Depois, medir o Lighthouse no endereço público.

## Escopo da v1

**Cliente na mesa (celular, sem cadastro)**
- Cardápio aberto pelo QR code da mesa, com "Mesa 5" no topo; pelo link geral, só consulta.
- Situação da loja (aberta, fechada com a próxima abertura, pausada).
- Categorias com menu fixo no topo; produtos com foto, descrição, preço e "Esgotado".
- Produto com adicionais (obrigatório, "até N"), observação, quantidade e valor no botão.
- Carrinho guardado no aparelho; envio com nome opcional e observação.
- "Pedidos da mesa": status de cada pedido, total da conta, cancelamento do próprio pedido enquanto não foi aceito.
- Chamar o garçom e pedir a conta (com a forma de pagamento).

**Equipe (painel, celular e computador)**
- Login com e-mail e senha.
- Pedidos e chamados em tempo real, com aviso sonoro; quadro por status; avançar status; cancelar com motivo; imprimir pedido.
- Tela "Mesas": situação de cada mesa, conta aberta e "Fechar conta".
- Histórico de pedidos e contas, com filtros.
- Cardápio: categorias, produtos (com foto), grupos de adicionais, esgotado, ocultar, ordenar.
- Mesas e QR codes: cadastro, folha para imprimir, gerar novo QR.
- Configurações: nome e descrição, horários, formas de pagamento, pausar pedidos.

**Demonstração**
- Página inicial de apresentação com "Abrir o cardápio como cliente" e "Testar o painel".
- Loja de teste por visitante, com guia inicial e pedidos de exemplo; expira em 24 horas.
- Limpeza diária, limites contra abuso, selo "Projeto demonstrativo" em todas as telas.

Detalhes e casos-limite em [regras-de-negocio.md](regras-de-negocio.md).

## Mapa de páginas

| Endereço | Para quem | O que é |
|---|---|---|
| `/` | visitante | Apresentação do projeto (numa instalação real, leva a `/cardapio`) |
| `/cardapio` | qualquer pessoa | Cardápio só para consulta |
| `/mesa/[codigo]` | cliente na mesa | Cardápio com pedido |
| `/mesa/[codigo]/carrinho` | cliente na mesa | Carrinho e envio |
| `/mesa/[codigo]/pedidos` | cliente na mesa | Pedidos da mesa, chamar garçom, pedir a conta |
| `/entrar` | equipe | Login |
| `/painel` | equipe | Pedidos e chamados em tempo real |
| `/painel/mesas` | equipe | Situação das mesas e contas |
| `/painel/mesas/cadastro` | equipe | Cadastro de mesas e folha de QR codes |
| `/painel/cardapio` | equipe | Categorias, produtos e adicionais |
| `/painel/historico` | equipe | Pedidos e contas fechadas |
| `/painel/configuracoes` | equipe | Dados da loja, horários, pagamento, pausa |
| `/api/cron/limpeza` | Vercel Cron | Limpeza diária da demonstração |

## Depois da v1 (por prioridade)

1. Resumo do dia: pedidos, total vendido, mais vendidos.
2. Taxa de serviço opcional (10%) na conta.
3. Balcão com senha: o cliente pede e retira quando chamarem.
4. Perfis de garçom e de cozinha, com convite de usuários.
5. Tela separada para a cozinha.
6. Dividir a conta.
7. Código da mesa que muda sozinho, contra trote.
8. Modo "só cardápio", sem pedidos.
9. Busca no cardápio.
10. Envio de logo e capa da loja pelo painel.
11. Adicional com quantidade (2× bacon).
12. Desfazer uma mudança de status.
13. Horários de feriado.
14. Recuperação de senha por e-mail (exige serviço de e-mail).
15. Painel instalável no celular, com notificações.

**Fora deste projeto demonstrativo:** entrega e retirada, pagamento online, mensagens por WhatsApp.

**Se o prazo apertar, cortar nesta ordem:** impressão do pedido → envio de foto (ficam as fotos da loja modelo) → filtros do histórico. Não se corta: segurança e testes de isolamento, tempo real, loja de teste.

## Pré-requisitos

| O quê | Quando | Observação |
|---|---|---|
| Node 24, npm, Git, VS Code + Claude Code | já instalados | O Next 16 pede Node 20.9 ou mais. Git sem formato configurado, então SHA-1 por padrão. |
| WSL2 | instalado em 2026-12-17 | |
| Docker Desktop | instalado em 2026-12-17 | Abrir antes de `npx supabase start`. |
| Supabase CLI, Playwright | fases 0 e 8 | Instalados pelo npm no projeto, nada global. |
| Repositório no GitHub | antes da fase 7 | Criado por você, vazio, formato padrão (SHA-1). Push só quando você pedir. |
| Contas Supabase e Vercel | fase 7 | Grátis, com login pelo GitHub. |
| Conta Cloudflare (Turnstile) | só se houver abuso | Opcional. |

Não é preciso: GitHub CLI, Vercel CLI, nada pago.

## Variáveis de ambiente

Em `.env.local` (local) e nas configurações da Vercel (produção). O `.env.example` lista os nomes sem valores.

| Nome | Onde é usada | Para quê |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | navegador e servidor | Endereço do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | navegador e servidor | Chave pública (respeita o RLS) |
| `SUPABASE_SECRET_KEY` | só servidor | Só na rota de limpeza |
| `CRON_SECRET` | só servidor | Protege a rota de limpeza (a Vercel envia no cabeçalho) |
| `NEXT_PUBLIC_URL_SITE` | navegador e servidor | Endereço público, usado nos links dos QR codes |
| `NEXT_PUBLIC_MODO_DEMO` | navegador e servidor | Liga apresentação, lojas de teste e selo de demonstração |

Localmente, `npx supabase start` mostra a URL e as chaves do banco local; não precisa de conta.

## Fases

Tamanho aproximado: P = até 1 dia, M = 2 a 3 dias, G = 4 a 5 dias de trabalho focado.

### Fase 0 · Preparação (P)

- [x] Instalar WSL2 e Docker Desktop.
- [x] Gerar o projeto com `npx create-next-app@latest` numa pasta temporária (TypeScript, ESLint, Tailwind, App Router, `src/`, alias `@/*`) e mover os arquivos para cá, porque o create-next-app recusa pasta com arquivos.
- [x] Manter o `AGENTS.md` gerado pelo Next (documentação da versão instalada) e acrescentar `@AGENTS.md` no topo do nosso `CLAUDE.md`. (O Next 16.5 já não gera um `CLAUDE.md` próprio.)
- [x] `git init --object-format=sha1`, se ainda não existir, e primeiro commit.
- [x] shadcn/ui, Vitest, Zod e Zustand.
- [x] Supabase CLI como dependência de desenvolvimento e `npx supabase init`.
- [x] Scripts `typecheck`, `test` e `db:tipos`.
- [x] `.env.example`; `.gitignore` cobrindo `.env*`, exceto o example; `.gitattributes` com quebra de linha LF.
- [x] Workflow do GitHub Actions: lint, tipos, testes, build e `supabase test db` (passa a rodar quando o repositório existir).
- [x] Página provisória com o selo "Projeto demonstrativo".

**Pronto quando:** `npm run dev` abre a página provisória, `npx supabase start` sobe o banco local, e lint, tipos e testes passam.

### Fase 1 · Banco e segurança (M/G)

- [x] Migration com tipos, tabelas, chaves compostas, checagens e índices ([modelo-de-dados.md](modelo-de-dados.md)).
- [x] RLS e permissões por coluna em todas as tabelas; schema `privado` com `pode_acessar` e `situacao_loja`.
- [x] Funções `cardapio_da_mesa` e `cardapio_principal`.
- [x] Bucket `fotos` e políticas.
- [x] Dados iniciais: loja modelo, Mesas 1 a 6, cardápio completo com preços fictícios, usuário dono local.
- [x] Testes pgTAP de isolamento (lista no modelo de dados) e de horário (`HOR-01` a `HOR-06`).
- [x] Tipos TypeScript gerados (`src/lib/supabase/tipos-banco.ts`).

**Pronto quando:** `npx supabase db reset` e `npx supabase test db` passam, e o verificador de segurança do Supabase (`npx supabase issues`) não aponta problemas.

### Fase 2 · Cardápio do cliente (M)

- [x] **Identidade visual** da Brasa & Fumaça (cores, tipografia, layout do cardápio). A etapa de proposta foi dispensada pelo dono do projeto (DT-21).
- [x] Escolher as fotos (Unsplash ou Pexels, sem marcas visíveis) e otimizar.
- [x] Página inicial de apresentação (o botão "Testar o painel" aparece desativado até a fase 6).
- [x] `/cardapio` e `/mesa/[codigo]`: situação da loja, menu de categorias (fixo, acompanha a rolagem, funciona no teclado), lista de produtos.
- [x] Produto com adicionais (`CARD-06` a `CARD-09`, `CARR-06`, `CARR-07`), com foco e leitor de tela.
- [x] Carrinho (Zustand, `CARR-01` a `CARR-05`), com a tela `/mesa/[codigo]/carrinho` para revisar os itens; o envio entra na fase 3.
- [x] Estados: fechada, pausada, esgotado, mesa inválida, sem foto.
- [x] Testes Vitest: preço da linha, regras dos grupos, texto da próxima abertura.
- [ ] Lighthouse ≥ 90 no celular em `/mesa/[codigo]` confirmado (local: 85 a 92; `/`, `/cardapio` e o carrinho ficaram entre 88 e 96 com o servidor já aquecido). Acessibilidade, boas práticas e SEO: 100 (o SEO da página da mesa fica em 63 de propósito, porque ela não deve aparecer em buscadores).

**Pronto quando:** em 375 px dá para montar um carrinho com adicionais usando só o teclado, e o Lighthouse no celular dá ≥ 90 em `/mesa/[codigo]`.

### Fase 3 · Pedido, pedidos da mesa e chamados (M)

- [x] Funções `criar_pedido`, `cancelar_pedido_cliente`, `pedidos_da_mesa` e `chamar`, com teste pgTAP para cada recusa de `PED-03`.
- [x] Tela do carrinho e envio: nome opcional, observação, resumo, chave de envio (`PED-07`), mensagens de recusa.
- [x] "Pedidos da mesa": consulta a cada 10 segundos e ao voltar à aba, cancelamento, conta fechada.
- [x] "Chamar garçom" e "Pedir a conta" (forma de pagamento, troco opcional).
- [x] Conferido no navegador (375 e 1280 px, teclado): toque duplo e queda de rede no envio geram um pedido só; esgotado, preço mudado e pausa mostram a mensagem certa; a mudança de status e o fechamento da conta aparecem sozinhos. Lighthouse no celular: "Pedidos da mesa" 92 a 93 e carrinho 92 a 93 (acessibilidade e boas práticas 100).

**Pronto quando:** um pedido válido aparece em "Pedidos da mesa"; cada recusa mostra a mensagem certa; toque duplo gera um pedido só.

### Fase 4 · Painel: pedidos, chamados e mesas (M)

- [x] Layout do painel feito direto, sem proposta prévia, a pedido do dono do projeto.
- [x] Login (`/entrar`) e proteção das rotas do painel (DT-22).
- [x] Quadro de pedidos em tempo real, som com botão de ativação, anúncio para leitor de tela, aviso de reconexão.
- [x] Funções `atualizar_status_pedido`, `fechar_conta` e `atender_chamado`, com testes.
- [x] Detalhe do pedido, avançar status, cancelar com motivo, imprimir (80 mm e folha).
- [x] Tela "Mesas" com conta aberta e "Fechar conta".
- [x] Histórico com filtros.
- [x] Conferido no navegador (1280 e 375 px, teclado, axe sem problemas): o pedido aparece no painel em menos de 1 segundo; a mudança de status chega ao celular em até 10 segundos; fechar a conta com pedido em andamento é bloqueado e mostra quais pedidos impedem; o cancelamento pelo cliente gera aviso no painel. Lighthouse no celular de `/entrar`: 83 a 92 (acessibilidade e boas práticas 100). As telas com login não foram medidas pelo Lighthouse: com a sessão aberta, a ferramenta não terminava a análise neste computador.

**Pronto quando:** com o celular numa mesa e o painel no computador, o pedido aparece na hora; a mudança de status chega ao celular em até 10 segundos; fechar a conta com pedido em andamento é bloqueado.

### Fase 5 · Painel: cardápio, mesas e configurações (G)

- [x] Categorias: criar, renomear, ocultar, ordenar, excluir (`PAIN-09`, `PAIN-10`).
- [x] Produtos: criar, editar, foto reduzida no navegador (`PAIN-11`), grupos vinculados, esgotado e ocultar rápidos na lista.
- [x] Grupos e opções: criar, editar, mínimo e máximo, esgotado.
- [x] Mesas: cadastro, ativar e desativar, gerar novo QR, folha de QR codes para imprimir.
- [x] Configurações: nome, descrição, editor de horários, formas de pagamento, pausar pedidos.
- [x] Conferido no navegador (1280 e 375 px, teclado, axe sem problemas): mudar o preço muda o cardápio do cliente; o produto esgotado não pode ser aberto nem comprado; depois de gerar um novo QR, o antigo mostra "Este QR code não está mais ativo"; desativar mesa com conta aberta e excluir mesa com histórico são recusados com explicação; a pausa aparece no cabeçalho e no cardápio do cliente. As telas com login continuam sem Lighthouse (ver fase 4).

**Pronto quando:** mudar um preço muda o cardápio do cliente; marcar como esgotado bloqueia a compra; o QR antigo de uma mesa para de funcionar depois de gerar um novo.

### Fase 6 · Modo demonstração (M)

- [x] Login anônimo ligado no `supabase/config.jsonc`.
- [x] `criar_loja_teste` (cópia, pedidos de exemplo, limite) e `limpar_demo`, com testes.
- [x] Botão "Testar o painel", guia inicial com o QR da Mesa 1, mensagem de loja expirada e de demonstração cheia.
- [x] Rota `/api/cron/limpeza` (com `CRON_SECRET`, remoção das fotos) e `vercel.json` com o cron diário.
- [x] Selo e avisos de demonstração (`DEMO-02`, `DEMO-08`); páginas das lojas de teste fora dos buscadores.
- [x] Conferido no navegador (1280 e 375 px, axe sem problemas): dois navegadores recebem lojas diferentes, e um não lê nada do outro nem pela API; o pedido feito pela Mesa 1 da loja de teste chega ao painel em menos de 1 segundo; com a expiração forçada, a limpeza apaga a loja, as fotos e o visitante, e "Criar outra" abre uma loja nova; com 200 lojas ativas aparece "A demonstração está cheia agora". Lighthouse no celular de `/`: 94 e 96.

**Pronto quando:** dois navegadores recebem lojas diferentes e um não vê nada do outro; rodar a limpeza com a expiração forçada apaga a loja e as fotos.

### Fase 7 · Publicação (P)

- [x] (você) Criar o repositório no GitHub; push quando você pedir. Público, github.com/Novellirian/cardapio-digital (2026-12-20).
- [x] Projeto Supabase na região de São Paulo; `npx supabase link` e `npx supabase db push`; dados iniciais da loja modelo. Feito em 2026-12-20: as 10 migrations, e só o `01_loja_modelo.sql`, rodado com `npx supabase db query --remote -f` (o `db push` foi sem `--include-seed`, que levaria também o seed só local). Conferido pela API: o cardápio público responde e a tabela `lojas` é negada sem login.
- [x] Gancho que recusa cadastro que não seja anônimo (DT-25), porque desligar o cadastro bloqueia também o login anônimo.
- [x] Auth: login anônimo ligado, cadastro ligado (DT-25), gancho "antes de criar usuário" ligado em Auth Hooks (`privado.antes_de_criar_usuario`), conta do dono criada à mão já confirmada e vinculada à loja modelo em `membros_loja`. Conferido pela API em 2026-12-20: cadastro por e-mail recusado com 403; o visitante anônimo não lê nenhuma tabela, cria a loja de teste e só enxerga ela e os pedidos de exemplo.
- [ ] Projeto na Vercel a partir do repositório, região de São Paulo, variáveis de ambiente, cron.
- [x] Verificadores de segurança e desempenho do Supabase (`npx supabase issues --remote`): só os avisos esperados. "Função `security definer` executável por `anon`/`authenticated`" nas 7 funções públicas e nas da equipe, que são assim de propósito (DT-04), e "índice sem uso", porque o banco acabou de ser criado.

**Pronto quando:** o fluxo completo funciona no endereço público, num celular de verdade.

### Fase 8 · Qualidade e material do portfólio (M)

- [ ] Revisão com a skill `web-design-guidelines`; teclado, foco, contraste, `prefers-reduced-motion` e rótulos para leitor de tela em todas as telas.
- [ ] Lighthouse ≥ 90 no celular em `/`, `/cardapio`, `/mesa/[codigo]` e `/mesa/[codigo]/pedidos`; conferência em 375 e 1280 px. Local, servidor aquecido (2026-12-20): `/entrar` 96 a 97 (era 83 a 87, antes de adiar o supabase-js), `/` 95 a 96, `/mesa/[codigo]` 91 a 92, `/cardapio` 86 a 91 e `/mesa/[codigo]/pedidos` 86 a 93. A primeira medição depois de ligar o servidor sai bem pior (66 na mesa) e não conta. Medir de novo no endereço público: localmente os scripts chegam na hora e atrasam o desenho da capa e do título, o que piora o LCP simulado.
- [x] Teste de ponta a ponta com Playwright + axe: pedido na mesa → painel → status → cliente vê (também "Testar o painel"). Passando no CI do GitHub.
- [ ] README com prints, link da demo, stack, como rodar e créditos das fotos. Rascunho pronto (o que faz, stack, decisões, como rodar, testes e fotos); faltam o link da demo e os prints.
- [ ] Roteiro e gravação do vídeo; prints para o portfólio.
- [ ] Textos atualizados na página do projeto no portfólio.

**Pronto quando:** relatórios do Lighthouse ≥ 90, teste de ponta a ponta passando no CI, e a página do portfólio com demo, vídeo, prints e GitHub.

## Ao fim de cada fase

1. Lint, tipos e testes passando.
2. Telas novas conferidas em 375 e 1280 px, no teclado e com o Lighthouse.
3. Commits pequenos em português, sem push.
4. Checklist marcado aqui, e "Situação" e `CLAUDE.md` atualizados.

## Riscos

| Risco | Como lidar |
|---|---|
| Supabase gratuito pausa após 7 dias sem atividade | A limpeza diária gera atividade. Conferir a demo antes de mandar o link numa proposta; se pausar, reativar no painel do Supabase. |
| Vercel Hobby é só para uso não comercial | Ok para portfólio. Para cliente real: contas no nome dele e, possivelmente, planos pagos (Supabase Pro elimina a pausa). |
| Plano gratuito do Supabase permite 2 projetos ativos | Desenvolvimento local com Docker; este projeto ocupa uma vaga. |
| Sem serviço de e-mail, o Supabase só envia e-mail para a equipe do projeto | v1 sem autocadastro e sem recuperação de senha (DT-18). |
| QR fotografado e usado fora da loja (trote) | Confirmação da equipe (`STAT-03`) e novo QR (`MESA-03`). Código que muda sozinho fica para depois. |
| Visitante coloca conteúdo ofensivo na loja de teste | Só acessível pelos QR da própria loja de teste, fora dos buscadores, apagada em 24 horas. |
| A chave pública permite chamar as funções direto, sem o site | As funções validam tudo; limites diários (`PED-11`, `DEMO-10`). |
| Criação em massa de lojas de teste | Limite de login anônimo por endereço do Supabase e `DEMO-10`; Turnstile se precisar. |
| Partes mais complexas: `criar_pedido` e a cópia da loja | Teste pgTAP para cada regra. |
| Virtualização desligada impede o Docker | Plano B: segundo projeto Supabase na nuvem para desenvolvimento (DT-08). |

## Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-17 | Consumo no local: o cliente pede pelo QR da mesa. Sem entrega nem retirada. |
| 2026-12-17 | O produto atende uma loja; a separação por loja fica por dentro, para a demonstração (DT-03). |
| 2026-12-17 | Atendimento só na mesa; balcão com senha fica para depois. |
| 2026-12-17 | Desenvolvimento local com Docker (DT-08). |
| 2026-12-17 | Demonstração com loja de teste por visitante (DT-06). |
| 2026-12-17 | Pedidos de exemplo claramente fictícios na loja de teste (`DEMO-06`). |
| 2026-12-17 | Fotos de banco gratuito (Unsplash ou Pexels), com créditos no README. |
| 2026-12-17 | Sem captcha no início; Turnstile só se houver abuso. |
| 2026-12-17 | Loja fictícia: Brasa & Fumaça Burger. |
| 2026-12-18 | Identidade visual feita direto, sem proposta prévia, a pedido do dono do projeto (DT-21). |
| 2026-12-18 | Um carrinho por mesa, não por loja (`CARR-01`, DT-12). |
| 2026-12-18 | Fotos da loja modelo como arquivos estáticos do site (DT-21). |
| 2026-12-18 | "Pedidos da mesa" atualizada com `router.refresh()`, sem biblioteca de busca no navegador (DT-09). |
| 2026-12-18 | O celular guarda o código secreto dos próprios pedidos e o último nome usado (DT-12). |
| 2026-12-19 | Painel no navegador, com a sessão do Supabase no aparelho e uma nova leitura a cada evento do Realtime (DT-22). Layout feito direto, sem proposta prévia. |
| 2026-12-19 | Entrada na demonstração pelo navegador, pedidos de exemplo gravados pelo banco e visitante sem "Sair" (DT-24). Vitest no ambiente `node` (DT-15). |
| 2026-12-19 | Cadastro pelo painel direto nas tabelas, com funções do banco só para o que precisa ser de uma vez; QR code desenhado no navegador com `uqr` (DT-23). |

## Pendências

- Projeto Supabase e conta na Vercel: fase 7.
