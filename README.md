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

## Documentação

- [Plano de desenvolvimento](docs/plano.md)
- [Regras de negócio](docs/regras-de-negocio.md)
- [Modelo de dados](docs/modelo-de-dados.md)
- [Decisões técnicas](docs/decisoes-tecnicas.md)
