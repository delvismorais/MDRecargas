# IA, e-mails de afiliados e recuperação de vendas

## Decisão sobre a IA

O plano gratuito do Claude é destinado ao uso no site e nas aplicações oficiais. A API oficial do Claude tem cobrança por tokens e créditos iniciais de teste, mas não é uma API gratuita permanente para produção [1]. Por isso, o código aceita Claude quando ele estiver disponível através de um endpoint OpenAI-compatible/Forge, mas a opção sem custo recorrente recomendada para este projeto é o OpenRouter com um modelo gratuito ou o Groq no plano gratuito.

O OpenRouter documenta variantes gratuitas com limite de 20 requisições por minuto e 50 requisições por dia para contas sem créditos comprados, ou 1.000 por dia para contas que atingiram o limiar de créditos documentado [2]. O Groq também oferece limites gratuitos por modelo, organização e janela de tempo, que devem ser consultados no painel da conta [3]. Esses limites podem mudar; o sistema mantém fallback factual determinístico para o catálogo quando o provedor estiver indisponível.

## Variáveis de ambiente

Configure estas variáveis somente no ambiente do servidor, nunca no frontend ou no GitHub:

| Variável | Uso |
|---|---|
| `LLM_PROVIDER=groq` | Usa o Groq como provedor principal e tenta Forge, OpenRouter e Gemini como fallback. |
| `GROQ_API_KEY` | Chave principal do Groq. |
| `GROQ_MODEL=openai/gpt-oss-20b` | Modelo principal do Groq; ajuste conforme os modelos liberados na conta. |
| `OPENROUTER_API_KEY` | Chave alternativa do OpenRouter. |
| `OPENROUTER_MODEL=openrouter/free` | Roteador gratuito do OpenRouter; pode ser substituído por um modelo `:free` disponível. |
| `BUILT_IN_FORGE_API_URL` e `BUILT_IN_FORGE_API_KEY` | Endpoint interno compatível; pode receber `LLM_MODEL=claude-haiku-4-5` se o endpoint disponibilizar Claude. |
| `LLM_MODEL` | Modelo usado pelo Forge. Para Claude, o helper usa `max_tokens` corretamente. |
| `GEMINI_API_KEY` | Fallback legado, opcional. |
| `AI_EMAILS_ENABLED=true` | Permite que a IA gere assunto, introdução, mensagem e texto do botão dos e-mails. |
| `EMAIL_RECOVERY_ENABLED=true` | Ativa a recuperação de pedidos pendentes. |
| `RECOVERY_CRON_SECRET` | Segredo aleatório, longo e privado usado pelo cron interno de recuperação. |
| `RESEND_API_KEY` | Envio de e-mail pelo Resend já existente. |
| `TELCOSMS_API_KEY` | Envio de SMS pelo TelcoSMS já existente. O envio depende de saldo. |

Quando `AI_EMAILS_ENABLED` estiver desligado ou nenhum provedor estiver configurado, o sistema usa os modelos fixos da MD Recargas. Os dados factuais, preços, comissões, links, estados e valores financeiros nunca são gerados pela IA.

## Notificações implementadas

Quando um pedido recebe um código de afiliado válido, o afiliado recebe um e-mail de venda atribuída. Quando o pedido passa para `completed`, o afiliado recebe um segundo e-mail de venda concluída e um SMS curto. A tabela `affiliateNotificationEvents` registra cada combinação de pedido, evento e canal com uma chave única para impedir duplicidades.

Os modelos iniciais incluem venda atribuída, venda concluída, boas-vindas ao afiliado e recuperação de venda. A equipa pode alterá-los no painel administrativo em **Gerador de Emails → Modelos e recuperação**. Placeholders disponíveis: `{{nome}}`, `{{pedido}}`, `{{valor}}`, `{{comissao}}`, `{{codigo}}` e `{{produto}}`.

## Recuperação automática

A recuperação seleciona pedidos `pending` com mais de duas horas e endereço de e-mail, sem alterar o pedido. Cada pedido recebe no máximo uma mensagem por dia. O endpoint protegido é:

```bash
curl -X POST "https://recargas.morasio.online/api/internal/recovery/run" \\
  -H "x-recovery-secret: $RECOVERY_CRON_SECRET"
```

No ambiente do servidor, configure `RECOVERY_CRON_SECRET` com um valor aleatório. Gere-o com `openssl rand -hex 32` e copie o resultado para a variável; não coloque o valor no GitHub, no frontend ou no SQL. Depois, configure um Cron Job para executar esse comando a cada seis horas, usando a URL pública do site e a mesma variável `RECOVERY_CRON_SECRET`. Também é possível executar manualmente no painel administrativo. Se a tabela de eventos ainda não tiver sido criada, o sistema não bloqueia a venda, mas a idempotência só fica totalmente ativa depois da migração SQL.

## Migração SQL

Execute `SQL_NOTIFICACOES_AFILIADOS_EMAILS_RECUPERACAO_IDEMPOTENTE.sql` no banco de produção antes do deploy. O arquivo usa apenas `CREATE TABLE IF NOT EXISTS` e `INSERT IGNORE`; não contém `DROP`, `DELETE`, `TRUNCATE` ou `ALTER` em tabelas existentes.

## Referências

[1]: https://platform.claude.com/docs/en/about-claude/pricing "Anthropic — Claude API Pricing"
[2]: https://openrouter.ai/docs/api_reference/limits "OpenRouter — Limits"
[3]: https://console.groq.com/docs/rate-limits "Groq — Rate Limits"
