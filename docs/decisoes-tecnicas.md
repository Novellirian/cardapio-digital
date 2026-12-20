# Decisões técnicas

Registro curto das escolhas do projeto: o que foi decidido, por quê e o que se descartou. Decisão nova ganha o próximo número. Decisão revista não é apagada: marque como "Substituída por DT-xx" e escreva a nova.

Todas aceitas em 2026-12-17, salvo indicação.

## DT-01 · Next.js 16 com App Router e TypeScript

- **Decisão:** aplicação em Next.js 16 (App Router), TypeScript em modo estrito.
- **Por quê:** é a mesma base do portfólio; o cardápio é montado no servidor e abre rápido no celular; publicação gratuita na Vercel.
- **Alternativas:** Vite + React (sem renderização no servidor pronta); Remix/React Router (menos familiar e sem ganho aqui).
- **Consequências:** sessão do Supabase renovada no `proxy.ts` (o antigo `middleware.ts`) com `@supabase/ssr`. O cardápio pode ser guardado em cache por loja e invalidado quando a equipe edita; a situação aberta/fechada é sempre calculada na hora.
- **Atualização (2026-12-18):** o projeto foi criado com o Next 16.5, que já vem com Cache Components ligado. Mantido: tudo é dinâmico por padrão, o que é cacheado é marcado com `'use cache'`, e o que depende da requisição (sessão, situação da loja) fica dentro de `<Suspense>`. Antes de usar uma API do Next, ler o guia correspondente em `node_modules/next/dist/docs/` (ver `AGENTS.md`).

## DT-02 · Supabase para banco, login, fotos e tempo real

- **Decisão:** Supabase (Postgres, Auth, Storage e Realtime).
- **Por quê:** um serviço só cobre tudo de que o projeto precisa, no plano gratuito. O login anônimo resolve a demonstração (DT-06), e as regras de acesso ficam no próprio banco (DT-04).
- **Alternativas:** Neon + Drizzle + Auth.js (três ou quatro serviços, sem tempo real nem armazenamento de fotos); Firebase (banco não relacional, ruim para pedidos, itens e contas); backend próprio em .NET (já aparece no projeto da clínica, e este mostra outra stack).
- **Consequências:** dependência de um fornecedor; as regras ficam em SQL, que é portátil para qualquer Postgres.

## DT-03 · Produto de uma loja, dados separados por loja por dentro

- **Decisão:** o sistema atende uma loja (a hamburgueria), mas toda tabela tem `loja_id` e o acesso é isolado por loja.
- **Por quê:** é o que permite a demonstração dar a cada visitante uma cópia isolada da loja (DT-06). Numa instalação real há uma linha em `lojas` e nada muda para o cliente.
- **Alternativas:** banco sem noção de loja, com a demo compartilhada e restaurada uma vez por dia (qualquer visitante poderia bagunçar o que os outros veem).
- **Consequências:** uma coluna a mais por tabela e chaves compostas. Um índice único garante uma só loja que não é de teste.

## DT-04 · Isolamento garantido pelo banco

- **Decisão:** RLS em todas as tabelas, chaves compostas `(id, loja_id)`, permissão por coluna, e cliente anônimo sem acesso direto a tabelas (só a funções que recebem o código da mesa).
- **Por quê:** a separação não depende de o código da aplicação lembrar de filtrar. Um erro na interface não vaza dados de outra loja.
- **Alternativas:** filtrar por `loja_id` na aplicação (um esquecimento vaza dados); liberar leitura pública do cardápio direto nas tabelas (permite listar as lojas de teste pela API).
- **Consequências:** toda tabela e função nova precisa de política e de teste pgTAP (ver [modelo-de-dados.md](modelo-de-dados.md)). O verificador do Supabase na nuvem avisa que funções `security definer` podem ser chamadas por `anon` e `authenticated` (lints 0028 e 0029). É o desenho escolhido: as públicas recebem o código da mesa ou do pedido, e as da equipe conferem o vínculo com a loja. O aviso não aparece no Supabase local, que ainda não tem essas verificações.

## DT-05 · Regras críticas em funções do banco

