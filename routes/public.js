const express = require('express');
const router = express.Router();
const {
  buscarLojaPorId,
  listarServicosDaLoja,
  listarProfissionaisDaLoja,
  criarAgendamento,
  criarOuAtualizarCliente,
  verificarDisponibilidade,
  buscarServicoPorId,
  buscarProfissionalPorId
} = require('../database/db');

// Página de agendamento público
router.get('/agendar/:lojaId', (req, res) => {
  const loja = buscarLojaPorId(req.params.lojaId);
  
  if (!loja || !loja.ativo) {
    return res.status(404).render('404', { 
      titulo: 'Loja não encontrada',
      mensagem: 'Esta loja não está disponível para agendamentos no momento.'
    });
  }
  
  const servicos = listarServicosDaLoja(loja.id);
  const profissionais = loja.configuracoes.usaProfissionais 
    ? listarProfissionaisDaLoja(loja.id) 
    : [];
  
  res.render('public/agendar', {
    titulo: `Agendar - ${loja.nome}`,
    loja,
    servicos,
    profissionais,
    erro: null,
    sucesso: null
  });
});

// API para buscar horários disponíveis
router.get('/api/horarios-disponiveis/:lojaId', (req, res) => {
  const { data, servicoId, profissionalId } = req.query;
  
  if (!data) {
    return res.status(400).json({ erro: 'Data é obrigatória' });
  }
  
  const loja = buscarLojaPorId(req.params.lojaId);
  
  if (!loja) {
    return res.status(404).json({ erro: 'Loja não encontrada' });
  }
  
  // Determinar duração
  let duracao = loja.configuracoes.intervaloAtendimento || 30;
  
  if (loja.configuracoes.usaServicos !== false && servicoId && servicoId !== 'reserva-livre') {
    const servico = buscarServicoPorId(servicoId);
    if (!servico) {
      return res.status(404).json({ erro: 'Serviço não encontrado' });
    }
    duracao = servico.duracao;
  }
  
  const dataSelecionada = new Date(data);
  const diaSemana = dataSelecionada.getDay();
  
  console.log('🔍 Debug de horários:');
  console.log('Data selecionada:', data);
  console.log('Dia da semana:', diaSemana, ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'][diaSemana]);
  console.log('Dias de funcionamento:', loja.configuracoes.diasFuncionamento);
  console.log('Funciona neste dia?', loja.configuracoes.diasFuncionamento.includes(diaSemana));
  
  // Verificar se a loja funciona neste dia
  if (!loja.configuracoes.diasFuncionamento.includes(diaSemana)) {
    console.log('❌ Loja não funciona neste dia');
    return res.json({ horarios: [] });
  }
  
  // Gerar horários disponíveis
  const horarios = [];
  const [horaAbertura, minutoAbertura] = loja.configuracoes.horarioAbertura.split(':').map(Number);
  const [horaFechamento, minutoFechamento] = loja.configuracoes.horarioFechamento.split(':').map(Number);
  
  let horaAtual = horaAbertura;
  let minutoAtual = minutoAbertura;
  
  while (horaAtual < horaFechamento || (horaAtual === horaFechamento && minutoAtual < minutoFechamento)) {
    const dataHora = new Date(dataSelecionada);
    dataHora.setHours(horaAtual, minutoAtual, 0, 0);
    
    // Verificar se não é no passado (com margem de 30 minutos)
    const agora = new Date();
    const limiteMinimo = new Date(agora.getTime() + 30 * 60000); // 30 min a partir de agora
    if (dataHora > limiteMinimo) {
      // Verificar disponibilidade
      const disponivel = verificarDisponibilidade(
        loja.id,
        dataHora,
        duracao,
        profissionalId || null
      );
      
      if (disponivel) {
        const horarioFormatado = `${String(horaAtual).padStart(2, '0')}:${String(minutoAtual).padStart(2, '0')}`;
        horarios.push({
          horario: horarioFormatado,
          dataHora: dataHora.toISOString()
        });
      }
    }
    
    // Avançar para próximo horário
    minutoAtual += loja.configuracoes.intervaloAtendimento;
    if (minutoAtual >= 60) {
      horaAtual += Math.floor(minutoAtual / 60);
      minutoAtual = minutoAtual % 60;
    }
  }
  
  res.json({ horarios });
});

// Processar agendamento do cliente
router.post('/agendar/:lojaId', async (req, res) => {
  const loja = buscarLojaPorId(req.params.lojaId);
  
  if (!loja || !loja.ativo) {
    return res.status(404).render('404', { 
      titulo: 'Loja não encontrada'
    });
  }
  
  const {
    nome,
    email,
    telefone,
    servicoId,
    profissionalId,
    dataHora,
    observacoes,
    ...restoBody
  } = req.body;
  
  try {
    // Validar campos obrigatórios
    const campos = loja.tipoCamposCliente;
    
    if (campos.nome.obrigatorio && !nome) {
      throw new Error('Nome é obrigatório');
    }
    if (campos.email.obrigatorio && !email) {
      throw new Error('E-mail é obrigatório');
    }
    if (campos.telefone.obrigatorio && !telefone) {
      throw new Error('Telefone é obrigatório');
    }
    
    if (!dataHora) {
      throw new Error('Data e hora são obrigatórios');
    }
    
    // Extrair campos personalizados
    const camposPersonalizados = {};
    Object.keys(restoBody).forEach(key => {
      if (key.startsWith('campo_')) {
        camposPersonalizados[key] = restoBody[key];
      }
    });
    
    let servico = null;
    let duracaoServico = loja.configuracoes.intervaloAtendimento || 30;
    
    // Se usa serviços, validar
    if (loja.configuracoes.usaServicos !== false) {
      if (!servicoId || servicoId === 'reserva-livre') {
        throw new Error('Serviço é obrigatório');
      }
      servico = buscarServicoPorId(servicoId);
      if (!servico || servico.lojaId !== loja.id) {
        throw new Error('Serviço inválido');
      }
      duracaoServico = servico.duracao;
    }
    
    // Verificar disponibilidade
    const disponivel = verificarDisponibilidade(
      loja.id,
      new Date(dataHora),
      duracaoServico,
      profissionalId || null
    );
    
    if (!disponivel) {
      throw new Error('Este horário não está mais disponível');
    }
    
    // Criar ou atualizar cliente
    const cliente = criarOuAtualizarCliente(loja.id, {
      nome,
      email,
      telefone
    });
    
    // Criar agendamento
    const agendamento = criarAgendamento(loja.id, {
      clienteId: cliente.id,
      servicoId: servico ? servicoId : null,
      profissionalId: profissionalId || null,
      dataHora,
      observacoes,
      camposPersonalizados
    });
    
    // Buscar profissional se houver
    const profissional = profissionalId ? buscarProfissionalPorId(profissionalId) : null;
    
    res.render('public/sucesso', {
      titulo: 'Agendamento Confirmado',
      loja,
      agendamento: { ...agendamento, profissional },
      cliente,
      servico: servico || { nome: 'Reserva', preco: 0, duracao: duracaoServico }
    });
    
  } catch (error) {
    console.error('Erro ao criar agendamento:', error);
    
    const servicos = listarServicosDaLoja(loja.id);
    const profissionais = loja.configuracoes.usaProfissionais 
      ? listarProfissionaisDaLoja(loja.id) 
      : [];
    
    res.render('public/agendar', {
      titulo: `Agendar - ${loja.nome}`,
      loja,
      servicos,
      profissionais,
      erro: error.message,
      sucesso: null
    });
  }
});

module.exports = router;
