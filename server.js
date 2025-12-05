require('dotenv').config();
const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuração do EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middlewares
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Configuração de sessão
app.use(session({
  secret: process.env.SESSION_SECRET || 'secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 horas
  }
}));

// Middleware para disponibilizar loja logada em todas as views
app.use((req, res, next) => {
  res.locals.lojaLogada = req.session.loja || null;
  next();
});

// Importar rotas
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const servicosRoutes = require('./routes/servicos');
const profissionaisRoutes = require('./routes/profissionais');
const agendamentosRoutes = require('./routes/agendamentos');
const publicRoutes = require('./routes/public');
const clientesRoutes = require('./routes/clientes');
const configuracoesRoutes = require('./routes/configuracoes');

// Usar rotas
app.use('/auth', authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/servicos', servicosRoutes);
app.use('/profissionais', profissionaisRoutes);
app.use('/agendamentos', agendamentosRoutes);
app.use('/clientes', clientesRoutes);
app.use('/configuracoes', configuracoesRoutes);

// Rota inicial - Redireciona para login
app.get('/', (req, res) => {
  if (req.session.loja) {
    res.redirect('/dashboard');
  } else {
    res.redirect('/auth/login');
  }
});

// Rotas públicas (DEVEM VIR DEPOIS DAS ESPECÍFICAS)
app.use('/', publicRoutes);

// Tratamento de erro 404
app.use((req, res) => {
  res.status(404).render('404', { titulo: 'Página não encontrada' });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
  console.log(`📝 Código de cadastro: ${process.env.CODIGO_CADASTRO}`);
});
