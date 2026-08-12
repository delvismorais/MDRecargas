# Guia de Atualização — Banco de Dados e Gemini no Render

## 1. Atualizar o banco de dados

Execute o arquivo **`SQL_ATUALIZACAO_DB_COMPROVATIVOS_FAVORITOS.sql`** no mesmo banco indicado pela variável `DATABASE_URL` do Render. O script é idempotente: pode ser executado mais de uma vez e não apaga produtos, pedidos, clientes ou outras tabelas existentes.

> Execute o SQL primeiro. Só depois valide upload de comprovativo, referência de pagamento e favoritos.

O script cria a tabela `productFavorites`, adiciona as colunas `paymentReference`, `proofFileName`, `proofMimeType` e `proofUploadedAt` à tabela `orders` e cria o índice único da referência de pagamento. Ao fim, ele exibe uma consulta de diagnóstico com as colunas e índices encontrados.

## 2. Configurar o Gemini no Render

No serviço web da MD Recargas, abra **Environment** e mantenha as variáveis abaixo. Após salvar qualquer alteração, faça um novo deploy/restart do serviço para o processo carregar os valores.

| Variável | Valor recomendado |
|---|---|
| `GEMINI_API_KEY` | Chave gerada no Google AI Studio, sem aspas nem espaços no início/fim. |
| `GEMINI_MODEL` | `gemini-2.5-flash` |

A aplicação usa Gemini para tornar a conversa natural e contextual, mas mantém fontes em tempo real no servidor para catálogo, preços, categorias, promoções, posts do blog, links e políticas. Assim, a IA não depende de informação antiga.

## 3. Consulta segura de pedidos pelo Assistente MD

Para proteger os clientes, o assistente só consulta o estado de um pedido quando o cliente informar **o número do pedido e o mesmo telefone usado na compra**. A resposta não entrega endereço, e-mail, comprovativo ou outros dados pessoais pelo chat.

## 4. Testes recomendados depois do deploy

1. Pergunte: `Quanto custa Free Fire?` e confirme que o assistente apresenta opções reais e links de produtos.
2. Pergunte: `Quais promoções estão ativas?` e confirme que cita banners/campanhas atuais.
3. Pergunte: `Mostre novidades do blog` e confirme que devolve artigos com links `/blog/post/...`.
4. Pergunte pelo estado de um pedido e confirme que ele solicita número + telefone antes de consultar.
5. Faça um pedido de teste e envie uma imagem/PDF de comprovativo para validar a mudança automática para **Pago** e a visualização no painel administrativo.
