// Middleware para verificar se a loja está autenticada
const verificarAutenticacao = (req, res, next) => {
  if (req.session && req.session.loja) {
    next();
  } else {
    res.redirect('/auth/login');
  }
};

// Middleware para verificar se já está autenticado (redirecionar do login)
const verificarJaAutenticado = (req, res, next) => {
  if (req.session && req.session.loja) {
    res.redirect('/dashboard');
  } else {
    next();
  }
};

module.exports = {
  verificarAutenticacao,
  verificarJaAutenticado
};
