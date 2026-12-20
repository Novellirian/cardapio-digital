# Cardápio digital com pedidos na mesa

**Projeto demonstrativo.** O cliente, sentado na hamburgueria, lê o QR code da mesa, vê o cardápio, faz o pedido, chama o garçom e pede a conta pelo celular, sem instalar nada e sem cadastro. A equipe recebe tudo na hora num painel e cuida do cardápio, das mesas e da loja.

A loja usada na demonstração, a **Brasa & Fumaça Burger**, é fictícia. Preços, pedidos e clientes de exemplo também.

<!-- Fase 7: link da demonstração. Fase 8: prints e vídeo. -->

## Como testar

Na página inicial da demonstração há dois caminhos:

- **Abrir o cardápio como cliente**: a mesa de demonstração da loja modelo. Dá para montar o pedido e enviar, mas ninguém vai preparar.
- **Testar o painel da loja**: cria, sem cadastro, uma loja de teste só sua, com pedidos de exemplo. Leia o QR code da Mesa 1 com o celular, faça um pedido e veja ele chegar no painel. A loja de teste dura 24 horas.

## O que o sistema faz

**Para o cliente na mesa (celular)**

- Cardápio por categorias, com foto, descrição, preço e itens esgotados.
- Adicionais (obrigatórios ou opcionais, com limite), observação e quantidade.
- Carrinho guardado no aparelho; envio com nome opcional.
- "Pedidos da mesa": o andamento de cada pedido e o total da conta, atualizados sozinhos. Dá para cancelar o próprio pedido enquanto a cozinha não aceitou.
- Chamar o garçom e pedir a conta, com a forma de pagamento.
- Avisa quando a loja está fechada (com o próximo horário) ou pausada.

**Para a equipe (painel, no celular ou no computador)**

- Pedidos e chamados em tempo real, com aviso sonoro, num quadro por etapa: recebido, em preparo e pronto.
- Cancelamento com motivo, que o cliente vê, e impressão do pedido em impressora de cupom ou folha comum.
- Mesas: livre, ocupada, chamou o garçom ou pediu a conta, com o total e o botão de fechar a conta.
- Histórico de pedidos e contas, com filtros.
- Cardápio: categorias, produtos com foto, adicionais, esgotado, ocultar e ordem.
- Mesas e QR codes: cadastro, folha para imprimir e troca do QR de uma mesa.
- Configurações: dados da loja, horários, formas de pagamento e pausa nos pedidos.

## Stack

Next.js 16 (App Router) e TypeScript · Supabase (Postgres, Auth, Storage e Realtime) · Tailwind CSS v4 e shadcn/ui · Zod · Zustand · Vitest, pgTAP e Playwright com axe · GitHub Actions · Vercel.

## Decisões técnicas em destaque

- **A segurança mora no banco.** Toda tabela tem RLS; a equipe só alcança a própria loja, pelo vínculo em `membros_loja`. O cliente na mesa não acessa nenhuma tabela: tudo passa por funções do banco que recebem o código da mesa e devolvem só o necessário.
- **O banco é a fonte da verdade.** Preço, horário, disponibilidade e mudanças de status são recalculados e validados no Postgres, mesmo que alguém chame a API sem o site. Dinheiro em centavos inteiros.
- **Tempo real só onde importa.** O painel usa o Realtime do Supabase; o celular do cliente consulta a cada 10 segundos, o que dispensa liberar tabelas para visitantes.
- **Demonstração isolada por visitante.** "Testar o painel" faz um login anônimo e copia a loja modelo numa transação. Uma limpeza diária (Vercel Cron) apaga as lojas vencidas e as fotos. O cadastro pelo site só aceita esse login anônimo; as contas da equipe são criadas pela plataforma.
- **Testes que provam o isolamento.** Os testes pgTAP conferem, regra por regra, que uma loja não lê nem altera nada da outra, e que o visitante sem login só chega às funções públicas. Cada teste cita o código da regra que verifica (ex.: `PED-03`).

A justificativa de cada escolha, com as alternativas descartadas, está em [docs/decisoes-tecnicas.md](docs/decisoes-tecnicas.md).

## Rodar localmente

Requisitos: Node 24 e Docker Desktop aberto. Não precisa de conta em nenhum serviço: o Supabase roda inteiro no Docker.

```bash
npm install
npx supabase start          # banco local, com os dados de exemplo
cp .env.example .env.local  # preencha com os valores de `npx supabase status`
npm run dev                 # http://localhost:3000
```

Com o banco local:

- painel em http://localhost:3000/entrar, com `equipe@example.com` / `senha-local-123`;
- Mesa 1 em http://localhost:3000/mesa/mesa-1-local.

Essa conta e essa mesa existem só no banco local.

## Testes

| Comando | O que roda |
|---|---|
| `npm test` | Regras puras (Vitest) |
| `npx supabase test db` | Acesso, isolamento e funções do banco (pgTAP) |
| `npm run build` e `npm run test:e2e` | Ponta a ponta no celular com Playwright e axe: pedido na mesa → painel → status → cliente vê; e "Testar o painel" |
| `npm run lint` e `npm run typecheck` | Lint e tipos |

O GitHub Actions roda tudo isso a cada push, com um Supabase temporário.

## Documentação

- [Plano de desenvolvimento](docs/plano.md)
- [Regras de negócio](docs/regras-de-negocio.md)
- [Modelo de dados](docs/modelo-de-dados.md)
- [Decisões técnicas](docs/decisoes-tecnicas.md)

## Fotos

As fotos da loja de exemplo são do [Unsplash](https://unsplash.com), usadas sob a [licença do Unsplash](https://unsplash.com/license), e ficam em `public/fotos/modelo/`. Identificadores das fotos originais: 1603064752734-4c48eff53d05, 1553979459-d2229ba7433b, 1607013251379-e6eecfffe234, 1572802419224-296b0aeee0d9, 1615297928064-24977384d0da, 1525059696034-4967a8e1dca2, 1630384060421-cb20d0e0649d, 1623238913973-21e45cced554, 1639024471283-03518883512d, 1581636625402-29b2a704ef13, 1600271886742-f049cd451bba, 1548839140-29a749e1cf4d, 1621263764928-df1444c5e859, 1624353365286-3f8d62daad51, 1579954115545-a95591f28bfc, 1617305855058-336d24456869 e 1551782450-a2132b4ba21d (capa). Cada uma abre em `https://images.unsplash.com/photo-<identificador>`.
