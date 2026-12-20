# Regras de negócio

Fonte da verdade do comportamento do sistema. Cada regra tem um código (ex.: `PED-03`) para ser citado em testes, commits e conversas. Ao mudar uma regra, mude aqui no mesmo commit.

**Contexto:** cardápio digital de **uma loja** (a hamburgueria), usado **dentro dela**. O cliente lê o QR code da mesa e pede pelo celular; a equipe atende pelo painel. Não há entrega, retirada nem pagamento pelo sistema.

## Glossário

- **Loja**: o estabelecimento. Numa instalação real existe uma só. Na demonstração existem a loja modelo e as lojas de teste dos visitantes.
- **Mesa**: lugar onde o cliente está. Cada mesa tem um QR code próprio.
- **Conta da mesa**: agrupa os pedidos de uma mesa, do primeiro pedido até a equipe fechar a conta. No banco: `comandas`.
- **Pedido**: um envio do carrinho. Uma conta pode ter vários pedidos.
- **Item**: um produto dentro do pedido, com quantidade, opções escolhidas e observação.
- **Grupo de adicionais**: conjunto de opções com mínimo e máximo de escolhas (ex.: "Ponto da carne").
- **Opção**: uma escolha dentro de um grupo (ex.: "Ao ponto", "Bacon extra"), com preço que pode ser zero.
- **Chamado**: aviso da mesa para a equipe: "Chamar garçom" ou "Pedir a conta".
- **Equipe**: quem usa o painel com login.
- **Loja modelo**: a hamburgueria de exemplo da demonstração. Só a plataforma edita.
- **Loja de teste**: cópia da loja modelo criada para um visitante da demonstração. Expira em 24 horas.

## Perfis

| Perfil | Pode | Não pode |
|---|---|---|
| Cliente na mesa (sem cadastro) | Ver o cardápio; pedir para a mesa do QR; ver os pedidos e o total da conta aberta da mesa; cancelar o próprio pedido enquanto estiver "Recebido"; chamar o garçom; pedir a conta | Ver outra mesa ou contas já fechadas; mudar status; cancelar pedido de outra pessoa |
| Visitante sem QR de mesa | Ver o cardápio, só para consulta | Pedir, chamar a equipe |
| Equipe (dono, com login) | Tudo da própria loja: pedidos, chamados, mesas, contas, cardápio e configurações | Ver ou alterar dados de outra loja |
| Visitante da demonstração | O mesmo que a equipe, dentro da própria loja de teste | Editar a loja modelo ou a loja de teste de outra pessoa |
| Plataforma (desenvolvedor) | Criar a loja e as contas de acesso; editar a loja modelo | — |

Na v1 existe só o papel "dono". Papéis de garçom e cozinha ficam para depois (o banco já guarda o papel).

## Cardápio

- **CARD-01** O cardápio mostra o nome e a descrição da loja e se ela está aberta; se estiver fechada, quando abre (`HOR-04`).
- **CARD-02** As categorias aparecem na ordem definida pela equipe. Categoria oculta não aparece, nem categoria sem nenhum produto visível.
- **CARD-03** Produto tem nome, descrição (opcional), preço maior que zero, foto (opcional) e categoria. Sem foto, o layout continua alinhado, sem imagem quebrada.
- **CARD-04** Produto oculto não aparece. Produto esgotado aparece com o selo "Esgotado" e não pode ser adicionado.
- **CARD-05** Um produto pode ter grupos de adicionais, numa ordem definida. O mesmo grupo pode ser usado em vários produtos (ex.: "Molhos extras" em todos os hambúrgueres).
- **CARD-06** Cada grupo tem mínimo e máximo de escolhas, com 0 ≤ mínimo ≤ máximo e máximo ≥ 1:
  - mínimo ≥ 1: grupo obrigatório (selo "Obrigatório");
  - máximo = 1: escolha única;
  - máximo > 1: várias escolhas ("Escolha até 3").
- **CARD-07** Opção esgotada aparece desabilitada, com o selo "Esgotado".
- **CARD-08** Se um grupo obrigatório não tiver opções disponíveis suficientes para atingir o mínimo, o produto aparece como esgotado.
- **CARD-09** Tamanhos são um grupo obrigatório de escolha única (ex.: "Tamanho da batata": Média +R$ 0,00, Grande +R$ 6,00).
- **CARD-10** Há duas formas de abrir o cardápio:
  - pelo QR code da mesa: o cliente pode pedir;
  - pelo link geral, sem mesa: só consulta, com o aviso "Para pedir, leia o QR code da sua mesa".

