const express = require('express');
const router = express.Router();
const { verificarAutenticacao } = require('../middleware/auth');
const {
  listarAgendamentosDaLoja,
  buscarAgendamentoPorId,
  cancelarAgendamento,
  atualizarAgendamento,
  buscarClientePorId,
  buscarServicoPorId,
  buscarProfissionalPorId,
  listarServicosDaLoja,
  listarProfissionaisDaLoja
} = require('../database/db');

router.use(verificarAutenticacao);

// Listar agendamentos com filtro de data
router.get('/', (req, res) => {
  const lojaId = req.session.loja.id;
  const { data } = req.query;
  
  let dataInicio, dataFim;
  
  if (data) {
    dataInicio = new Date(data);
    dataInicio.setHours(0, 0, 0, 0);
    dataFim = new Date(dataInicio);
    dataFim.setDate(dataFim.getDate() + 1);
  } else {
    // Próximos 7 dias por padrão
    dataInicio = new Date();
    dataInicio.setHours(0, 0, 0, 0);
    dataFim = new Date(dataInicio);
    dataFim.setDate(dataFim.getDate() + 7);
  }
  
  let agendamentos = listarAgendamentosDaLoja(lojaId, dataInicio, dataFim);
  
  // Enriquecer com dados relacionados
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
  
  res.render('agendamentos/index', {
    titulo: 'Agendamentos',
    agendamentos,
    dataFiltro: data || '',
    sucesso: req.query.sucesso || null,
    erro: req.query.erro || null
  });
});

// Visualizar detalhes do agendamento
router.get('/:id', (req, res) => {
  const agendamento = buscarAgendamentoPorId(req.params.id);
  
  if (!agendamento || agendamento.lojaId !== req.session.loja.id) {
    return res.redirect('/agendamentos?erro=Agendamento não encontrado');
  }
  
  const cliente = buscarClientePorId(agendamento.clienteId);
  const servico = buscarServicoPorId(agendamento.servicoId);
  const profissional = agendamento.profissionalId 
    ? buscarProfissionalPorId(agendamento.profissionalId) 
    : null;
  
  res.render('agendamentos/detalhes', {
    titulo: 'Detalhes do Agendamento',
    agendamento: {
      ...agendamento,
      cliente,
      servico,
      profissional
    }
  });
});

// Cancelar agendamento
router.post('/:id/cancelar', (req, res) => {
  const agendamento = buscarAgendamentoPorId(req.params.id);
  
  if (!agendamento || agendamento.lojaId !== req.session.loja.id) {
    return res.redirect('/agendamentos?erro=Agendamento não encontrado');
  }
  
  try {
    cancelarAgendamento(req.params.id);
    res.redirect('/agendamentos?sucesso=Agendamento cancelado com sucesso');
  } catch (error) {
    console.error('Erro ao cancelar agendamento:', error);
    res.redirect('/agendamentos?erro=Erro ao cancelar agendamento');
  }
});

// Concluir agendamento
router.post('/:id/concluir', (req, res) => {
  const agendamento = buscarAgendamentoPorId(req.params.id);
  
  if (!agendamento || agendamento.lojaId !== req.session.loja.id) {
    return res.redirect('/agendamentos?erro=Agendamento não encontrado');
  }
  
  try {
    atualizarAgendamento(req.params.id, { status: 'concluido' });
    res.redirect('/agendamentos?sucesso=Agendamento concluído com sucesso');
  } catch (error) {
    console.error('Erro ao concluir agendamento:', error);
    res.redirect('/agendamentos?erro=Erro ao concluir agendamento');
  }
});

// Página de gestão de agenda (visualização por dia/semana)
router.get('/agenda/visualizar', (req, res) => {
  const lojaId = req.session.loja.id;
  const { data } = req.query;
  
  let dataSelecionada = data ? new Date(data) : new Date();
  dataSelecionada.setHours(0, 0, 0, 0);
  
  const dataFim = new Date(dataSelecionada);
  dataFim.setDate(dataFim.getDate() + 1);
  
  let agendamentos = listarAgendamentosDaLoja(lojaId, dataSelecionada, dataFim);
  
  // Enriquecer com dados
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
  
  const servicos = listarServicosDaLoja(lojaId);
  const profissionais = listarProfissionaisDaLoja(lojaId);
  
  res.render('agendamentos/agenda', {
    titulo: 'Agenda',
    agendamentos,
    dataSelecionada: dataSelecionada.toISOString().split('T')[0],
    servicos,
    profissionais,
    configuracoes: req.session.loja.configuracoes
  });
});

module.exports = router;