- **Decisão:** criar pedido, mudar status, fechar conta e chamar a equipe são funções Postgres que validam e gravam numa única transação.
- **Por quê:** o banco é a fonte da verdade e nada depende do que o celular envia. A chave secreta não precisa existir no caminho do pedido.
- **Alternativas:** Server Actions com a chave secreta (ignora o RLS e espalha a chave pelo servidor); validar só no navegador (inseguro).
- **Consequências:** parte da lógica fica em PL/pgSQL, testada com pgTAP. As Server Actions validam o formato com Zod antes de chamar a função, para dar mensagens melhores.

## DT-06 · Demonstração com loja de teste por visitante

- **Decisão:** "Testar o painel" faz login anônimo no Supabase e cria uma cópia da loja modelo só daquele visitante, que expira em 24 horas.
- **Por quê:** ninguém consegue estragar a demo para os outros, o visitante testa tudo sem senha, e ele vê o fluxo completo pedindo pelo celular com o QR da própria loja de teste.
- **Alternativas:** usuário de teste compartilhado com restauração diária (mais simples, mas vulnerável a vandalismo visível por até 24 horas).
- **Consequências:** função de cópia, limpeza diária e limites contra abuso. A página do portfólio não terá usuário e senha.

## DT-07 · Limpeza diária pelo Vercel Cron

- **Decisão:** uma rota `/api/cron/limpeza`, protegida por `CRON_SECRET`, roda uma vez por dia: chama `limpar_demo()` e remove as fotos das lojas apagadas pela API do Storage.
- **Por quê:** o plano gratuito da Vercel permite cron diário. A rotina também gera atividade no banco, o que evita a pausa do Supabase gratuito após 7 dias sem uso.
- **Alternativas:** `pg_cron` dentro do banco (não remove arquivos do Storage e não conta como uso externo); agendamento no GitHub Actions (desativado em repositórios sem atividade por 60 dias).
- **Consequências:** a chave secreta existe só nessa rota. O horário do cron gratuito tem precisão de uma hora, o que basta.

## DT-08 · Desenvolvimento local com Docker e Supabase CLI

- **Decisão:** Supabase rodando localmente (Docker Desktop + WSL2), com a CLI instalada como dependência do projeto.
- **Por quê:** recriar o banco leva segundos, os testes pgTAP rodam localmente e no CI do mesmo jeito, e o projeto ocupa só uma das duas vagas gratuitas do Supabase na nuvem, deixando a outra para o próximo projeto do portfólio.
- **Alternativas:** segundo projeto Supabase na nuvem para desenvolvimento (não instala nada, mas gasta a segunda vaga e os testes ficam mais lentos).
- **Consequências:** instalação inicial mais trabalhosa (WSL2, Docker Desktop, reinício). Se a virtualização não estiver disponível no computador, vale a alternativa.

## DT-09 · Cliente consulta a cada 10 segundos; painel em tempo real

- **Decisão:** a página "Pedidos da mesa" consulta `pedidos_da_mesa` a cada 10 segundos e ao voltar para a aba. O painel usa o Realtime do Supabase.
- **Por quê:** o cliente anônimo não tem acesso a tabelas (DT-04), e o Realtime exigiria liberar esse acesso. Para o cliente, 10 segundos é imperceptível; para a equipe, o tempo real importa.
- **Alternativas:** Broadcast privado do Realtime para o cliente (mais peças e regras de autorização).
- **Consequências:** carga pequena e previsível; nenhuma conexão aberta por cliente.
- **Atualização (2026-12-18):** a página é montada no servidor e um componente chama `router.refresh()` a cada 10 segundos com a aba visível, ao voltar para a aba e quando a internet volta (sem internet, não tenta). Não há biblioteca de busca no navegador. As ações (chamar, cancelar) usam `refresh()` dentro da Server Action, e a página volta atualizada na mesma resposta.

## DT-10 · Mesa identificada por código aleatório

- **Decisão:** o QR leva a `/mesa/{codigo}`, com 16 bytes aleatórios, nunca o número da mesa.
- **Por quê:** ninguém pede para outra mesa trocando um número no link, e um QR vazado é trocado sem reimprimir os outros (`MESA-03`).
- **Consequências:** a folha de QR codes precisa ser reimpressa só para a mesa trocada.

