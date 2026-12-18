# Morásio Cloud Core — MD Recargas

Atualizado em 16 de dezembro de 2026. Este guia registra o estado verificado no código e nas contas conectadas, além das ações seguras já executadas.

## Compatibilidade da arquitetura

O projeto é Node.js/TypeScript com Express, tRPC, React/Vite e Drizzle ORM. `drizzle/schema.ts`, `server/db.ts` e as migrations usam MySQL/TiDB. O banco continua ligado por `DATABASE_URL`; nenhuma migration ou consulta destrutiva foi executada.

Na rechecagem de 16 de dezembro de 2026, o único projeto Supabase visível continua sendo `gameao-production` (PostgreSQL 17.11.0.019, `eu-central-1`, ACTIVE_HEALTHY). Ele não foi associado ao MD Recargas. O schema atual não pode ser apontado para PostgreSQL sem adaptação e plano de migração testado. Nenhum dado ou configuração Supabase foi alterado.

Uploads existentes continuam no Cloudinary. O pacote S3 no projeto, por si só, não habilita o R2. A rechecagem de 16 de dezembro de 2026 confirma que a conta Cloudflare conectada não tem a zona `morasio.online` e lista apenas os buckets `gameao` e `gameao-media`. Não há bucket identificado como MD Recargas nem credenciais R2 disponíveis. Não foram criados buckets, tokens, políticas ou registros DNS.

## Estado por serviço

