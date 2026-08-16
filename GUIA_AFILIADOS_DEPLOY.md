# Guia de publicação — catálogo e afiliados

## Alterações incluídas

A home passa a carregar todas as categorias ativas e todos os produtos ativos, sem cortes fixos de três, oito ou apenas produtos destacados. Categorias novas aparecem automaticamente enquanto estiverem ativas, mesmo que `showOnHome` esteja desmarcado. Produtos recém-criados aparecem no catálogo principal assim que estiverem ativos.

O programa de afiliados agora normaliza códigos, aceita `ref`, `convite` e `affiliate` na URL, mantém a atribuição por 30 dias, oferece validação pública, permite digitar o código no checkout e grava a atribuição no pedido. A conclusão do pedido cria uma comissão idempotente de 10%; cancelamentos e reembolsos cancelam a comissão e revertem benefícios uma única vez. Saques passam a debitar saldo e criar solicitação na mesma transação.

O sistema de pontos usa a regra documentada de **1 ponto por cada 100 Kz do pedido concluído**, com **1 ponto equivalente a 100 Kz de desconto** no checkout. Pontos e saldo utilizados ficam registrados no pedido, e a quantidade de pontos atribuída pode ser revertida em cancelamento ou reembolso.

## Migração de banco

Execute `drizzle/0013_affiliate_checkout_integrity.sql` no mesmo banco definido por `DATABASE_URL`, antes de colocar o novo bundle em produção. O arquivo usa operações idempotentes, não contém `DROP`, `TRUNCATE` nem recriação de tabelas comerciais e imprime as colunas e índices encontrados no final.

Se a consulta final apontar pedidos duplicados em `affiliateCommissions`, o índice único por pedido será deliberadamente adiado para não interromper o deploy. Nesse caso, a duplicidade deve ser revisada manualmente antes de tentar criar o índice `affiliateCommissions_order_unique`.

## Ordem recomendada

| Etapa | Ação                                                           | Resultado esperado                                    |
| ----- | -------------------------------------------------------------- | ----------------------------------------------------- |
| 1     | Fazer backup conforme a política do ambiente                   | Dados comerciais preservados                          |
| 2     | Executar `drizzle/0013_affiliate_checkout_integrity.sql`       | Novos campos de pedido e índices disponíveis          |
| 3     | Publicar o commit na branch `meu-site-de-streaming`            | Novo bundle e backend ativos                          |
| 4     | Abrir a home sem cache                                         | Todas as categorias e produtos ativos aparecem        |
| 5     | Abrir um link `/?ref=CODIGO`                                   | Código normalizado e mantido para o checkout          |
| 6     | Testar checkout com o código preenchido e com digitação manual | Código validado e gravado no pedido                   |
| 7     | Concluir um pedido de teste administrativo                     | Uma comissão e uma venda atribuída aparecem no painel |
| 8     | Repetir a alteração de status                                  | Não há comissão nem pontos duplicados                 |
| 9     | Testar cancelamento/reembolso                                  | Comissão e benefícios são revertidos uma única vez    |
| 10    | Solicitar saque acima de 1.000 Kz                              | Saldo é reservado atomicamente e saque fica pendente  |

## Validação realizada no ambiente de desenvolvimento

`pnpm build` passou, `pnpm vitest run client/src/lib/affiliate.test.ts` passou com três testes e `git diff --check` não encontrou problemas. A rota local `affiliate.validateCode` respondeu corretamente sem sessão para um código inexistente. O banco local usado na pré-visualização não tinha catálogo carregado; por isso a contagem de produtos deve ser confirmada após a publicação no ambiente que contém os dados comerciais.
