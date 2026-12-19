# Relatório de Segurança — MD Recargas

**Data:** 19 de dezembro de 2026  
**Repositório:** `delvismorais/MDRecargas`  
**Branch auditada:** `main`  
**Tipo de revisão:** análise estática do código e reforço defensivo. Não equivale a um teste de intrusão externo.

## 1. Resumo executivo

Foram aplicadas melhorias no backend, nas rotas administrativas, no acesso público aos pedidos, nos uploads, nos cookies de sessão e na proteção HTTP.

A revisão encontrou problemas reais que mereciam correção, sobretudo:
- Operações administrativas que dependiam de autenticação, mas não tinham uma verificação central e obrigatória do papel de administrador.
- Consulta pública de pedidos apenas pelo número, com exposição de dados pessoais.
- O envio de comprovativo alterava automaticamente o estado do pedido para pago, antes da validação humana.
- Uma chave RapidAPI estava escrita diretamente no código.
- Operações de edição e remoção de IDs de jogos não restringiam a consulta ao proprietário em todas as funções.

## 2. Alterações aplicadas

### 2.1 Painel e operações administrativas

- Reforcei as operações administrativas com `adminProcedure`, que exige sessão válida e `role === "admin"` no servidor.
- Foram abrangidas operações de gestão de produtos, variantes, categorias, pedidos, banners, popups, configurações, notificações, e-mail, marketing, afiliados, blog e comentários.
- A proteção não depende da visibilidade dos menus ou das páginas no frontend. A autorização é validada na API.

### 2.2 Pedidos, comprovativos e privacidade

- A consulta pública de um pedido passou a exigir **número do pedido + telefone usado na compra**.
- A consulta devolve apenas os campos necessários ao acompanhamento e à fatura, sem expor chaves internas de armazenamento, metadados privados do comprovativo, notas administrativas ou identificadores internos do utilizador.
- A página de acompanhamento e a página de download da fatura foram adaptadas para pedir o telefone.
- O envio de comprovativo já não marca o pedido como pago. O pedido permanece **pendente** até um administrador validar o pagamento.
- O backend impede o envio repetido de comprovativos e usa uma condição atómica na atualização para evitar duas submissões concorrentes.
- A mensagem enviada ao cliente informa que o comprovativo foi recebido e aguarda validação.

### 2.3 Isolamento dos dados dos utilizadores

- A edição e remoção de IDs de jogos passaram a filtrar simultaneamente pelo ID do registo e pelo ID do utilizador autenticado.
- A remoção de IDs Free Fire mantém o mesmo controlo de propriedade.

### 2.4 Segredos e credenciais

- Removi do código a chave RapidAPI que estava escrita diretamente no servidor.
- A verificação de ID Free Fire agora exige a variável de ambiente `RAPIDAPI_KEY` e falha de forma controlada se não estiver configurada.
- O ficheiro `.env.example` documenta a variável sem incluir uma credencial real.
- O `.gitignore` passou a ignorar ficheiros `.env.*`, mantendo apenas `.env.example` versionado.

**Ação obrigatória:** a chave que esteve publicada deve ser revogada e substituída no painel RapidAPI. Remover uma chave do código atual não apaga a versão antiga do histórico Git.

### 2.5 Uploads

- Uploads de avatar e imagens de criadores autenticados aceitam apenas JPEG, PNG e WebP.
- O servidor valida o conteúdo real do ficheiro, o tamanho e o nome, não confiando apenas no MIME enviado pelo browser.
- Uploads de imagens de produtos no painel administrativo passaram a validar formato e conteúdo.
- Uploads adicionais de imagem/vídeo têm limites de tamanho, lista de MIME permitidos, validação de assinatura para MP4/WebM e nome de ficheiro sanitizado.
- Foi adicionado limite específico de frequência ao endpoint de upload de imagens.

### 2.6 Proteção HTTP e abuso automatizado