## DT-11 · Dinheiro em centavos inteiros

- **Decisão:** todos os valores em `integer` (centavos), no banco e no código.
- **Por quê:** evita erros de arredondamento de números com vírgula.
- **Consequências:** formatação só na exibição, com `Intl.NumberFormat` pt-BR.

## DT-12 · Carrinho no aparelho com Zustand

- **Decisão:** estado do carrinho em Zustand, persistido no `localStorage`, por loja, com validade de 12 horas.
- **Por quê:** o cliente não tem conta, o estado é pequeno, e o carrinho sobrevive a recarregar a página.
- **Alternativas:** Context + `localStorage` manual (mais código para o mesmo resultado); carrinho no servidor (exigiria sessão para anônimos).
- **Consequências:** cuidado com a hidratação (o carrinho só aparece depois de carregar no navegador).
- **Atualização (2026-12-18):** um carrinho por mesa, guardado pelo código do QR (`CARR-01`), porque as funções públicas não expõem o id da loja e o pedido vai para a mesa do QR. O estado fica em `src/lib/carrinho-store.ts`, e as regras puras, testadas, em `src/lib/carrinho.ts`.
- **Atualização (fase 3):** o carrinho guarda também a chave do envio em andamento (`PED-07`), apagada a cada mudança nas linhas. Um segundo estado, `src/lib/pedidos-store.ts`, guarda por mesa o número e o código secreto dos pedidos enviados deste celular (para mostrar "Enviado por você" e o botão de cancelar, `STAT-05`) e o último nome usado. Os pedidos guardados são esquecidos quando a conta fecha (`CONTA-06`) ou depois de 12 horas.

## DT-13 · Tailwind CSS v4 e shadcn/ui

- **Decisão:** Tailwind v4 para estilo; componentes shadcn/ui (base Radix) copiados para o projeto.
- **Por quê:** rapidez, e diálogos, menus e abas já vêm com foco, teclado e leitor de tela resolvidos, o que ajuda a cumprir AA.
- **Consequências:** identidade visual própria por cima dos componentes, proposta e aprovada antes (fases 2 e 4). Instalado com o preset "Nova" sobre Radix; a função `cn` vem do pacote `cn`, do próprio shadcn, no lugar de `clsx` + `tailwind-merge`.

## DT-14 · Validação com Zod

- **Decisão:** esquemas Zod compartilhados entre formulário e servidor.
- **Por quê:** uma definição só para as mensagens de erro na tela e para a checagem antes de chamar o banco.
- **Consequências:** o banco continua validando por conta própria (DT-05); o Zod existe para a experiência, não para a segurança.

## DT-15 · Testes e CI

- **Decisão:** Vitest para regras puras (preço da linha, grupos, texto de próxima abertura); pgTAP para acesso e funções do banco; Playwright + axe para um fluxo de ponta a ponta e acessibilidade. O GitHub Actions roda lint, tipos, testes, build e `supabase test db` com um Supabase temporário.
- **Por quê:** os testes de isolamento comprovam o que o portfólio promete, e o CI de repositório público é gratuito e não precisa de chaves.
- **Consequências:** cada regra coberta cita o código dela no nome do teste. O Vitest roda no ambiente `node` (2026-12-19): os testes são de funções puras, e o `jsdom` deixava cada arquivo cinco vezes mais lento e fazia a execução falhar de vez em quando ("Cannot read properties of undefined (reading 'config')"). Um teste de tela futuro pede o `jsdom` com o comentário `// @vitest-environment jsdom`.
- **Ponta a ponta (2026-12-20):** `@playwright/test` com `@axe-core/playwright`, em `e2e/`, contra o build de produção na porta 3100 e o Supabase local com os dois seeds. Dois fluxos num celular de 412 px: pedido na Mesa 1 → painel (1280 px, tempo real) → "Começar o preparo" → o cliente vê "Em preparo" na consulta automática; e "Testar o painel" → loja de teste com exemplos → pedido pela Mesa 1 dela chega ao quadro. Cada tela passa pelo axe (WCAG 2.1 A e AA) depois das animações de entrada, que no meio do esmaecimento dão falso alerta de contraste. No CI, um job próprio sobe o Supabase, monta o `.env.local` com `supabase status -o env` e guarda o relatório se falhar.

