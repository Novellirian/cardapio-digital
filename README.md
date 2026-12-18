# Cardápio digital com pedidos na mesa

**Projeto demonstrativo**, em construção. O cliente lê o QR code da mesa, faz o pedido pelo celular e a equipe da loja acompanha tudo num painel. A loja usada na demonstração, a Brasa & Fumaça Burger, é fictícia.

Prints, link da demonstração e instruções completas entram aqui ao fim do desenvolvimento.

## Rodar localmente

Requisitos: Node 24 e Docker Desktop aberto.

```bash
npm install
npx supabase start          # banco local
cp .env.example .env.local  # preencha com os valores de `npx supabase status`
npm run dev                 # http://localhost:3000
```

Testes: `npm test` (aplicação) e `npx supabase test db` (banco).

## Fotos

As fotos da loja de exemplo são do [Unsplash](https://unsplash.com), usadas sob a [licença do Unsplash](https://unsplash.com/license), e ficam em `public/fotos/modelo/`. Identificadores das fotos originais: 1603064752734-4c48eff53d05, 1553979459-d2229ba7433b, 1607013251379-e6eecfffe234, 1572802419224-296b0aeee0d9, 1615297928064-24977384d0da, 1525059696034-4967a8e1dca2, 1630384060421-cb20d0e0649d, 1623238913973-21e45cced554, 1639024471283-03518883512d, 1581636625402-29b2a704ef13, 1600271886742-f049cd451bba, 1548839140-29a749e1cf4d, 1621263764928-df1444c5e859, 1624353365286-3f8d62daad51, 1579954115545-a95591f28bfc, 1617305855058-336d24456869 e 1551782450-a2132b4ba21d (capa). Cada uma abre em `https://images.unsplash.com/photo-<identificador>`.

## Documentação

- [Plano de desenvolvimento](docs/plano.md)
- [Regras de negócio](docs/regras-de-negocio.md)
- [Modelo de dados](docs/modelo-de-dados.md)
- [Decisões técnicas](docs/decisoes-tecnicas.md)