| Área | Estado verificado | Ação segura ou bloqueio |
|---|---|---|
| Supabase | Só há o projeto `gameao-production`, PostgreSQL 17; o app é MySQL/TiDB. | Não associar nem migrar sem confirmação de alvo e plano de migração. |
| Cloudflare R2 | Buckets existentes são `gameao` e `gameao-media`; não há zona `morasio.online` na conta conectada nem credenciais R2 disponíveis. | Não reutilizar recursos de outro produto. É necessária a conta/zone certa, um bucket aprovado e credenciais configuradas no provedor de execução. |
| Resend | `morasio.online` mantém envio ativo. DKIM e SPF de envio estão verificados. O estado atual está `partially_failed`; o CNAME de tracking `recargas` falhou. | Recebimento e tracking estão desativados. Nenhum DNS foi alterado porque `recargas.morasio.online` é o host do site e a zona não está na conta Cloudflare conectada. |
| Chave Resend | O nome `RESEND_API_KEY` consta na lista de variáveis de um serviço Render, mas os valores não são visíveis. | O serviço Render encontrado aponta para outro repositório (`delvis1205/morasiorja`), não para `delvismorais/MDRecargas`; não é seguro afirmar que essa chave esteja no deploy deste código nem que seja válida. Nenhum email real foi enviado. |
| TelcoSMS | A documentação pública consultada não confirma endpoint, autenticação, resposta ou suporte Flash. O site oficial é [telcosms.co.ao](https://telcosms.co.ao/). | Não enviar SMS nem alterar o endpoint atual até o fornecedor fornecer documentação técnica aplicável à conta. |
| Backups | Não há processo de exportação, destino externo, agendamento nem restore de teste neste repositório. O provedor/versão reais do banco de produção não foram confirmados. | Não agendar nem declarar backup válido sem acesso ao alvo correto, destino privado, credenciais, retenção e ambiente isolado de restauração. |
| Segurança | O parser Express aceita 50 MB. O fluxo de comprovativo ativo limitava o arquivo a 5 MB, mas não conferia a assinatura do conteúdo. | O fluxo de comprovativo agora valida base64, limite e assinatura JPEG/PNG/WEBP/PDF. A rota genérica não usada no cliente foi restringida a administradores. Uploads administrativos de produto e o limite global do parser permanecem inalterados. |

A configuração Resend foi ajustada de forma reversível: `sending=enabled`, `receiving=disabled`, `clickTracking=false` e `openTracking=false`. O CNAME de tracking `recargas` aparece como falhado no Resend e não foi criado nem sobrescrito no DNS. O recebimento de email da aplicação permanece fora do Resend; a configuração MX do domínio não foi alterada.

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
| `CORS_ALLOWED_ORIGINS` | Middleware global com allowlist de origens HTTP(S) exatas. | Vazio por padrão; a aplicação same-origin continua sem concessão de CORS. |
| `RATE_LIMIT_ENABLED` | Middleware por IP em `/api/trpc`, limitado a 300 requisições por minuto quando ativado. | `false` por padrão; só ativar após confirmar o proxy e o IP do cliente no deploy correto. |
| `TRUST_PROXY_HOPS` | Número de saltos de proxy confiáveis pelo Express. | `0` por padrão; valores inválidos também voltam a `0`. |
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

O middleware CORS agora só reflete origens presentes na allowlist exata e mantém o padrão fechado. O rate limit foi implementado apenas para tRPC e permanece desativado. `TRUST_PROXY_HOPS=0` impede confiar em `X-Forwarded-For` até o operador confirmar a cadeia de proxies do deploy certo. O contador usa memória local do processo; em múltiplas instâncias, ele não agrega requisições entre processos.

## Próximos passos externos

1. Confirmar qual projeto PostgreSQL, se algum, foi aprovado para uma futura migração do MySQL/TiDB. Não usar `gameao-production` sem confirmação.
2. Conectar a conta que contém a zona DNS `morasio.online` e aprovar um bucket R2 dedicado. Configurar tokens no ambiente real, nunca no chat ou Git.
3. No Resend, o envio está habilitado. Para limpar o estado parcial, configurar um subdomínio de tracking que não colida com o site e publicar o CNAME na zona DNS correta. A chave deve ser validada no serviço que executa o MDRecargas sem enviar mensagem a cliente.
4. Solicitar à TelcoSMS documentação de API e confirmação escrita do suporte Flash antes de qualquer mudança de runtime.
5. Confirmar provedor do banco, bucket privado, retenção e canal de alertas; então implementar, agendar e testar uma restauração isolada.
6. Identificar o deploy correto, seus domínios de origem e configuração de proxy; então definir allowlist CORS, rate limit e limites para cada tipo de upload.

## Relatório das alterações e validação

- **Preservado:** schema/migrations MySQL, integrações Cloudinary atuais, rotas e fluxo ativo de comprovativos, pagamentos, autenticação, histórico Git e assets do site.
- **Alterado:** validação central de comprovativos em `server/_core/uploadValidation.ts`; a rota genérica `orders.uploadProof` exige administrador. O domínio Resend mantém envio e tem recebimento/tracking desativados.
- **Testes:** `pnpm test` passou: 32 testes aprovados e 10 ignorados. Quatro testes novos cobrem allowlist CORS, preflight e rate limit; testes anteriores cobrem assinaturas de quatro formatos, base64, tamanho e sanitização.
- **Build:** `pnpm build` passou. O Vite avisa sobre `@import` CSS fora de ordem e chunks JavaScript acima de 500 kB.
- **Tipos:** `pnpm check` continua falhando com 355 erros em diversas partes preexistentes do projeto. Após a correção de compatibilidade com o alvo TypeScript, a saída não aponta erros em `httpSecurity.ts`, `httpSecurity.test.ts`, `env.ts` ou `index.ts`.
- **Não executado:** email ou SMS real, operação de banco, criação de bucket, alterações DNS, backup, retenção, restauração ou deployment.
- **Configuração:** o pnpm avisa que ignora `pnpm.patchedDependencies` e `pnpm.overrides` no campo `package.json` atual.


## Rechecagem externa de 16 de dezembro de 2026

O site público [recargas.morasio.online](https://recargas.morasio.online) serve o MD Recargas. O DNS público aponta para `morasio-digital.onrender.com`. Esse hostname não consta entre os serviços da workspace Render conectada. Os subdomínios `links.morasio.online` e `email-track.morasio.online` não apresentavam registros públicos nas consultas realizadas. Nenhum registro foi criado ou alterado.

A workspace Render conectada lista `GameAO`, `morasiorja` e `morasiolearn1`. `morasiorja` aponta para `https://github.com/delvis1205/morasiorja`, não para este repositório. Seu branch de mesmo nome diverge do MDRecargas e ainda contém resultados antigos em `.manus/db/`. Não sincronizei nem alterei esse serviço como se fosse o deploy ativo.

O site oficial da TelcoSMS afirma oferecer API REST documentada, mas não publica endpoint, autenticação, formato de resposta ou confirmação de suporte Flash na página consultada. Portanto, não alterei o runtime nem enviei SMS. [1]

A documentação do Resend informa que o subdomínio de tracking configurado não pode ser removido, apenas trocado. Uma troca exige novo CNAME verificado e os valores anteriores continuam ativos. O valor `recargas` não foi apagado nem reutilizado para outro serviço. [2]

A conta Cloudflare conectada continua sem a zona `morasio.online`; os únicos buckets visíveis são `gameao` e `gameao-media`. A conta Supabase conectada só mostra `gameao-production`. Nenhum recurso desses serviços foi atribuído ao MD Recargas.

## Referências

[1]: https://telcosms.co.ao/ "TelcoSMS — site oficial"
[2]: https://resend.com/docs/api-reference/domains/update-domain "Resend — Update Domain"