## DT-16 · Chaves novas do Supabase

- **Decisão:** usar `publishable` (navegador) e `secret` (servidor) desde o início.
- **Por quê:** as chaves antigas `anon` e `service_role` estão sendo descontinuadas pelo Supabase.
- **Consequências:** variáveis `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY`.

## DT-17 · Fotos reduzidas no navegador

- **Decisão:** antes do envio, o navegador redimensiona a foto (máx. 1200 px) e converte para WebP (`PAIN-11`). A exibição usa `next/image`.
- **Por quê:** economiza espaço e tráfego do plano gratuito; a transformação de imagens do Supabase é paga.
- **Consequências:** limite de 2 MB no bucket como segunda barreira.

## DT-18 · Contas da equipe criadas pela plataforma, sem e-mail

- **Decisão:** sem autocadastro e sem recuperação de senha por e-mail na v1.
- **Por quê:** sem um serviço de e-mail próprio, o Supabase só envia e-mails para membros da equipe do projeto. Para uma loja só, criar a conta à mão basta.
- **Consequências:** recuperação de senha entra quando houver serviço de e-mail (lista "depois" do plano).

## DT-19 · Nomes do domínio em português

- **Decisão:** tabelas, colunas, tipos e funções do domínio em português (`pedidos`, `criarPedido`), como no portfólio.
- **Por quê:** o vocabulário do negócio fica igual nos documentos, no banco e no código.
- **Consequências:** termos de framework continuam em inglês (`page.tsx`, `useState`).

## DT-20 · Hospedagem gratuita em São Paulo

- **Decisão:** Vercel Hobby e Supabase Free, ambos na região de São Paulo.
- **Por quê:** custo zero e menor latência para quem está no Brasil.
- **Região fixada no código:** `vercel.json` traz `"regions": ["gru1"]` (São Paulo), perto do banco (`sa-east-1`), para não depender da configuração do painel da Vercel.
- **Consequências:** o Vercel Hobby é só para uso não comercial (ok para portfólio). Um cliente real precisa de contas no nome dele e, possivelmente, de planos pagos; o Supabase Pro elimina a pausa por inatividade.

## DT-21 · Identidade visual e fotos da loja modelo

- **Decisão (2026-12-18):** tema escuro único, "carvão e brasa": fundo carvão quente (`#15110e`), texto creme (`#f5ebdd`), destaque laranja-brasa (`#ff6b2c`) e âmbar (`#ffb547`) no foco do teclado. Tipografia: Big Shoulders (títulos em caixa alta condensada, como letreiro), Bricolage Grotesque (texto) e Instrument Serif itálica só no "&" e em palavras de destaque. Grão sutil por cima da página. As cores e fontes ficam em `src/app/globals.css` e `src/app/layout.tsx`; o botão do shadcn/ui foi ajustado (pílula, altura mínima de 44 px).
- **Fotos:** 17 fotos do Unsplash (16 produtos e a capa) (licença gratuita, sem marcas visíveis), recortadas em 4:3 e convertidas para WebP, ficam em `public/fotos/modelo/` (cerca de 750 KB no total). O banco guarda `modelo/<arquivo>` e `src/lib/fotos.ts` decide de onde servir: arquivos estáticos (otimizados pelo `next/image`) ou o bucket do Supabase. Créditos no README.
- **Por quê:** as fotos da casa são escuras, o cardápio é usado à noite, na mesa, e o fundo escuro valoriza a comida. O dono do projeto dispensou a etapa de proposta e aprovação nesta fase. Com as fotos no próprio site, a loja modelo funciona em produção sem enviar arquivos ao Supabase.
- **Alternativas:** tema claro de papel kraft (bonito, mas briga com as fotos escuras); enviar as fotos ao bucket por script (mais uma etapa na publicação e uso da cota gratuita).
- **Consequências:** a fonte de título usa pesos fixos (700 e 800), porque o arquivo variável pesava quase 60 KB; a serifa de acento não é pré-carregada. A janela do produto é baixada depois que a página abre (`next/dynamic`).

## DT-22 · Painel no navegador, com a sessão do Supabase guardada no aparelho

