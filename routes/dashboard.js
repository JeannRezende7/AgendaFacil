const express = require('express');
const router = express.Router();
const { verificarAutenticacao } = require('../middleware/auth');
const { 
  listarAgendamentosDaLoja,
  buscarClientePorId,
  buscarServicoPorId,
  buscarProfissionalPorId
} = require('../database/db');

// Middleware aplicado a todas as rotas
router.use(verificarAutenticacao);

// Dashboard principal
router.get('/', (req, res) => {
  const lojaId = req.session.loja.id;
  
  // Buscar agendamentos de hoje
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const amanha = new Date(hoje);
  amanha.setDate(amanha.getDate() + 1);
  
  let agendamentos = listarAgendamentosDaLoja(lojaId, hoje, amanha);
  
  // Enriquecer agendamentos com dados relacionados
  agendamentos = agendamentos.map(ag => {
    const cliente = buscarClientePorId(ag.clienteId);
    const servico = buscarServicoPorId(ag.servicoId);
    const profissional = ag.profissionalId ? buscarProfissionalPorId(ag.profissionalId) : null;
    
    return {
      ...ag,
      cliente,
      servico,
      profissional
    };
  });
  
  res.render('dashboard/index', {
    titulo: 'Dashboard',
    agendamentosHoje: agendamentos
  });
});

module.exports = router;