- Desativei o cabeçalho `X-Powered-By`.
- Adicionei cabeçalhos de segurança: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` e HSTS em produção.
- As respostas da API usam `Cache-Control: no-store`.
- Adicionei rejeição de pedidos com caminhos de sondagem comuns, como ficheiros `.env`, `.git`, endpoints WordPress/phpMyAdmin, traversal e bytes nulos.
- O limite geral da API fica ativo por padrão, salvo se `RATE_LIMIT_ENABLED=false` estiver definido no ambiente.
- Foram adicionados limites específicos para login, registo, recuperação de senha, consulta de pedidos, envio de comprovativos e uploads.
- O corpo JSON e URL-encoded foi reduzido de 50 MB para 15 MB, mantendo margem para os uploads atualmente limitados.

### 2.7 Cookies de sessão

- Os cookies continuam `HttpOnly`.
- Passei a usar `SameSite=Lax), reduzindo o risco de CSRF em pedidos autenticados.
- A opção `Secure` usa `req.secure`, respeitando a configuração de proxy confiável do Express, em vez de confiar diretamente num cabeçalho encaminhado fornecido pelo cliente.

## 3. Comandos do sistema: wget, curl, exec e spawn

Nos ficheiros centrais de backend revistos — inicialização HTTP, routers, acesso à base de dados, armazenamento, tarefas em background e e-mail — não encontrei utilização de `child_process`, `exec`, `execSync`, `execFile`, `spawn` ou `shelljs`.

A verificação de ID Free Fire faz uma chamada HTTP para um fornecedor externo com hostname fixo e ID codificado. Não é um executor de comandos do sistema.

Não implementei um bloqueio genérico de palavras como `wget` ou `curl` no texto enviado pelos clientes: isso produziria falsos positivos e não impediria uma vulnerabilidade de execução de comandos. A proteção correta é não passar entradas do utilizador a um shell e não expor endpoints que executem comandos arbitrários.

## 4. Configuração necessária no alojamento

Depois de publicar as alterações, confirmar no ambiente de produção:

| Variável | Ação |
|---|---|
| `RAPIDAPI_KEY` | Definir a nova chave depois de revogar a antiga. |
| `RATE_LIMIT_ENABLED` | Manter `true`. |
| `TRUST_PROXY_HOPS` | Configurar de acordo com a cadeia real de proxies do alojamento. No Render, confirmar a cadeia e usar normalmente 1 salto quando a aplicação recebe tráfego através de um único proxy confiável. |
| `NODE_ENV` | Manter `production` em produção para ativar HSTS. |

O rate limiter atual mantém contadores em memória por instância. É uma defesa inicial adequada para um deployment simples, mas não partilha contadores entre várias instâncias e reinicia os contadores quando o processo reinicia. Para escalar, migrar para Redis ou serviço equivalente.

## 5. Verificações e limitações

- Foram adicionados testes unitários para cabeçalhos HTTP e bloqueio de caminhos de sondagem.
- Não executei `pnpm test`, `pnpm check`, build nem testes de browser nesta sessão.
- Não foi realizado teste de intrusão externo nem validação dinâmica no Render.
- A revisão foi estática e incidiu nos principais ficheiros de servidor e páginas que consomem os endpoints alterados.
- Não existe garantia de imunidade total a ataques. A segurança depende também das variáveis de ambiente, permissões da base de dados, fornecedor de alojamento, configuração de DNS/proxy e monitorização.

## 6. Próximas ações prioritárias

1. Revogar a antiga chave RapidAPI e guardar a nova apenas nas variáveis do Render.
2. Confirmar `RATE_LIMIT_ENABLED=true` e configurar corretamente `TRUST_PROXY_HOPS`.
3. Fazer deploy e executar testes funcionais de login, registo, recuperação de senha, consulta de pedido com telefone, envio de comprovativo, upload de avatar e operações do painel.
4. Confirmar que um utilizador normal recebe `FORBIDDEN` ao tentar chamar diretamente qualquer operação administrativa.
5. Ativar alertas de falhas de autenticação e acompanhar respostas HTTP 401, 403, 404 e 429.

---

**Conclusão:** o código recebeu uma camada adicional de proteção importante, incluindo correções de autorização e privacidade. A publicação destas alterações e a rotação da chave RapidAPI são passos necessários para concluir a intervenção em produção.