## Mesas e QR codes

- **MESA-01** Cada mesa tem um nome único na loja (ex.: "Mesa 5") e um código aleatório, difícil de adivinhar, que vai no link do QR code. O número da mesa nunca vai no link.
- **MESA-02** A equipe pode criar, renomear, ordenar, desativar e reativar mesas, e imprimir uma folha com os QR codes.
- **MESA-03** "Gerar novo QR code" troca o código da mesa e o QR antigo para de funcionar na hora. Serve para quando um QR vaza (foto, trote).
- **MESA-04** QR de mesa desativada ou código antigo mostra "Este QR code não está mais ativo. Peça ajuda à equipe." e não abre o cardápio de pedido.
- **MESA-05** Mesa com conta aberta não pode ser desativada nem excluída: primeiro se fecha a conta. Mesa com histórico de contas não é excluída, só desativada.

## Horário de funcionamento

- **HOR-01** O horário é definido por dia da semana, com um ou mais intervalos por dia (ex.: 11h–15h e 18h–23h30). Intervalos do mesmo dia não podem se sobrepor.
- **HOR-02** Um intervalo pode passar da meia-noite (ex.: 18h–2h) e pertence ao dia em que começa. "Dia inteiro" é 0h–24h.
- **HOR-03** Os horários seguem o fuso da loja (padrão: America/Sao_Paulo).
- **HOR-04** Com a loja fechada, o cardápio continua visível, mas adicionar e enviar ficam bloqueados, com a próxima abertura: "Abre hoje às 18h", "Abre amanhã às 11h" ou "Abre sexta às 18h". Sem nenhum horário cadastrado: "Fechado no momento".
- **HOR-05** "Pausar pedidos" no painel bloqueia novos pedidos mesmo dentro do horário. O cliente vê: "A cozinha não está recebendo pedidos agora. Se precisar, chame o garçom."
- **HOR-06** Vale o horário do momento em que o pedido chega ao servidor, não o relógio do celular.
- **HOR-07** Chamar o garçom e pedir a conta funcionam a qualquer hora, mesmo com a loja fechada ou pausada: o cliente pode ainda estar na mesa.
- **HOR-08** As lojas da demonstração (modelo e de teste) vêm com horário de dia inteiro, todos os dias, e o cardápio mostra "Horário de demonstração: aberto 24 horas". Na loja de teste, o visitante pode mudar o horário para ver a loja fechada.

## Carrinho

- **CARR-01** O carrinho fica guardado no próprio celular, sem cadastro. Há um carrinho por mesa (por QR code), porque o pedido vai para a mesa em que o cliente está.
- **CARR-02** O carrinho é descartado 12 horas depois da última alteração e esvaziado depois de um envio bem-sucedido.
- **CARR-03** Cada linha do carrinho é produto + opções escolhidas + observação + quantidade. A mesma combinação soma a quantidade; qualquer diferença vira outra linha.
- **CARR-04** Quantidade de 1 a 20 por linha, no máximo 30 linhas. Observação do item: até 140 caracteres.
- **CARR-05** Preço da linha = (preço do produto + soma das opções) × quantidade. O total é a soma das linhas. Não há taxa de serviço na v1.
- **CARR-06** Ao montar um item, grupo obrigatório não preenchido bloqueia o botão, explica o que falta e leva o foco até o grupo. Ao atingir o máximo de um grupo, as outras opções ficam desabilitadas com o aviso "Máximo de N escolhas".
- **CARR-07** O botão de adicionar mostra o valor final da linha (ex.: "Adicionar · R$ 42,90").
- **CARR-08** Os valores do carrinho são uma prévia. Vale o valor calculado pelo servidor no envio (`PED-05`).

## Pedido

