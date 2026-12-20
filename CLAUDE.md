@AGENTS.md

# Cardápio digital com pedidos na mesa

Projeto demonstrativo do portfólio (github.com/Novellirian/Rian). O cliente, sentado na hamburgueria, lê o QR code da mesa, vê o cardápio, faz o pedido, chama o garçom e pede a conta pelo celular. A equipe recebe tudo em tempo real num painel com login e cuida do cardápio, das mesas e da loja.

A loja de exemplo é fictícia, a **Brasa & Fumaça Burger**, e tudo é identificado como "Projeto demonstrativo". Quem avalia a demo é dono de pequeno negócio, não programador.

**Situação atual:** veja a seção "Situação" de [docs/plano.md](docs/plano.md).

## Documentos

| Arquivo | Quando ler |
|---|---|
| [docs/plano.md](docs/plano.md) | No início de cada sessão: escopo da v1, fase atual com checklist, riscos e decisões tomadas. |
| [docs/regras-de-negocio.md](docs/regras-de-negocio.md) | Antes de implementar ou mudar qualquer comportamento. Cada regra tem um código (ex.: `PED-03`). |
| [docs/modelo-de-dados.md](docs/modelo-de-dados.md) | Antes de criar migration, política de acesso ou função do banco. |
| [docs/decisoes-tecnicas.md](docs/decisoes-tecnicas.md) | Antes de trocar biblioteca, serviço ou abordagem. Decisão nova entra lá. |

Se uma regra, tabela ou decisão mudar, atualize o documento correspondente no mesmo commit.

## Stack

Next.js 16 (App Router) + TypeScript · Supabase (Postgres, Auth, Storage, Realtime) · Tailwind CSS v4 + shadcn/ui · Zod · Zustand · Vitest, pgTAP, Playwright + axe · GitHub Actions · Vercel Hobby + Supabase Free.

## Comandos

Manter esta lista atualizada.

- `npm run dev`: app em http://localhost:3000
- `npm run lint`
- `npm run typecheck`: gera os tipos de rota do Next e roda o `tsc`
- `npm test`: Vitest uma vez (`npm run test:watch` para modo contínuo)
- `npm run test:e2e`: Playwright + axe em `e2e/` (precisa do Supabase local com os seeds e de `npm run build` antes; sobe `next start` na porta 3100 sozinho)
- `npm run build`
- `npx supabase start` / `npx supabase stop`: banco local (o Docker Desktop precisa estar aberto)
- `npx supabase db reset`: recria o banco local com as migrations e os dados de exemplo
- `npx supabase migration new <nome>`: cria uma migration
- `npx supabase test db`: testes do banco (pgTAP)
- `npm run db:tipos`: regenera os tipos TypeScript do banco em `src/lib/supabase/tipos-banco.ts` (rodar depois de cada migration)
- `npx supabase issues`: verificador de segurança e desempenho do Supabase (rodar ao fim de mudanças no banco)

Local: login da equipe em http://localhost:3000/entrar com `equipe@example.com` / `senha-local-123`; Mesa 1 em http://localhost:3000/mesa/mesa-1-local (ver `supabase/seeds/02_somente_local.sql`). Loja de teste de visitante em http://localhost:3000/demonstracao/painel (com `NEXT_PUBLIC_MODO_DEMO=true`). Limpeza da demonstração: `GET /api/cron/limpeza` com `Authorization: Bearer <CRON_SECRET>`. Supabase Studio em http://127.0.0.1:54323.

Ambiente: Windows 11, PowerShell e Git Bash; Node 24 (`.nvmrc`). O Supabase local é configurado em `supabase/config.jsonc`, e as chaves locais ficam em `.env.local` (fora do Git; modelo em `.env.example`).

## Estrutura