- **Decisão (2026-12-18):** o painel (`/painel`, `/painel/mesas`, `/painel/historico`) roda no navegador. O login (`/entrar`) usa `signInWithPassword` do supabase-js com a chave publicável, e a sessão fica no `localStorage` (`src/lib/supabase/navegador.ts`). O servidor entrega só o contorno estático das páginas; o `ProvedorPainel` confere a sessão, descobre a loja por `membros_loja` e leva para `/entrar` quem não entrou. As leituras usam as tabelas (filtradas pelo RLS) e as mudanças passam por `atualizar_status_pedido`, `fechar_conta` e `atender_chamado`.
- **Tempo real:** um canal do Realtime por loja escuta `pedidos`, `chamados` e `comandas` filtrados por `loja_id`; cada mudança dispara uma nova leitura completa (com espera de 250 ms para juntar mudanças seguidas). A leitura também acontece ao reinscrever no canal, quando a internet volta e ao voltar para a aba, o que cobre a reconexão (`PAIN-03`). Pedidos e chamados novos tocam um aviso (Web Audio, liberado pelo botão "Ativar som de novos pedidos") e são anunciados ao leitor de tela (`PAIN-02`).
- **Por quê:** o Realtime e as funções da equipe precisam do cliente do Supabase no navegador de qualquer jeito; com a sessão também lá, não há cookies nem `@supabase/ssr`, e as páginas continuam estáticas com Cache Components. A segurança não depende da tela: sem sessão válida e sem vínculo com a loja, o banco não devolve nada (DT-04). O login anônimo da demonstração (fase 6) entra pelo mesmo caminho.
- **Alternativas:** sessão em cookies com `@supabase/ssr` e leitura no servidor (mais peças, páginas dinâmicas atrás de `<Suspense>` e o mesmo cliente no navegador para o tempo real); aplicar cada evento do Realtime direto na tela (menos leituras, mas os eventos não trazem os itens nem o nome da mesa e se perdem durante uma queda).
- **Tela de entrada (2026-12-20):** `/entrar` não baixa o supabase-js ao abrir (é o maior pacote do site e derrubava o Lighthouse para 83 a 87). Ele é carregado com `import()` quando há sessão guardada no aparelho (a chave fica em `src/lib/supabase/sessao.ts`, para conferir sem o pacote), quando a pessoa toca ou foca o formulário, e no envio.
- **Consequências:** o painel mostra um esqueleto por um instante antes de conferir a sessão. Cada mudança relê os pedidos em andamento, os chamados abertos e as mesas: poucas linhas para uma loja. O histórico lê até 200 linhas por dia e filtro.

## DT-23 · Cadastro pelo painel direto nas tabelas e QR code gerado no navegador

- **Decisão (2026-12-19):** as telas de cardápio, mesas e configurações (`/painel/cardapio`, `/painel/mesas/cadastro`, `/painel/configuracoes`) gravam direto nas tabelas pelo supabase-js, limitadas pelo RLS e pelas permissões por coluna (DT-04). O que precisa acontecer de uma vez só passa por funções do banco: `reordenar` (ordem de uma lista inteira), `definir_grupos_do_produto`, `definir_horarios` e `gerar_novo_codigo_mesa`. A ordem usa os botões "Subir" e "Descer" (`PAIN-09`). O QR code é desenhado no navegador com a biblioteca `uqr` (MIT, sem dependências, cerca de 4 KB), como um SVG; a folha para imprimir (seis etiquetas por A4) sai por um quadro escondido, como a impressão do pedido.
- **Fotos:** o navegador reduz a foto para no máximo 1200 px e converte para WebP antes de enviar ao bucket `fotos`, na pasta da loja (`PAIN-11`, DT-17). A foto antiga sai do armazenamento quando o produto troca de foto ou é excluído; as da loja modelo (`modelo/…`) são arquivos do site e ficam.
- **Por quê:** o painel já roda no navegador com a sessão da equipe (DT-22), e o banco já valida cada campo (checks, chaves únicas e estrangeiras, gatilhos). Uma função por operação simples repetiria essas regras. O QR no navegador dispensa serviço externo e funciona igual em produção e localmente.
- **Alternativas:** Server Actions com a sessão em cookies (ver DT-22); gerar o QR por um serviço on-line (depende de terceiros e expõe o código da mesa); arrastar para ordenar (difícil no teclado e no celular).
- **Consequências:** os erros do banco são traduzidos na tela (`src/lib/painel/cadastro.ts`): nome repetido (23505), item em uso (23503) e mesa com conta aberta. O cardápio do cliente lê o banco a cada visita, então as mudanças aparecem na hora (`PAIN-08`). Os testes das quatro funções e das exclusões estão em `supabase/tests/database/07_cadastro.test.sql`.

