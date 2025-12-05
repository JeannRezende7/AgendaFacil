const express = require('express');
const router = express.Router();
const { verificarAutenticacao } = require('../middleware/auth');
const {
  listarClientesDaLoja,
  buscarClientePorId,
  atualizarCliente,
  listarAgendamentosDaLoja
} = require('../database/db');

router.use(verificarAutenticacao);

// Listar clientes
router.get('/', (req, res) => {
  const lojaId = req.session.loja.id;
  const clientes = listarClientesDaLoja(lojaId);
  
  res.render('clientes/index', {
    titulo: 'Clientes',
    clientes,
    sucesso: req.query.sucesso || null,
    erro: req.query.erro || null
  });
});

// Ver detalhes do cliente
router.get('/:id', (req, res) => {
  const cliente = buscarClientePorId(req.params.id);
  
  if (!cliente || cliente.lojaId !== req.session.loja.id) {
    return res.redirect('/clientes?erro=Cliente não encontrado');
  }
  
  // Buscar histórico de agendamentos do cliente
  const todosAgendamentos = listarAgendamentosDaLoja(req.session.loja.id);
  const agendamentosCliente = todosAgendamentos.filter(ag => ag.clienteId === cliente.id);
  
  res.render('clientes/detalhes', {
    titulo: 'Detalhes do Cliente',
    cliente,
    agendamentos: agendamentosCliente
  });
});

// Editar anotações do cliente
router.post('/:id/anotacoes', (req, res) => {
  const { anotacoes } = req.body;
  const cliente = buscarClientePorId(req.params.id);
  
  if (!cliente || cliente.lojaId !== req.session.loja.id) {
    return res.redirect('/clientes?erro=Cliente não encontrado');
  }
  
  try {
    atualizarCliente(req.params.id, { anotacoes });
    res.redirect(`/clientes/${req.params.id}?sucesso=Anotações atualizadas`);
  } catch (error) {
    console.error('Erro ao atualizar anotações:', error);
    res.redirect(`/clientes/${req.params.id}?erro=Erro ao atualizar anotações`);
  }
});

module.exports = router;
