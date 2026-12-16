# Morásio Cloud Core — MD Recargas

Atualizado em 16 de dezembro de 2026. Este guia registra o estado verificado no código e nas contas conectadas, além das ações seguras já executadas.

## Compatibilidade da arquitetura

O projeto é Node.js/TypeScript com Express, tRPC, React/Vite e Drizzle ORM. `drizzle/schema.ts`, `server/db.ts` e as migrations usam MySQL/TiDB. O banco continua ligado por `DATABASE_URL`; nenhuma migration ou consulta destrutiva foi executada.

O único projeto Supabase visível na conta conectada chama-se `gameao-production`. Ele usa PostgreSQL e não foi associado ao MD Recargas. O schema atual não pode ser apontado para PostgreSQL sem adaptação e plano de migração testado. Nenhum dado ou configuração Supabase foi alterado.

Uploads existentes continuam no Cloudinary. O pacote S3 no projeto, por si só, não habilita o R2. A conta Cloudflare conectada lista os buckets `gameao` e `gameao-media`, mas não há bucket identificado como MD Recargas nem acesso à zona DNS `morasio.shop`. Não foram criados buckets, tokens, políticas ou registros DNS.

## Estado por serviço

| Área | Estado verificado | Ação segura ou bloqueio |
|---|---|---|
| Supabase | Só há o projeto `gameao-production`, PostgreSQL 17; o app é MySQL/TiDB. | Não associar nem migrar sem confirmação de alvo e plano de migração. |
| Cloudflare R2 | Buckets existentes são `gameao` e `gameao-media`; não há zona `morasio.shop` na conta conectada nem credenciais R2 disponíveis. | Não reutilizar recursos de outro produto. É necessária a conta/zone certa, um bucket aprovado e credenciais configuradas no provedor de execução. |
| Resend | `morasio.shop` mantém envio ativo. DKIM e SPF de envio estão verificados. | Recebimento e tracking foram desativados no Resend por não serem necessários ao fluxo de envio atual. O estado ainda é `partially_verified`: o CNAME de tracking `recargas` aparece pendente. Nenhum DNS foi alterado porque `recargas.morasio.shop` é o host do site e a zona não está na conta Cloudflare conectada. |
| Chave Resend | O nome `RESEND_API_KEY` consta na lista de variáveis de um serviço Render, mas os valores não são visíveis. | O serviço Render encontrado aponta para outro repositório (`delvis1205/morasiorja`), não para `delvismorais/MDRecargas`; não é seguro afirmar que essa chave esteja no deploy deste código nem que seja válida. Nenhum email real foi enviado. |
| TelcoSMS | A documentação pública consultada não confirma endpoint, autenticação, resposta ou suporte Flash. O site oficial é [telcosms.co.ao](https://telcosms.co.ao/). | Não enviar SMS nem alterar o endpoint atual até o fornecedor fornecer documentação técnica aplicável à conta. |
| Backups | Não há processo de exportação, destino externo, agendamento nem restore de teste neste repositório. O provedor/versão reais do banco de produção não foram confirmados. | Não agendar nem declarar backup válido sem acesso ao alvo correto, destino privado, credenciais, retenção e ambiente isolado de restauração. |
| Segurança | O parser Express aceita 50 MB. O fluxo de comprovativo ativo limitava o arquivo a 5 MB, mas não conferia a assinatura do conteúdo. | O fluxo de comprovativo agora valida base64, limite e assinatura JPEG/PNG/WEBP/PDF. A rota genérica não usada no cliente foi restringida a administradores. Uploads administrativos de produto e o limite global do parser permanecem inalterados. |

A configuração Resend foi ajustada de forma reversível: `sending=enabled`, `receiving=disabled`, `clickTracking=false` e `openTracking=false`. O registro de tracking `recargas` continua pendente no Resend, mas não foi criado nem sobrescrito no DNS. O recebimento de email da aplicação permanece fora do Resend; não se alterou a configuração MX do domínio.

## Configuração do projeto

Copie `.env.example` para `.env` local ou configure valores no provedor que realmente executa este repositório. Não versione `.env`. Valores vazios representam credenciais que o operador precisa fornecer. Nunca exponha `SUPABASE_SERVICE_ROLE_KEY`, credenciais R2, chaves API ou `APP_SECRET_KEY` no frontend ou em logs.

| Grupo | Uso atual | Estado |
|---|---|---|
| `APP_*` | `APP_SECRET_KEY` pode substituir `JWT_SECRET`; nome e ambiente são centralizados. | Parcial. |
| `DATABASE_URL` / `SUPABASE_DB_URL` | MySQL/TiDB usa `DATABASE_URL`. | Supabase não ativo. |
| `CLOUDFLARE_R2_*` | Nenhum acesso runtime ao R2. | Preparação documental; credenciais e projeto alvo pendentes. |
| `RESEND_*` | Serviço HTTP Resend usa `RESEND_API_KEY` e remetente centralizado. | Envio habilitado no domínio; chave válida no deploy deste repositório não comprovada. |
| `TELCOSMS_*` | Runtime atual preservado. | Endpoint e suporte Flash não confirmados pelo fornecedor. |
| `BACKUP_*` | Não há executor ou agendador implantado. | Pendente. |
| `HEALTH_CHECK_*` | Endpoint HTTP verifica MySQL. | Implementado. |
| `CORS_ALLOWED_ORIGINS` | Não há middleware CORS global. | Cross-origin não é liberado por padrão; a aplicação continua same-origin. |
| `RATE_LIMIT_ENABLED` | Continua `false` no exemplo e sem middleware operacional. | Não ativado; o proxy/IP confiável do serviço que realmente executa este repositório ainda não foi confirmado. |
| `UPLOAD_MAX_SIZE_MB` | Exemplo informa 10 MB; o fluxo de comprovativo tem limite próprio de 5 MB. | Validação reforçada para comprovativos; demais uploads preservados. |

As variáveis existentes continuam compatíveis. A configuração central fica em `server/_core/env.ts`.

## Saúde e monitorização

`GET /api/health` (ou `HEALTH_CHECK_PATH`) responde `200` quando a aplicação e a conexão MySQL respondem. Responde `503` se a base estiver indisponível. A resposta não expõe host, credenciais ou stack trace. Configure `HEALTH_CHECK_ENABLED=false` para desativar. Alertas de falha ainda dependem de serviço, destinatário e canal configurados no ambiente de produção correto.

## Backups e recuperação

Este repositório ainda não executa backups. Não foi criado um cron job porque o serviço Render encontrado está associado a outro repositório e não há confirmação do provedor de banco, destino R2 ou credenciais do MD Recargas.

Para habilitar backups, o operador precisa identificar o provedor/versão MySQL/TiDB usados em produção, aprovar o bucket privado e o caminho, configurar credenciais fora do Git, definir agenda e retenção e apontar os alertas a um canal válido. Depois, deve executar restauração em instância isolada e verificar tabelas, contagens e fluxos de leitura. Nenhuma restauração ou consulta a dados de produção foi realizada.

Não apague backups antigos antes de validar uma cópia recente. Um upload concluído não basta para afirmar que um backup é íntegro.

## Segurança de uploads

`orders.submitProof`, usado pela página de confirmação do pedido, mantém o limite de 5 MiB e aceita apenas JPEG, PNG, WEBP ou PDF. O servidor agora verifica base64 canônico e assinatura do arquivo antes de persistir o comprovativo. Nomes de arquivo são sanitizados e as chaves usam UUID criptograficamente aleatório.

`orders.uploadProof` não tem chamadores no cliente versionado. Ela agora requer sessão de administrador e valida os mesmos formatos e limites. O parser global de 50 MB e os uploads administrativos de produtos foram preservados para não alterar fluxos desconhecidos.

CORS permanece fechado por ausência de middleware, o que permite o funcionamento same-origin sem liberar origens cruzadas. Rate limit por IP ainda não foi habilitado porque o deploy encontrado não corresponde ao repositório e a configuração de proxy confiável precisa ser confirmada antes de limitar usuários legítimos.

## Próximos passos externos

1. Confirmar qual projeto PostgreSQL, se algum, foi aprovado para uma futura migração do MySQL/TiDB. Não usar `gameao-production` sem confirmação.
2. Conectar a conta que contém a zona DNS `morasio.shop` e aprovar um bucket R2 dedicado. Configurar tokens no ambiente real, nunca no chat ou Git.
3. No Resend, o envio está habilitado. Para limpar o estado parcial, configurar um subdomínio de tracking que não colida com o site e publicar o CNAME na zona DNS correta. A chave deve ser validada no serviço que executa o MDRecargas sem enviar mensagem a cliente.
4. Solicitar à TelcoSMS documentação de API e confirmação escrita do suporte Flash antes de qualquer mudança de runtime.
5. Confirmar provedor do banco, bucket privado, retenção e canal de alertas; então implementar, agendar e testar uma restauração isolada.
6. Identificar o deploy correto, seus domínios de origem e configuração de proxy; então definir allowlist CORS, rate limit e limites para cada tipo de upload.

## Relatório das alterações e validação

- **Preservado:** schema/migrations MySQL, integrações Cloudinary atuais, rotas e fluxo ativo de comprovativos, pagamentos, autenticação, histórico Git e assets do site.
- **Alterado:** validação central de comprovativos em `server/_core/uploadValidation.ts`; a rota genérica `orders.uploadProof` exige administrador. O domínio Resend mantém envio e tem recebimento/tracking desativados.
- **Testes:** `pnpm test` passou: 28 testes aprovados e 10 ignorados. O novo teste cobre assinaturas de quatro formatos, conteúdo incompatível, base64 inválido, tamanho e sanitização de nome.
- **Build:** `pnpm build` passou após a última edição ao validador. O bundle Vite ainda emite o aviso de chunks grandes registrado abaixo.
- **Tipos:** `pnpm check` falha com erros existentes em várias áreas do projeto. A execução não reportou erro nos arquivos do novo validador nem nas linhas alteradas dos handlers.
- **Não executado:** email ou SMS real, operação de banco, criação de bucket, alterações DNS, backup, retenção, restauração ou deployment.
- **Limitações:** o bundle Vite gera aviso de chunks acima de 500 kB. O comando `pnpm` também avisa que ignora `pnpm.patchedDependencies` e `pnpm.overrides` na configuração atual.
