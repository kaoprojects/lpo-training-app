# LPO Performance — Site

Site de personal trainer com Node.js + Express no backend e HTML/CSS/JS no frontend.

## Estrutura

```
LPO/
├── public/           ← Frontend (HTML, CSS, JS, assets)
│   ├── index.html
│   ├── styles.css
│   ├── script.js
│   ├── config.js     ← Edite aqui: nome, CREF, WhatsApp, etc.
│   └── assets/       ← Coloque aqui as suas fotos
├── server.js         ← Servidor Node + Express
├── package.json
└── .gitignore
```

## Rodando localmente

1. Instale o Node.js: https://nodejs.org (versão LTS)
2. Abra o terminal dentro da pasta `LPO/`
3. Execute:

```bash
npm install
npm start
```

4. Acesse: http://localhost:3000

Para desenvolvimento (reinicia automático ao salvar):

```bash
npm run dev
```

## Configuração

Edite `public/config.js` e preencha:
- `name` — seu nome completo
- `cref` — número do CREF
- `whatsappNumber` — ex: `"5511999999999"`
- `instagramUrl` / `instagramHandle`
- `email`
- `location`, `schedule`

## Deploy gratuito no Railway

1. Crie conta em https://railway.app
2. Clique em **New Project → Deploy from GitHub**
3. Suba o código no GitHub e conecte o repositório
4. Railway detecta automaticamente o `package.json` e faz o deploy
5. Você recebe um domínio `.railway.app` gratuito

## Deploy gratuito no Render

1. Crie conta em https://render.com
2. **New → Web Service → conecte o repositório**
3. Build command: `npm install`
4. Start command: `node server.js`
5. Domínio `.onrender.com` gratuito

## Recebendo os leads

Os dados do formulário chegam no log do servidor (`console.log`).
Para receber por e-mail, edite `server.js` e configure o `nodemailer`
com seu Gmail ou SMTP.
