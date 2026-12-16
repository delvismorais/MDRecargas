# Morásio Cloud Core — MD Recargas

## Situação atual e compatibilidade

A aplicação é Node.js/TypeScript com Express, tRPC, React/Vite e Drizzle ORM. O schema `drizzle/schema.ts` declara tabelas MySQL. A ligação ativa continua em `DATABASE_URL`; o histórico e as migrations existentes devem ser preservados. Não configure Supabase como banco principal até existir uma migração planeada, validada em cópia de teste e aprovada.

Uploads atuais passam por `server/storage.ts` para Cloudinary. O pacote AWS S3 está presente, mas R2 ainda não está ligado ao fluxo. O email usa a API HTTP do Resend; `RESEND_API_KEY` deve ser configurada no servidor. SMTP/Zoho existente permanece documentado para compatibilidade. SMS continua pelo serviço existente; não foi confirmado que a documentação pública de API encontrada corresponda à TelcoSMS Angola, e o suporte Flash não está validado.

## Configuração

Copie `.env.example` para `.env` local ou cadastre as variáveis no provedor de execução. Nunca versione `.env`. Valores vazios no exemplo representam credenciais que o operador deve fornecer. Não compartilhe `SUPABASE_SERVICE_ROLE_KEY`, credenciais R2, chaves de API, senha SMTP ou `APP_SECRET_KEY` com o frontend.

| Grupo | Uso atual | Estado |
|---|---|---|
| `APP_*` | `APP_SECRET_KEY` pode substituir `JWT_SECRET`; nome/ambiente centralizados | Parcial |
| `DATABASE_URL` / `SUPABASE_DB_URL` | MySQL/TiDB usa `DATABASE_URL` | Supabase não ativo |
| `CLOUDFLARE_R2_*` | Nenhum acesso ao R2 no runtime | Preparação documental |
| `RESEND_*` | Chave Resend e remetente configuráveis | API existente; domínio/chave externos necessários |
| `TELCOSMS_*` | Runtime existente mantém API legada e chave cadastrada | Endpoint e Flash precisam confirmação do fornecedor |
| `BACKUP_*` | Sem agendador/executor de backup implantado | Pendente |
| `HEALTH_CHECK_*` | Endpoint HTTP com teste MySQL | Implementado |

O código lê configurações centralizadas em `server/_core/env.ts`. As variáveis antigas continuam válidas para evitar quebra no deploy atual.

## Saúde e monitorização

`GET /api/health` (ou `HEALTH_CHECK_PATH`) responde com `200` quando a aplicação e a ligação MySQL respondem, e `503` quando a base está indisponível. A resposta não expõe host, credenciais, stack trace ou nomes internos. Configure `HEALTH_CHECK_ENABLED=false` para desativar o endpoint. Logs e alertas ainda dependem do provedor de hospedagem e de configuração externa.

## Backups e recuperação

Backups ainda não são executados por este repositório. Antes de ativar `BACKUP_ENABLED`, defina um processo externo que faça export consistente do MySQL/TiDB, envie cópia cifrada para armazenamento fora do provedor primário, verifique checksum/tamanho e aplique retenção somente após validar uma cópia recente. O R2 pode ser destino secundário quando credenciais e política de acesso estiverem configuradas.

Não há recuperação testada por este trabalho. Execute um restore em instância isolada e confirme tabelas, contagens e fluxos de leitura antes de declarar backups operacionais. Não execute migrations ou SQL manual em produção como parte da configuração inicial.

## Pendências externas

- Credenciais e projeto Supabase, caso exista decisão aprovada de migração futura.
- Conta R2, bucket, endpoint e política de acesso. Integração runtime ainda não habilitada.
- Chave Resend válida e domínio remetente verificado.
- Documentação técnica oficial da TelcoSMS que confirme endpoint, autenticação, formato de resposta e suporte Flash.
- Destino externo, agenda, retenção, monitor de falha e teste real de restauração para backups.
- Política operacional para CORS, rate limit, tamanhos/tipos de upload e alertas. Não foram ativadas configurações globais que poderiam bloquear clientes existentes.

## Relatório desta alteração

- **Já existia:** MySQL/TiDB com Drizzle, Cloudinary, Resend via HTTP e SMS pelo módulo TelcoSMS atual. Foram preservados schema, migrations, SQL, autenticação, pagamentos e assets do site.
- **Adaptado:** catálogo de variáveis do Cloud Core no `.env.example`, leitura central de `APP_SECRET_KEY`, configuração de remetente/reply-to do Resend e rota HTTP de saúde com verificação MySQL.
- **Criado:** este guia com estado real, migração segura, limites de backups e pendências.
- **Removido:** resultados internos `.manus/db/` e lockfile npm redundante. `pnpm-lock.yaml` foi mantido e usado na instalação. O histórico Git não foi reescrito.
- **Testes:** `pnpm test` passou com 25 testes; 10 foram ignorados. `pnpm build` passou. `git diff --check` passou.
- **Tipos:** `pnpm check` falhou com 355 erros em 64 arquivos do projeto. A saída não acusa erros em `server/_core/env.ts`, `server/_core/email.ts` ou `server/_core/index.ts`, que foram os arquivos TypeScript alterados.
- **Não testado:** conexão a banco real, uploads/downloads R2, email ou SMS real, backups e restauração. Não há credenciais externas neste ambiente.

## Pendências

- Credenciais e projeto Supabase, caso exista decisão aprovada de migração futura.
- Conta R2, bucket, endpoint e política de acesso. Integração runtime ainda não habilitada.
- Chave Resend válida e domínio remetente verificado.
- Documentação técnica oficial da TelcoSMS que confirme endpoint, autenticação, formato de resposta e suporte Flash.
- Destino externo, agenda, retenção, monitor de falha e teste real de restauração para backups.
- Política operacional para CORS, rate limit, tamanhos/tipos de upload e alertas. Não foram ativadas configurações globais que poderiam bloquear clientes existentes.

Nenhum email ou SMS real foi enviado. Nenhuma migration ou operação na base de dados foi executada.
