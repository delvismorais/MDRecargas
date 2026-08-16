# Auditoria inicial — catálogos e afiliados

Data da auditoria: 16 de agosto de 2026.

## Produção observada

- URL: https://recargas.morasio.shop/
- A rota `/produtos` informa **25 produtos encontrados** e renderiza o catálogo completo, portanto a limitação principal não está na página pública de todos os produtos.
- A home consulta produtos em destaque e, no código atual, usa `sortedProducts.slice(0, 3)` para a faixa de campanhas, `sortedProducts.slice(0, 8)` para a grade editorial e `categories?.slice(0, 3)` para as categorias exibidas.
- A rota `/afiliados` redireciona para `/login` quando não há sessão, indicando que o painel existe, mas não foi possível validar dados autenticados durante a auditoria.

## Causas prováveis confirmadas no código

1. `client/src/pages/Home.tsx` limita explicitamente as categorias a três (`categories?.slice(0, 3)`).
2. A mesma home limita produtos de campanha a três e a grade editorial a oito.
3. `server/routers.ts` em `categories.list` remove categorias com `showOnHome = 0`; isso impede que a home seja um catálogo integral de categorias ativas, mesmo que a categoria exista.
4. `client/src/main.tsx` grava qualquer parâmetro `?ref=` diretamente em `localStorage` como `affiliate_code`, sem normalização, validação, expiração ou rota de convite dedicada.
5. `client/src/pages/Checkout.tsx` lê `affiliate_code` e envia `affiliateCode`, mas não oferece campo visual para introduzir o código no checkout.
6. `server/routers.ts` aceita `affiliateCode` em `orders.createBatch`, porém o objeto persistido em `createOrder` não inclui esse campo; a atribuição é perdida na criação.
7. A comissão só é criada no fluxo administrativo de mudança de status, quando o pedido já aparece com `order.affiliateCode`; como a criação atual não grava o código, nenhuma atribuição funciona de forma confiável.
8. A comissão é calculada como 10% do total do pedido e o saque debita saldo antes da aprovação, o que precisa ser tornado idempotente e transacional para impedir duplicidades e inconsistências.
9. O schema já contém `users.points`, `users.affiliateCode`, `users.affiliateBalance`, `orders.affiliateCode`, `affiliateCommissions` e `affiliateWithdrawals`, mas não existe uma rota pública de validação/aplicação de código de convite.
10. O checkout já possui estado para pontos e saldo afiliado, porém não renderiza controles nem o resumo desses descontos.

## Estado de validação local

- `pnpm build`: passou no baseline.
- `pnpm check`: falha no baseline com erros de tipos do cliente relacionados à inferência do router tRPC e páginas administrativas; esses erros já existiam antes das mudanças e devem ser reavaliados após a implementação.

## Regra de preservação

Não executar migração destrutiva nem recriar tabelas comerciais. Novas colunas/tabelas, se necessárias, devem ser idempotentes, versionadas e acompanhadas de SQL seguro para aplicação manual; não aplicar alterações diretamente ao banco de produção sem confirmação explícita.

## Pré-visualização local

- O bundle de produção iniciou em `http://localhost:3000/` e carregou sem erro de renderização.
- A home local exibiu a estrutura corrigida, mas retornou zero produtos porque o ambiente local não tinha dados comerciais disponíveis; a rota `/produtos` mostrou `0 produtos encontrados`.
- Isso não contradiz a produção, que retornou 25 produtos antes das alterações. O build e o teste unitário do rastreamento passaram; a validação final de quantidade de produtos depende de um banco com dados carregados ou da publicação manual no ambiente de produção.

## Validação do link de convite

Na pré-visualização local, a abertura de `/?ref=mdteste123` persistiu `MDTESTE123` em `localStorage` com prazo de expiração, confirmando a captura e a normalização do código no cliente. A validação contra o banco continua sendo feita no novo endpoint público e no servidor durante a criação do pedido.