## DT-24 · Entrada na demonstração pelo navegador, com pedidos de exemplo gravados pelo banco

- **Decisão (2026-12-19):** "Testar o painel" leva a `/demonstracao/painel`, que no navegador faz o login anônimo (se ainda não houver sessão) e chama `criar_loja_teste()`. A função copia a loja modelo (`privado.copiar_loja`), abre o dia inteiro todos os dias (`HOR-08`) e grava os pedidos de exemplo direto nas tabelas (`privado.criar_pedidos_de_exemplo`), com preços e nomes do cardápio da cópia e linha do tempo coerente com o status. Um pedido de entrada por vez no navegador (a tela pode montar duas vezes e o visitante pode tocar de novo), para não criar dois visitantes. O visitante não tem "Sair" no painel, e sim "Início": sair apagaria o único acesso dele à loja.
- **Loja vencida:** o painel mostra "Esta loja de teste expirou" com "Criar outra", que chama `criar_loja_teste(true)`. Se a limpeza já apagou o visitante, a sessão guardada é descartada e um novo login anônimo é feito. A loja vencida fica para a limpeza, que apaga também as fotos (`DEMO-09`).
- **Limpeza:** `/api/cron/limpeza` confere `Authorization: Bearer <CRON_SECRET>` e usa a chave secreta (`src/lib/supabase/secreto.ts`, com `server-only`). Além das lojas vencidas, apaga os visitantes anônimos que entraram há mais de 24 horas e nunca criaram loja. O cron roda às 6h UTC (3h em Brasília), em `vercel.json`.
- **Por quê:** o login anônimo e a sessão já vivem no navegador (DT-22); fazer a entrada lá evita cookies e Server Actions só para isso. Gravar os exemplos pelo banco mantém a cópia inteira numa transação, sem passar pelas regras do pedido do cliente (horário, chave de envio, total esperado).
- **Alternativas:** criar os exemplos chamando `criar_pedido` (exigiria calcular o total antes e depois mudar o status de cada pedido); Server Action com a chave secreta (a chave sairia da rota de limpeza, contra a regra técnica 7).
- **Consequências:** o limite de logins anônimos por IP do Supabase (30 por hora) vale para a demonstração; acima dele, a tela avisa "Muitas tentativas seguidas". O guia da loja de teste guarda no aparelho que foi fechado.

## DT-25 · Cadastro ligado no Supabase, com um gancho que só aceita o login anônimo

- **Decisão (2026-12-20):** o cadastro de usuários continua ligado no Supabase, e o gancho "antes de criar usuário" (`privado.antes_de_criar_usuario`) recusa com 403 todo cadastro que não seja anônimo. As contas da equipe são criadas pela plataforma (painel do Supabase ou chave secreta), caminho em que o gancho não roda.
- **Por quê:** testado localmente, desligar o cadastro ("Allow new users to sign up") recusa também o login anônimo (`signup_disabled`), e o "Testar o painel" depende dele (DT-24). Com o cadastro ligado e sem o gancho, qualquer pessoa com a chave pública poderia criar uma conta por e-mail. Ela não veria nada, porque o acesso depende de `membros_loja`, mas a conta existiria.
- **Alternativas:** cadastro ligado e confirmação de e-mail obrigatória (a conta seria criada mesmo assim, só não entraria); desligar o provedor de e-mail (impediria o login da equipe).
- **Consequências:** o gancho é ligado em `supabase/config.jsonc` (local) e, em produção, à mão em Authentication > Auth Hooks (Postgres, schema `privado`). O gancho "antes de criar usuário" está disponível no plano gratuito. Testes em `supabase/tests/database/09_cadastro_anonimo.test.sql`.