- `src/app/`: páginas (App Router). Cache Components está ligado (padrão do Next 16.5).
- `src/components/`: componentes do projeto; `src/components/ui/`: componentes do shadcn/ui.
- `src/components/cardapio/`: telas do cliente (cabeçalho da loja, menu de categorias, cartão e janela do produto, barra e tela do carrinho com o envio, "Pedidos da mesa" com a comanda de cada pedido, chamar garçom e pedir a conta, estados de aviso).
- `src/components/painel/`: painel da equipe (DT-22). `provedor-painel.tsx` confere a sessão, assina o Realtime e oferece `usePainel()`; cabeçalho com som e aviso de conexão, quadro de pedidos, detalhe do pedido (linha do tempo, cancelar, imprimir), mesas com fechar conta, histórico e o formulário de login. Cadastro (fase 5, DT-23): `tela-cardapio.tsx` (categorias e produtos), `editor-produto.tsx` (janela lateral com foto), `cadastro-adicionais.tsx`, `tela-cadastro-mesas.tsx` (QR codes e folha para imprimir), `tela-configuracoes.tsx` (pausa, dados, pagamento, horários); `campos.tsx` tem os campos, a chave liga/desliga, os botões de ordem e a confirmação; `use-leitura.ts` lê os dados de cada tela. Páginas em `src/app/painel/` e `src/app/entrar/`.
- `src/components/demonstracao/` e `src/lib/demonstracao/`: modo demonstração (DT-24): entrada em `/demonstracao/painel` (login anônimo e `criar_loja_teste`), guia da loja de teste com o QR da Mesa 1, textos e a limpeza diária chamada por `src/app/api/cron/limpeza/route.ts` (cron em `vercel.json`; cliente com a chave secreta em `src/lib/supabase/secreto.ts`).
- `src/app/mesa/[codigo]/acoes.ts`: Server Actions do cliente (enviar pedido, cancelar, chamar a equipe), que conferem o formato com Zod e chamam as funções do banco.
- `src/lib/`: funções puras e utilitários, com os testes `*.test.ts` ao lado. `src/lib/cardapio/` tem os tipos das respostas do banco, a leitura no servidor e as regras dos adicionais; `carrinho.ts` (regras) e `carrinho-store.ts` (Zustand); `pedidos-store.ts` (pedidos enviados deste celular); `src/lib/pedidos/` (tipos, esquemas Zod, leitura e textos do pedido e dos chamados); `horario.ts` (textos de horário); `use-atualizar-sozinho.ts` (consulta a cada 10 segundos); `src/lib/painel/` (tipos, consultas e ações pelo navegador, regras e textos do painel, impressão, som; no cadastro: `cadastro.ts`, `ordem.ts`, `foto.ts`, `horarios.ts`, `qr.ts` e `folha-qr.ts`); `use-relogio.ts` (hora compartilhada para o "há X min"); `src/lib/supabase/navegador.ts` (cliente com a sessão da equipe).
- `public/fotos/modelo/`: fotos da loja modelo (o banco guarda `modelo/<arquivo>`, ver DT-21).
- `supabase/`: configuração, migrations, dados iniciais em `seeds/` (`01_loja_modelo.sql` vai para produção; `02_somente_local.sql` nunca) e testes pgTAP em `tests/database/`.
- `e2e/`: testes de ponta a ponta (Playwright + axe) e `ajuda.ts` com o pedido na mesa e a conferência do axe; configuração em `playwright.config.ts`.
- `.github/workflows/ci.yml`: lint, tipos, testes, build, testes do banco e ponta a ponta.

## Regras de trabalho

- **Português do Brasil em tudo**: interface, documentação, commits e nomes do domínio no código (`Pedido`, `Mesa`, `criarPedido`; tabelas e colunas em `snake_case` português). Termos de framework e bibliotecas ficam como são.
- **Textos para o cliente final sem jargão técnico.** Nada de "API", "token", "erro 500" na interface. Detalhe técnico só nos documentos e no README.
- **Nunca inventar** clientes, depoimentos, números ou resultados. Dados fictícios só dentro da loja de exemplo, sempre identificados como demonstração.
- **Qualidade em toda tela**: mobile-first; conferir em 375 px e 1280 px; Lighthouse ≥ 90 no celular; contraste AA; foco visível; tudo operável por teclado; respeitar `prefers-reduced-motion`.
- **Mudança visual grande** (identidade, layout de uma tela, novo padrão de componente): propor e esperar aprovação antes de implementar.
- **Commits pequenos e descritivos em português.** Nunca fazer push sem pedido explícito. Repositório Git em SHA-1.
- **Nada de chave ou dado sensível no código ou no Git.** Tudo em variáveis de ambiente; `.env.example` lista os nomes, sem valores.

## Regras técnicas que não se quebram

1. **RLS ativado em toda tabela do schema `public`.** A equipe acessa por pertencimento à loja (`membros_loja`), nunca por um `loja_id` vindo do navegador.
2. **O cliente anônimo não acessa nenhuma tabela.** Tudo o que ele vê ou faz passa por funções do banco que recebem o código da mesa (ou do pedido) e devolvem só o necessário.
3. **O banco é a fonte da verdade** para preço, horário, disponibilidade e transições de status. A interface exibe; o banco recalcula e valida.
4. **Dinheiro em centavos** (`integer`). Formatar com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`.
5. **O banco só muda por migration** (`supabase/migrations`), nunca pelo painel do Supabase. Migration que mexe em acesso ou regra vem com teste pgTAP.
6. **Funções `security definer`** usam `set search_path = ''` e nomes qualificados; as que não são públicas recebem `revoke execute ... from public`. Funções internas ficam no schema `privado`, que a API não expõe.
7. **A chave secreta do Supabase só existe no servidor** (`import 'server-only'`) e só é usada na rota de limpeza da demonstração.
8. **Testes citam o código da regra** que verificam, ex.: `it('PED-03: recusa pedido com a loja fechada')`.

## Ferramentas

- **Chrome DevTools MCP**: conferir telas em 375 e 1280 px, navegação por teclado e rodar o Lighthouse. Sem ele, use o Playwright (já instalado; `npx playwright install chromium` na primeira vez) para capturas e teclado, e `npx lighthouse` com `CHROME_PATH` apontando para o Chromium do Playwright. Meça o Lighthouse no build de produção (`npm run build` e `npx next start`), mais de uma vez: neste computador a nota varia bastante entre execuções.
- Skills: `frontend-design` (propostas visuais), `vercel-react-best-practices` (ao escrever ou revisar componentes), `web-design-guidelines` (revisão de acessibilidade e UX ao fim das fases com tela).

## Ao terminar cada fase

1. Lint, tipos e testes passando.
2. Telas novas conferidas em 375 e 1280 px, no teclado e com o Lighthouse.
3. Checklist da fase marcado em `docs/plano.md` e esta página atualizada (comandos, estrutura).
