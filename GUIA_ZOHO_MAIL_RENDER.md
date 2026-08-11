# Zoho Mail no Render — MD Recargas

Este guia configura os e-mails automáticos de pedidos e os disparos manuais do painel administrativo usando a caixa postal oficial `recargas@morasio.shop`. O serviço de e-mail do projeto usa SMTP autenticado, portanto o endereço remetente deve ser a própria conta do Zoho Mail ou um alias confirmado nessa conta.

> **Segurança:** nunca coloque a senha da Zoho em arquivos versionados, no GitHub ou em mensagens. Ela deve existir apenas nas variáveis protegidas do serviço no Render.

## Valores para adicionar no Render

Para a maioria das contas Zoho Mail com domínio próprio, a recomendação é usar **TLS na porta 587**. Antes de salvar, confirme o host em **Zoho Mail → Configurações → Contas de e-mail → recargas@morasio.shop → Detalhes das configurações do servidor**. A Zoho determina o host conforme o tipo de conta e o data center.[1]

| Variável do Render | Valor recomendado | Onde obter / como decidir |
| --- | --- | --- |
| `EMAIL_PROVIDER` | `zoho` | Valor fixo. Ativa a validação específica do Zoho no projeto. |
| `EMAIL_HOST` | `smtppro.zoho.com` **ou** `smtp.zoho.com` | Copie o **Servidor de saída SMTP** mostrado pela Zoho. Para organização paga com domínio próprio, a Zoho documenta `smtppro.zoho.com`; para contas pessoais e organizações gratuitas, documenta `smtp.zoho.com`.[1] |
| `EMAIL_PORT` | `587` | Use `587` para TLS. A alternativa é `465` para SSL.[1] |
| `EMAIL_SECURE` | `false` | Obrigatório quando a porta for `587`. |
| `EMAIL_REQUIRE_TLS` | `true` | Obrigatório quando a porta for `587`. |
| `EMAIL_USER` | `recargas@morasio.shop` | O endereço completo da caixa postal Zoho que fará a autenticação. |
| `EMAIL_PASS` | senha de aplicativo do Zoho | Gere uma senha de aplicativo conforme o procedimento abaixo. Não use a senha comum da conta quando houver 2FA. |
| `EMAIL_FROM` | `recargas@morasio.shop` | Deve coincidir com `EMAIL_USER` ou ser um alias validado nessa conta, evitando o erro **Relay Disallowed**.[1] |
| `EMAIL_REPLY_TO` | `recargas@morasio.shop` | Endereço que receberá respostas dos clientes. |
| `ADMIN_EMAIL` | `recargas@morasio.shop` | Destino das notificações internas de novos pedidos. |

O bloco a copiar para o Render é o seguinte. Substitua somente `COLE_A_SENHA_DE_APLICATIVO_AQUI` pela senha criada no Zoho.

```env
EMAIL_PROVIDER=zoho
EMAIL_HOST=smtppro.zoho.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_REQUIRE_TLS=true
EMAIL_USER=recargas@morasio.shop
EMAIL_PASS=COLE_A_SENHA_DE_APLICATIVO_AQUI
EMAIL_FROM=recargas@morasio.shop
EMAIL_REPLY_TO=recargas@morasio.shop
ADMIN_EMAIL=recargas@morasio.shop
```

Se, dentro da conta Zoho, o host exibido for `smtp.zoho.com` em vez de `smtppro.zoho.com`, altere **somente** `EMAIL_HOST` para esse valor. Se a Zoho indicar SSL/porta `465`, utilize o bloco alternativo abaixo.

```env
EMAIL_PROVIDER=zoho
EMAIL_HOST=smtppro.zoho.com
EMAIL_PORT=465
EMAIL_SECURE=true
EMAIL_REQUIRE_TLS=false
EMAIL_USER=recargas@morasio.shop
EMAIL_PASS=COLE_A_SENHA_DE_APLICATIVO_AQUI
EMAIL_FROM=recargas@morasio.shop
EMAIL_REPLY_TO=recargas@morasio.shop
ADMIN_EMAIL=recargas@morasio.shop
```

## Onde encontrar cada dado no Zoho

| Dado | Caminho no Zoho Mail | Resultado esperado |
| --- | --- | --- |
| Host, porta e tipo de segurança | Entre em [Zoho Mail](https://mail.zoho.com/), abra **Configurações**, entre em **Contas de e-mail**, escolha `recargas@morasio.shop` e consulte **Detalhes das configurações do servidor** ou a seção **SMTP**. | Um host `smtp.zoho.com` ou `smtppro.zoho.com`, mais a porta 465/587. |
| E-mail de autenticação | Na mesma tela de **Contas de e-mail**. | `recargas@morasio.shop`. |
| Senha de aplicativo | Entre em [Zoho Accounts](https://accounts.zoho.com/), abra **Security/Segurança** e depois **App Passwords/Senhas de aplicativo**. Crie uma senha com o nome `MD Recargas Render` e copie-a imediatamente. | Um código exclusivo para `EMAIL_PASS`. |
| Endereço remetente | Use a mesma caixa `recargas@morasio.shop`; se quiser outro remetente, primeiro configure-o como alias dentro da conta Zoho. | O valor de `EMAIL_FROM`. |

A Zoho exige autenticação SMTP e informa que, quando a autenticação em dois fatores está ativa, uma senha específica de aplicativo pode ser necessária.[1]

## Como cadastrar no Render

Abra o [Render Dashboard](https://dashboard.render.com/), escolha o serviço web que hospeda o MD Recargas e acesse **Environment**. Em **Environment Variables**, selecione **Add Environment Variable** e crie cada variável da tabela exatamente como está escrita, sem aspas e sem espaços antes/depois dos valores. Salve as alterações e clique em **Manual Deploy → Deploy latest commit**.

Após o deploy, abra a área **Logs** do mesmo serviço. Quando a configuração estiver correta, o arranque deve registrar uma mensagem equivalente a:

```text
[Email] Conexão ZOHO verificada: smtppro.zoho.com:587
```

Depois entre no painel administrativo do site, abra a área de notificações, confira o estado SMTP e envie um e-mail manual para um endereço seu diferente de `recargas@morasio.shop`. Em seguida, faça um pedido de teste para validar a notificação automática.

## Diagnóstico rápido

| Sintoma exibido no Render ou no painel | Causa provável | Correção |
| --- | --- | --- |
| `Invalid login` ou `535 Authentication failed` | `EMAIL_PASS` não é uma senha de aplicativo válida ou `EMAIL_USER` está incorreto. | Gere uma nova senha de aplicativo Zoho e use o e-mail completo em `EMAIL_USER`. |
| `Relay Disallowed` | `EMAIL_FROM` é diferente da conta autenticada e não é um alias validado. | Defina `EMAIL_FROM=recargas@morasio.shop` ou valide o alias no Zoho. |
| Erro de porta/TLS | Combinação incorreta entre porta, `EMAIL_SECURE` e `EMAIL_REQUIRE_TLS`. | Para 587: `false` e `true`; para 465: `true` e `false`. |
| `ENOTFOUND` | O host foi digitado de forma incorreta. | Copie o host diretamente da seção SMTP do Zoho. |
| Conexão expira | Host/porta incompatível com sua conta ou indisponibilidade temporária. | Confirme os detalhes da conta Zoho e teste a alternativa oficial 465/SSL. |

## Referências

[1]: https://www.zoho.com/mail/help/zoho-smtp.html "Zoho Mail — SMTP Server Configuration"
