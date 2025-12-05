const express = require('express');
const router = express.Router();
const { verificarAutenticacao } = require('../middleware/auth');
const {
  criarServico,
  listarServicosDaLoja,
  buscarServicoPorId,
  atualizarServico,
  deletarServico
} = require('../database/db');

router.use(verificarAutenticacao);

// Listar serviços
router.get('/', (req, res) => {
  const lojaId = req.session.loja.id;
  const servicos = listarServicosDaLoja(lojaId);
  
  res.render('servicos/index', {
    titulo: 'Serviços',
    servicos,
    sucesso: req.query.sucesso || null,
    erro: req.query.erro || null
  });
});

// Formulário novo serviço
router.get('/novo', (req, res) => {
  res.render('servicos/form', {
    titulo: 'Novo Serviço',
    servico: null,
    erro: null
  });
});

// Criar serviço
router.post('/', (req, res) => {
  const lojaId = req.session.loja.id;
  const { nome, descricao, duracao, preco } = req.body;
  
  try {
    if (!nome || !duracao || !preco) {
      return res.render('servicos/form', {
        titulo: 'Novo Serviço',
        servico: null,
        erro: 'Preencha todos os campos obrigatórios'
      });
    }
    
    criarServico(lojaId, {
      nome,
      descricao,
      duracao: parseInt(duracao),
      preco: parseFloat(preco)
    });
    
    res.redirect('/servicos?sucesso=Serviço criado com sucesso');
  } catch (error) {
    console.error('Erro ao criar serviço:', error);
    res.render('servicos/form', {
      titulo: 'Novo Serviço',
      servico: null,
      erro: 'Erro ao criar serviço'
    });
  }
});

// Formulário editar serviço
router.get('/:id/editar', (req, res) => {
  const servico = buscarServicoPorId(req.params.id);
  
  if (!servico || servico.lojaId !== req.session.loja.id) {
    return res.redirect('/servicos?erro=Serviço não encontrado');
  }
  
  res.render('servicos/form', {
    titulo: 'Editar Serviço',
    servico,
    erro: null
  });
});

// Atualizar serviço
router.post('/:id', (req, res) => {
  const { nome, descricao, duracao, preco } = req.body;
  const servico = buscarServicoPorId(req.params.id);
  
  if (!servico || servico.lojaId !== req.session.loja.id) {
    return res.redirect('/servicos?erro=Serviço não encontrado');
  }
  
  try {
    atualizarServico(req.params.id, {
      nome,
      descricao,
      duracao: parseInt(duracao),
      preco: parseFloat(preco)
    });
    
    res.redirect('/servicos?sucesso=Serviço atualizado com sucesso');
  } catch (error) {
    console.error('Erro ao atualizar serviço:', error);
    res.redirect('/servicos?erro=Erro ao atualizar serviço');
  }
});

// Deletar serviço
router.post('/:id/deletar', (req, res) => {
  const servico = buscarServicoPorId(req.params.id);
  
  if (!servico || servico.lojaId !== req.session.loja.id) {
    return res.redirect('/servicos?erro=Serviço não encontrado');
  }
  
  try {
    deletarServico(req.params.id);
    res.redirect('/servicos?sucesso=Serviço excluído com sucesso');
  } catch (error) {
    console.error('Erro ao deletar serviço:', error);
    res.redirect('/servicos?erro=Erro ao excluir serviço');
  }
});

module.exports = router;
