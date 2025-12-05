const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { criarLoja, buscarLojaPorEmail } = require('../database/db');
const { verificarJaAutenticado } = require('../middleware/auth');

// Página de login
router.get('/login', verificarJaAutenticado, (req, res) => {
  res.render('auth/login', { 
    titulo: 'Login',
    erro: null
  });
});

// Processar login
router.post('/login', async (req, res) => {
  const { email, senha } = req.body;
  
  try {
    const loja = buscarLojaPorEmail(email);
    
    if (!loja) {
      return res.render('auth/login', {
        titulo: 'Login',
        erro: 'E-mail ou senha inválidos'
      });
    }
    
    const senhaValida = await bcrypt.compare(senha, loja.senha);
    
    if (!senhaValida) {
      return res.render('auth/login', {
        titulo: 'Login',
        erro: 'E-mail ou senha inválidos'
      });
    }
    
    // Armazenar loja na sessão (sem a senha)
    const { senha: _, ...lojaSemSenha } = loja;
    req.session.loja = lojaSemSenha;
    
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Erro no login:', error);
    res.render('auth/login', {
      titulo: 'Login',
      erro: 'Erro ao processar login. Tente novamente.'
    });
  }
});

// Página de cadastro
router.get('/cadastro', verificarJaAutenticado, (req, res) => {
  res.render('auth/cadastro', {
    titulo: 'Cadastro',
    erro: null,
    sucesso: null
  });
});

// Processar cadastro
router.post('/cadastro', async (req, res) => {
  const { 
    codigo, 
    nome, 
    email, 
    telefone, 
    senha, 
    confirmarSenha,
    usaProfissionais,
    usaServicos,
    tipoNegocio
  } = req.body;
  
  try {
    // Validar código de cadastro
    if (codigo !== process.env.CODIGO_CADASTRO) {
      return res.render('auth/cadastro', {
        titulo: 'Cadastro',
        erro: 'Código de cadastro inválido',
        sucesso: null
      });
    }
    
    // Validar senhas
    if (senha !== confirmarSenha) {
      return res.render('auth/cadastro', {
        titulo: 'Cadastro',
        erro: 'As senhas não coincidem',
        sucesso: null
      });
    }
    
    if (senha.length < 6) {
      return res.render('auth/cadastro', {
        titulo: 'Cadastro',
        erro: 'A senha deve ter pelo menos 6 caracteres',
        sucesso: null
      });
    }
    
    // Verificar se e-mail já existe
    const lojaExistente = buscarLojaPorEmail(email);
    if (lojaExistente) {
      return res.render('auth/cadastro', {
        titulo: 'Cadastro',
        erro: 'Este e-mail já está cadastrado',
        sucesso: null
      });
    }
    
    // Hashear senha
    const senhaHash = await bcrypt.hash(senha, 10);
    
    // Criar loja
    const novaLoja = criarLoja({
      nome,
      email,
      telefone,
      senha: senhaHash,
      configuracoes: {
        horarioAbertura: '08:00',
        horarioFechamento: '18:00',
        intervaloAtendimento: 30,
        diasFuncionamento: [1, 2, 3, 4, 5, 6],
        tempoBuffer: 0,
        usaProfissionais: usaProfissionais === 'true',
        usaServicos: usaServicos !== 'false',
        tipoNegocio: tipoNegocio || 'servico'
      }
    });
    
    console.log('Nova loja cadastrada:', novaLoja.nome);
    
    res.render('auth/cadastro', {
      titulo: 'Cadastro',
      erro: null,
      sucesso: 'Cadastro realizado com sucesso! Faça login para continuar.'
    });
    
  } catch (error) {
    console.error('Erro no cadastro:', error);
    res.render('auth/cadastro', {
      titulo: 'Cadastro',
      erro: 'Erro ao processar cadastro. Tente novamente.',
      sucesso: null
    });
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/auth/login');
});

module.exports = router;
