const express = require('express');
const router = express.Router();
const { verificarAutenticacao } = require('../middleware/auth');
const {
  criarProfissional,
  listarProfissionaisDaLoja,
  buscarProfissionalPorId,
  atualizarProfissional,
  deletarProfissional
} = require('../database/db');

router.use(verificarAutenticacao);

// Listar profissionais
router.get('/', (req, res) => {
  const lojaId = req.session.loja.id;
  const profissionais = listarProfissionaisDaLoja(lojaId);
  
  res.render('profissionais/index', {
    titulo: 'Profissionais',
    profissionais,
    sucesso: req.query.sucesso || null,
    erro: req.query.erro || null
  });
});

// Formulário novo profissional
router.get('/novo', (req, res) => {
  res.render('profissionais/form', {
    titulo: 'Novo Profissional',
    profissional: null,
    erro: null
  });
});

// Criar profissional
router.post('/', (req, res) => {
  const lojaId = req.session.loja.id;
  const { nome, especialidade } = req.body;
  
  try {
    if (!nome) {
      return res.render('profissionais/form', {
        titulo: 'Novo Profissional',
        profissional: null,
        erro: 'O nome é obrigatório'
      });
    }
    
    criarProfissional(lojaId, {
      nome,
      especialidade: especialidade || ''
    });
    
    res.redirect('/profissionais?sucesso=Profissional criado com sucesso');
  } catch (error) {
    console.error('Erro ao criar profissional:', error);
    res.render('profissionais/form', {
      titulo: 'Novo Profissional',
      profissional: null,
      erro: 'Erro ao criar profissional'
    });
  }
});

// Formulário editar profissional
router.get('/:id/editar', (req, res) => {
  const profissional = buscarProfissionalPorId(req.params.id);
  
  if (!profissional || profissional.lojaId !== req.session.loja.id) {
    return res.redirect('/profissionais?erro=Profissional não encontrado');
  }
  
  res.render('profissionais/form', {
    titulo: 'Editar Profissional',
    profissional,
    erro: null
  });
});

// Atualizar profissional
router.post('/:id', (req, res) => {
  const { nome, especialidade } = req.body;
  const profissional = buscarProfissionalPorId(req.params.id);
  
  if (!profissional || profissional.lojaId !== req.session.loja.id) {
    return res.redirect('/profissionais?erro=Profissional não encontrado');
  }
  
  try {
    atualizarProfissional(req.params.id, {
      nome,
      especialidade: especialidade || ''
    });
    
    res.redirect('/profissionais?sucesso=Profissional atualizado com sucesso');
  } catch (error) {
    console.error('Erro ao atualizar profissional:', error);
    res.redirect('/profissionais?erro=Erro ao atualizar profissional');
  }
});

// Deletar profissional
router.post('/:id/deletar', (req, res) => {
  const profissional = buscarProfissionalPorId(req.params.id);
  
  if (!profissional || profissional.lojaId !== req.session.loja.id) {
    return res.redirect('/profissionais?erro=Profissional não encontrado');
  }
  
  try {
    deletarProfissional(req.params.id);
    res.redirect('/profissionais?sucesso=Profissional excluído com sucesso');
  } catch (error) {
    console.error('Erro ao deletar profissional:', error);
    res.redirect('/profissionais?erro=Erro ao excluir profissional');
  }
});

module.exports = router;