- **PED-01** Só dá para enviar pedido pela página aberta com o QR code de uma mesa ativa.
- **PED-02** O pedido leva os itens do carrinho, o nome do cliente (opcional, até 30 caracteres, "para o garçom chamar") e uma observação geral (opcional, até 280 caracteres). Não se pede telefone, endereço nem documento.
- **PED-03** O envio é recusado, com mensagem clara e o carrinho preservado, quando:
  - a loja está fechada ou pausada (`HOR-04`, `HOR-05`);
  - a mesa foi desativada ou o código mudou (`MESA-04`);
  - algum produto ou opção ficou oculto ou esgotado: a mensagem lista quais, e o carrinho marca essas linhas para remover;
  - as escolhas não respeitam o mínimo e o máximo dos grupos, ou uma opção não pertence ao produto;
  - o carrinho está vazio ou passa dos limites de `CARR-04`;
  - o preço de algo mudou: a mensagem mostra os valores novos e o cliente confirma de novo.
- **PED-04** O servidor confere todas as condições de `PED-03` no momento do envio, numa única operação: ou o pedido entra inteiro, ou não entra.
- **PED-05** O servidor recalcula todos os valores com os preços atuais. O total enviado pelo celular serve só para detectar mudança de preço.
- **PED-06** O pedido guarda uma cópia do nome e do preço de cada produto e opção. Mudar ou excluir algo do cardápio não altera pedidos já feitos.
- **PED-07** Cada envio tem uma chave única gerada no celular. Toque duplo ou reenvio por falha de rede com a mesma chave devolve o pedido já criado, em vez de criar outro.
- **PED-08** O pedido entra na conta aberta da mesa; se não houver, o pedido abre uma (`CONTA-01`).
- **PED-09** Cada loja tem numeração própria e sequencial de pedidos, exibida com quatro dígitos (#0042).
- **PED-10** Depois do envio, o cliente vai para a página "Pedidos da mesa", e o celular guarda um código secreto do pedido, usado para cancelar (`STAT-05`).
- **PED-11** Cada loja da demonstração aceita no máximo 300 pedidos por dia. Acima disso: "A demonstração atingiu o limite de pedidos de hoje."

## Status do pedido

- **STAT-01** Status e transições permitidas:

  | De | Para | Quem |
  |---|---|---|
  | Recebido | Em preparo | Equipe |
  | Recebido | Cancelado | Equipe (com motivo) ou o cliente que fez o pedido |
  | Em preparo | Pronto | Equipe |
  | Em preparo | Cancelado | Equipe (com motivo) |
  | Pronto | Entregue | Equipe |
  | Pronto | Cancelado | Equipe (com motivo) |

  "Entregue" e "Cancelado" são finais. Não existe voltar status nem pular etapa.
- **STAT-02** O banco valida toda transição. Se o status mudou desde que a tela carregou (outra aba, outro aparelho, o cliente cancelou), a ação é recusada com "Este pedido já foi atualizado" e a tela recarrega o pedido.
- **STAT-03** "Recebido → Em preparo" é a confirmação da equipe. É nesse momento que ela confere se a mesa está mesmo ocupada (proteção contra trote; ver também `MESA-03`).
- **STAT-04** Cancelamento pela equipe exige motivo: "Item acabou", "Pedido repetido", "Pedido por engano ou mesa vazia", "Cliente desistiu" ou "Outro" (com texto obrigatório, até 140 caracteres). O cliente vê o motivo.
- **STAT-05** O cliente só cancela o próprio pedido (o código fica no celular que enviou) e só enquanto ele estiver "Recebido". Se a equipe aceitar no mesmo instante, vale quem chegou primeiro, e o cliente vê "Não foi possível cancelar: a cozinha já começou a preparar."
- **STAT-06** Toda mudança de status fica registrada com data, hora e autor (cliente, equipe ou sistema), formando a linha do tempo do pedido.
- **STAT-07** Textos mostrados ao cliente:

  | Status | Texto |
  |---|---|
  | Recebido | "Enviado. Aguardando a cozinha confirmar" |
  | Em preparo | "Em preparo" |
  | Pronto | "Pronto! Já vai para a sua mesa" |
  | Entregue | "Entregue" |
  | Cancelado | "Cancelado", com o motivo; se foi o cliente: "Cancelado por quem fez o pedido" |

- **STAT-08** No painel, pedido "Recebido" há mais de 5 minutos fica destacado.

## Conta da mesa

- **CONTA-01** Cada mesa tem no máximo uma conta aberta. A conta abre com o primeiro pedido.
- **CONTA-02** Total da conta = soma dos pedidos da conta que não foram cancelados.
- **CONTA-03** A página "Pedidos da mesa" mostra todos os pedidos da conta aberta (de qualquer pessoa da mesa), com status, itens, nome (se informado) e o total. Ela se atualiza sozinha a cada 10 segundos e ao voltar para a página.
- **CONTA-04** Pedidos de contas fechadas não aparecem na página da mesa.
- **CONTA-05** Só a equipe fecha a conta. Não dá para fechar enquanto houver pedido "Recebido", "Em preparo" ou "Pronto"; o painel mostra quais pedidos impedem o fechamento.
- **CONTA-06** Ao fechar a conta, os chamados abertos da mesa são encerrados. Quem estiver com a página aberta vê "Conta fechada. Obrigado pela visita!". O próximo pedido na mesa abre uma conta nova.
- **CONTA-07** Pedido enviado no mesmo instante do fechamento entra numa conta nova, e a mesa volta a aparecer como ocupada.
- **CONTA-08** No painel, conta aberta há mais de 3 horas fica destacada (o cliente pode ter ido embora sem fechar).

## Chamados

- **CHAM-01** Há dois tipos: "Chamar garçom" e "Pedir a conta".
- **CHAM-02** Ao pedir a conta, o cliente escolhe como vai pagar, entre as formas aceitas pela loja (`PAG-02`). No dinheiro, pode informar "troco para quanto" (opcional, maior que o total da conta). Assim a equipe já vem com a maquininha, o QR do Pix ou o troco.
- **CHAM-03** "Pedir a conta" exige conta aberta. "Chamar garçom" funciona sempre que a mesa estiver ativa.
- **CHAM-04** Cada mesa tem no máximo um chamado aberto de cada tipo. Apertar de novo não cria outro: o botão mostra, por exemplo, "Garçom chamado há 2 min".
- **CHAM-05** A equipe marca o chamado como atendido. Pedir a conta não impede novos pedidos.

## Pagamento

- **PAG-01** O sistema não cobra nada. O pagamento acontece com a equipe, fora do sistema, depois de "Pedir a conta".
- **PAG-02** A loja escolhe quais formas aceita (cartão, Pix, dinheiro; pelo menos uma). Só essas aparecem para o cliente.

## Painel da loja

- **PAIN-01** Acesso por e-mail e senha. As contas são criadas pela plataforma. Na v1 não há autocadastro nem recuperação de senha por e-mail: o banco recusa qualquer cadastro pelo site que não seja o login anônimo da demonstração.
- **PAIN-02** Pedidos e chamados novos chegam em tempo real, com aviso sonoro e anúncio para leitor de tela. Como o navegador bloqueia som até a pessoa interagir, o painel mostra o botão "Ativar som de novos pedidos".
- **PAIN-03** Se a conexão cair, o painel avisa "Sem conexão. Tentando reconectar…" e, ao voltar, recarrega tudo para não perder nada.
- **PAIN-04** Quadro de pedidos com as colunas Recebidos, Em preparo e Prontos (no celular, em abas). Cada cartão mostra número, mesa, nome, tempo desde o envio e itens.
- **PAIN-05** A tela "Mesas" mostra cada mesa como livre, ocupada, chamou o garçom ou pediu a conta, com o total da conta e o botão de fechar.
- **PAIN-06** O pedido pode ser impresso em formato de impressora de cupom (80 mm) ou em folha comum.
- **PAIN-07** Histórico de pedidos e de contas fechadas, com filtro por data e status.
- **PAIN-08** Mudanças no cardápio aparecem para o cliente na hora e não alteram pedidos já feitos (`PED-06`).
- **PAIN-09** Categorias, produtos e opções são ordenados com botões "Subir" e "Descer", que funcionam no teclado, e não com arrastar.
- **PAIN-10** Exclusões pedem confirmação. Categoria com produtos não pode ser excluída: antes é preciso mover ou excluir os produtos. Grupo em uso pode ser excluído e sai de todos os produtos, com aviso de quantos.
- **PAIN-11** Foto de produto: JPG, PNG ou WebP. Antes de enviar, o navegador reduz a foto para no máximo 1200 px no lado maior e converte para WebP; depois de reduzida, ela pode ter até 2 MB.
- **PAIN-12** Configurações da v1: nome e descrição da loja, horários, formas de pagamento aceitas e pausar pedidos.

## Demonstração

- **DEMO-01** A página inicial apresenta o projeto em linguagem simples, com dois caminhos: "Abrir o cardápio como cliente" (mesa de demonstração da loja modelo) e "Testar o painel da loja".
- **DEMO-02** Todas as telas mostram o selo "Projeto demonstrativo". O campo de nome do pedido avisa: "Projeto demonstrativo: não use dados reais".
- **DEMO-03** "Testar o painel" cria, sem cadastro, uma loja de teste só do visitante: cópia da loja modelo com cardápio, adicionais, horários, fotos, 6 mesas e pedidos de exemplo. O visitante tem todos os poderes da equipe nessa loja.
- **DEMO-04** Cada navegador tem uma loja de teste por vez. Voltar no mesmo navegador dentro de 24 horas abre a mesma loja.
- **DEMO-05** A loja de teste expira 24 horas depois de criada. Depois disso aparece "Esta loja de teste expirou." com o botão "Criar outra".
- **DEMO-06** Os pedidos de exemplo são 4 pedidos claramente fictícios (clientes "Exemplo 1", "Exemplo 2"…), em status diferentes e em 2 mesas, mais um chamado de garçom aberto, para o painel não abrir vazio.
- **DEMO-07** O painel da loja de teste começa com um guia: "Leia o QR code da Mesa 1 com o celular, faça um pedido e veja ele chegar aqui."
- **DEMO-08** Ninguém atende os pedidos feitos na loja modelo. A página da mesa avisa: "Este é um cardápio de demonstração: ninguém vai preparar este pedido. Quer ver como a loja recebe? Teste o painel."
- **DEMO-09** Uma limpeza automática roda uma vez por dia: apaga as lojas de teste vencidas (com fotos e acesso), os visitantes que entraram há mais de 24 horas sem criar loja e, na loja modelo, pedidos, contas e chamados com mais de 24 horas.
- **DEMO-10** No máximo 200 lojas de teste ativas ao mesmo tempo. Acima disso: "A demonstração está cheia agora. Tente de novo mais tarde." O limite de pedidos está em `PED-11`.
- **DEMO-11** As páginas das lojas de teste não aparecem em buscadores.
- **DEMO-12** Numa instalação real (sem modo demonstração) não existem lojas de teste nem página de apresentação, e a página inicial leva ao cardápio.

## Casos-limite (índice)

| Situação | O que acontece | Regra |
|---|---|---|
| A loja fecha ou pausa enquanto o cliente monta o carrinho | Envio recusado; o carrinho fica guardado | `PED-03`, `HOR-06` |
| Produto ou opção esgota depois de ir para o carrinho | Envio recusado listando os itens; as linhas ficam marcadas | `PED-03` |
| Preço muda depois de ir para o carrinho | Envio recusado mostrando os valores novos | `PED-03`, `PED-05` |
| Grupo obrigatório com todas as opções esgotadas | Produto aparece como esgotado | `CARD-08` |
| Toque duplo ou rede instável no envio | Um pedido só | `PED-07` |
| Cliente cancela no mesmo instante em que a equipe aceita | Vale quem chegou primeiro | `STAT-05` |
| Duas abas mudam o mesmo pedido | A segunda é recusada e recarrega | `STAT-02` |
| Produto excluído com pedidos antigos | Os pedidos mantêm nome e preço copiados | `PED-06` |
| QR fotografado usado fora da loja | A equipe não confirma; pode gerar novo QR | `STAT-03`, `MESA-03` |
| QR antigo ou mesa desativada | Mensagem para pedir ajuda à equipe | `MESA-04` |
| Fechar a conta com pedido em andamento | Bloqueado, mostrando quais pedidos impedem | `CONTA-05` |
| Pedido enviado durante o fechamento da conta | Abre uma conta nova | `CONTA-07` |
| Cliente vai embora sem fechar a conta | Conta destacada no painel após 3 horas | `CONTA-08` |
| Cliente aperta "Chamar garçom" várias vezes | Um chamado só, com o tempo desde a chamada | `CHAM-04` |
| Navegador bloqueia o som do painel | Botão "Ativar som de novos pedidos" | `PAIN-02` |
| Internet do painel cai | Aviso e recarga ao reconectar | `PAIN-03` |
| Loja de teste vencida | Mensagem e botão para criar outra | `DEMO-05` |
| Demonstração cheia | Mensagem para tentar mais tarde | `DEMO-10` |
