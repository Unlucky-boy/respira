# ADR-004 · Login de demonstração no lugar do SSO no protótipo

**Status:** Aceito para o protótipo · **Substitui temporariamente:** US-01 (SSO institucional via OIDC)

## Contexto
O C4 nível 1 prevê o IdP institucional (OIDC/SAML). Não temos acesso a um IdP da universidade, e o
protótipo público deve usar só dados fictícios.

## Decisão
`POST /auth/login-demo` recebe o identificador de uma pessoa fictícia dos seeds e emite um JWT
(8 h) com apenas `id` e `papel`. Uma guarda global exige o token em toda rota, salvo as marcadas
`@Publica()` (health, termo, login). O login só funciona com `LOGIN_DEMO_HABILITADO=true`.

## Consequências
- Qualquer pessoa com o link entra como qualquer pessoa fictícia. Aceitável porque os dados são
  fictícios; **inaceitável com dados reais**.
- Trocar pelo IdP real muda só o `AuthService` (validar o token do IdP e mapear para `Usuario`);
  o resto do sistema só enxerga o JWT.
- Token guardado em `sessionStorage` (some ao fechar a aba: computador compartilhado de laboratório).
