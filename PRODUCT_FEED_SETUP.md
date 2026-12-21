# MD Recargas — ChatGPT Product Feed

## Endpoints

- Área privada de gestão: `/admin/product-feed`
- Hosted URL público: `/feeds/chatgpt-products.jsonl.gz`
- Formato: JSONL comprimido com Gzip, codificado em UTF-8.

A página de gestão exige credenciais próprias. O Hosted URL é público intencionalmente, porque o portal de comerciantes precisa de descarregar o catálogo sem receber a senha da área privada. Apenas produtos activos são publicados.

O feed é gerado directamente a partir da base de dados em cada pedido. Não é necessário exportar ou carregar manualmente um ficheiro depois de alterar o catálogo.

## Variáveis privadas no Render

Adicionar ao serviço Web da MD Recargas, em **Environment**:

| Variável | Valor |
| --- | --- |
| `PUBLIC_SITE_URL` | `https://recargas.morasio.online` |
| `PRODUCT_FEED_USERNAME` | Nome de utilizador escolhido para o gestor |
| `PRODUCT_FEED_PASSWORD` | Senha privada escolhida para o gestor |
| `PRODUCT_FEED_SESSION_SECRET` | Segredo aleatório com pelo menos 32 caracteres |

Não colocar a senha nem o segredo em ficheiros versionados, no frontend ou em mensagens de commit.

Para gerar um segredo aleatório no PowerShell:

```powershell
[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
```

Guardar o resultado em `PRODUCT_FEED_SESSION_SECRET`. Depois de gravar as variáveis, fazer o redeploy do serviço.

## Utilização

1. Abrir `https://recargas.morasio.online/admin/product-feed`.
2. Iniciar sessão com as credenciais configuradas no Render.
3. Clicar em **Validar feed agora** e corrigir qualquer erro indicado.
4. Copiar o URL de Hosted URL apresentado no painel.
5. No portal de comerciantes, escolher a entrega por Hosted URL e colar o endereço HTTPS.

A senha da área privada nunca é usada para descarregar o feed. O endpoint público contém apenas campos do catálogo destinados a descoberta de produtos, nunca dados pessoais, encomendas ou informações de pagamento.

## Segurança e comportamento

- Cookie de sessão HTTP-only, SameSite Strict e Secure em produção.
- Sessão com validade de oito horas.
- Limite de cinco tentativas de login por IP em cada janela de 15 minutos.
- O feed público devolve Gzip e um ETag para permitir validação em cache.
- Se existirem produtos activos com campos obrigatórios inválidos, o endpoint não publica um feed parcial: devolve erro e a área privada apresenta os problemas encontrados.


## Estado do mercado Angola

O feed está configurado com `target_countries: ["AO"]`, `store_country: "AO"` e preços em `AOA`, para não falsear o mercado real da loja.

A documentação estável actual do formato partilhado da OpenAI indica que os mercados comuns são `US`, `CA` e `MX`, e que o upload padrão usa `US` independentemente dos valores de geo tagging. Mercados e moedas adicionais só devem ser usados depois de confirmação da OpenAI para a conta/feed. Por isso, a página de gestão apresenta este aviso e não declara o feed pronto para o mercado padrão enquanto Angola não estiver confirmada.

Não alteres os valores para `US`/`USD` só para ultrapassar a validação: isso pode publicar no mercado errado e mostrar preços que não correspondem ao preço cobrado pela MD Recargas.

## Catálogo parcial

Se alguns produtos tiverem campos inválidos, o feed passa a incluir apenas os registos válidos e a página privada lista os produtos excluídos. Assim, um único produto sem imagem ou preço válido não bloqueia os restantes. Se nenhum registo for válido, o endpoint devolve indisponibilidade até os dados serem corrigidos.


Depois de a OpenAI confirmar por escrito que o feed da tua conta aceita Angola e AOA, podes adicionar `PRODUCT_FEED_MARKET_CONFIRMED=true` nas variáveis do Render. Não actives esta variável apenas para esconder o aviso; exige confirmação do suporte ou da equipa comercial da OpenAI. Sem confirmação, a página mantém o aviso de mercado.
