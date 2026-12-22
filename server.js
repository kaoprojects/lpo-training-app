const express = require('express');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve todos os arquivos estáticos da pasta /public
app.use(express.static(path.join(__dirname, 'public')));

// ── API: Contato / Lead ───────────────────────────────
// Recebe nome, telefone, email, serviço de interesse
// Pode ser ligado a um e-mail ou banco de dados depois
app.post('/api/contato', (req, res) => {
  const { nome, telefone, email, servico, mensagem } = req.body;

  if (!nome || !telefone) {
    return res.status(400).json({ ok: false, erro: 'Nome e telefone são obrigatórios.' });
  }

  // Log no console do servidor (você pode trocar por e-mail / DB / planilha)
  console.log('--- Novo lead recebido ---');
  console.log({ nome, telefone, email, servico, mensagem, data: new Date().toISOString() });
  console.log('--------------------------');

  res.json({ ok: true, mensagem: 'Recebemos seu contato! Em breve retornaremos.' });
});

// ── Fallback: todas as rotas servem o index.html ──────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Start ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ LPO Performance rodando em http://localhost:${PORT}`);
});
