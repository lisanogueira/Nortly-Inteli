# Deploy do Nortly Admin

O Admin é um build estático separado (`dist-admin`) servido em `admin.nortly.com.br`. O web do aluno continua em `app.nortly.com.br`.

## Build

```
VITE_API_URL=https://api.nortly.com.br VITE_API_MOCK=false npx vite build --config admin/vite.config.ts
```

## Hospedagem

App Amplify `nortly-admin` (plataforma WEB), conectado ao mesmo repositório do web do aluno (branch `master`). A variável `NORTLY_APP=admin` faz o `amplify.yml` rodar `build:admin` e publicar `dist-admin`. Variáveis do app: `NORTLY_APP=admin` e `VITE_API_URL=https://api.nortly.com.br`.

- Regra de rewrite de SPA: origem `</^[^.]+$|\.(?!(css|gif|ico|jpg|jpeg|js|png|txt|svg|woff|woff2|ttf|map|json|webp|webmanifest)$)([^.]+$)/>`, destino `/index.html`, status `200`.
- Domínio: `admin.nortly.com.br`.

## Cabeçalhos de segurança

O app `nortly-admin` é separado e publicado à mão, então o `amplify.yml` do repositório não vale para ele. Em Amplify > Hosting > Custom headers, cole:

```yaml
customHeaders:
  - pattern: '**'
    headers:
      - key: Strict-Transport-Security
        value: max-age=31536000; includeSubDomains
      - key: X-Content-Type-Options
        value: nosniff
      - key: Referrer-Policy
        value: no-referrer
      - key: X-Frame-Options
        value: DENY
      - key: Content-Security-Policy
        value: "default-src 'self'; script-src 'self'; connect-src 'self' https://api.nortly.com.br; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
```

O web do aluno recebe os mesmos cabeçalhos pelo `amplify.yml` (`frontend.customHeaders`). O `img-src` aceita `https:` porque o host público do storage dos avatares (`STORAGE_PUBLIC_URL`) não está no código; troque pelo host real quando definido. Se a URL da API mudar, atualize o `connect-src`.

Depois de cada deploy que mexa nesses cabeçalhos, abra o app e confira o console do navegador: violações de CSP aparecem como `Refused to ...`. Revalide o CSP no primeiro deploy, pois não foi testado em navegador.

## API

Variáveis no segredo `nortly/api`:

- `ADMIN_URL` e `ADMIN_ORIGINS`: `https://admin.nortly.com.br`
- `ADMIN_COOKIE_PATH`: `/admin`
- `ADMIN_GOOGLE_REDIRECT_URI`: `https://api.nortly.com.br/admin/auth/google/callback`
- `ADMIN_MFA_ENCRYPTION_KEY`: 64 caracteres hexadecimais aleatórios
- `CORS_ORIGIN`: precisa incluir `https://admin.nortly.com.br`; o CORS da API lê só esta variável

O redirect URI do Admin também precisa estar cadastrado no cliente OAuth do Google.

## Primeiro Fundador

Na EC2, `npm run admin:bootstrap` cria o primeiro Fundador. Não existe endpoint público de promoção.
