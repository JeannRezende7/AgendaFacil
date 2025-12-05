const { v4: uuidv4 } = require('uuid');

// Banco de dados em memória
const db = {
  lojas: new Map(),
  usuarios: new Map(),
  profissionais: new Map(),
  servicos: new Map(),
  agendamentos: new Map(),
  clientes: new Map()
};

// Funções auxiliares para Lojas
const criarLoja = (dados) => {
  const id = uuidv4();
  const loja = {
    id,
    nome: dados.nome,
    email: dados.email,
    telefone: dados.telefone,
    senha: dados.senha, // Já vem hasheada do controller
    logo: dados.logo || null,
    corPrimaria: dados.corPrimaria || '#4F46E5',
    corSecundaria: dados.corSecundaria || '#10B981',
    tipoCamposCliente: dados.tipoCamposCliente || {
      nome: { obrigatorio: true },
      email: { obrigatorio: true },
      telefone: { obrigatorio: true }
    },
    configuracoes: {
      horarioAbertura: dados.horarioAbertura || '08:00',
      horarioFechamento: dados.horarioFechamento || '18:00',
      intervaloAtendimento: dados.intervaloAtendimento || 30, // minutos
      diasFuncionamento: dados.diasFuncionamento || [1, 2, 3, 4, 5, 6], // 0=dom, 6=sab
      tempoBuffer: dados.tempoBuffer || 0, // minutos entre atendimentos
      usaProfissionais: dados.usaProfissionais || false,
      usaServicos: dados.usaServicos !== undefined ? dados.usaServicos : true, // se false, é reserva livre
      exibirObservacoes: dados.exibirObservacoes !== undefined ? dados.exibirObservacoes : true, // mostrar campo observações
      tipoNegocio: dados.tipoNegocio || 'servico' // servico ou reserva
    },
    camposPersonalizados: dados.camposPersonalizados || [], // Array de campos customizados
    criadoEm: new Date(),
    ativo: true
  };
  
  db.lojas.set(id, loja);
  return loja;
};

const buscarLojaPorEmail = (email) => {
  return Array.from(db.lojas.values()).find(loja => loja.email === email);
};

const buscarLojaPorId = (id) => {
  return db.lojas.get(id);
};

const atualizarLoja = (id, dados) => {
  const loja = db.lojas.get(id);
  if (!loja) return null;
  
  const lojaAtualizada = { ...loja, ...dados, id, atualizadoEm: new Date() };
  db.lojas.set(id, lojaAtualizada);
  return lojaAtualizada;
};

// Funções para Profissionais
const criarProfissional = (lojaId, dados) => {
  const id = uuidv4();
  const profissional = {
    id,
    lojaId,
    nome: dados.nome,
    especialidade: dados.especialidade || '',
    ativo: true,
    criadoEm: new Date()
  };
  
  db.profissionais.set(id, profissional);
  return profissional;
};

const listarProfissionaisDaLoja = (lojaId) => {
  return Array.from(db.profissionais.values())
    .filter(p => p.lojaId === lojaId && p.ativo);
};

const buscarProfissionalPorId = (id) => {
  return db.profissionais.get(id);
};

const atualizarProfissional = (id, dados) => {
  const profissional = db.profissionais.get(id);
  if (!profissional) return null;
  
  const profissionalAtualizado = { ...profissional, ...dados, id };
  db.profissionais.set(id, profissionalAtualizado);
  return profissionalAtualizado;
};

const deletarProfissional = (id) => {
  const profissional = db.profissionais.get(id);
  if (!profissional) return false;
  
  profissional.ativo = false;
  db.profissionais.set(id, profissional);
  return true;
};

// Funções para Serviços
const criarServico = (lojaId, dados) => {
  const id = uuidv4();
  const servico = {
    id,
    lojaId,
    nome: dados.nome,
    descricao: dados.descricao || '',
    duracao: dados.duracao, // em minutos
    preco: dados.preco,
    ativo: true,
    criadoEm: new Date()
  };
  
  db.servicos.set(id, servico);
  return servico;
};

const listarServicosDaLoja = (lojaId) => {
  return Array.from(db.servicos.values())
    .filter(s => s.lojaId === lojaId && s.ativo);
};

const buscarServicoPorId = (id) => {
  return db.servicos.get(id);
};

const atualizarServico = (id, dados) => {
  const servico = db.servicos.get(id);
  if (!servico) return null;
  
  const servicoAtualizado = { ...servico, ...dados, id };
  db.servicos.set(id, servicoAtualizado);
  return servicoAtualizado;
};

const deletarServico = (id) => {
  const servico = db.servicos.get(id);
  if (!servico) return false;
  
  servico.ativo = false;
  db.servicos.set(id, servico);
  return true;
};

// Funções para Clientes
const criarOuAtualizarCliente = (lojaId, dados) => {
  // Busca cliente existente pelo telefone na mesma loja
  const clienteExistente = Array.from(db.clientes.values())
    .find(c => c.lojaId === lojaId && c.telefone === dados.telefone);
  
  if (clienteExistente) {
    return atualizarCliente(clienteExistente.id, dados);
  }
  
  const id = uuidv4();
  const cliente = {
    id,
    lojaId,
    nome: dados.nome,
    email: dados.email || '',
    telefone: dados.telefone,
    anotacoes: dados.anotacoes || '',
    criadoEm: new Date()
  };
  
  db.clientes.set(id, cliente);
  return cliente;
};

const atualizarCliente = (id, dados) => {
  const cliente = db.clientes.get(id);
  if (!cliente) return null;
  
  const clienteAtualizado = { ...cliente, ...dados, id };
  db.clientes.set(id, clienteAtualizado);
  return clienteAtualizado;
};

const buscarClientePorId = (id) => {
  return db.clientes.get(id);
};

const listarClientesDaLoja = (lojaId) => {
  return Array.from(db.clientes.values())
    .filter(c => c.lojaId === lojaId);
};

// Funções para Agendamentos
const criarAgendamento = (lojaId, dados) => {
  const id = uuidv4();
  const agendamento = {
    id,
    lojaId,
    clienteId: dados.clienteId,
    servicoId: dados.servicoId,
    profissionalId: dados.profissionalId || null,
    dataHora: new Date(dados.dataHora),
    status: 'confirmado', // confirmado, cancelado, concluido
    camposPersonalizados: dados.camposPersonalizados || {},
    observacoes: dados.observacoes || '',
    criadoEm: new Date()
  };
  
  db.agendamentos.set(id, agendamento);
  return agendamento;
};

const listarAgendamentosDaLoja = (lojaId, dataInicio, dataFim) => {
  let agendamentos = Array.from(db.agendamentos.values())
    .filter(a => a.lojaId === lojaId && a.status !== 'cancelado');
  
  if (dataInicio) {
    agendamentos = agendamentos.filter(a => a.dataHora >= new Date(dataInicio));
  }
  
  if (dataFim) {
    agendamentos = agendamentos.filter(a => a.dataHora <= new Date(dataFim));
  }
  
  return agendamentos.sort((a, b) => a.dataHora - b.dataHora);
};

const buscarAgendamentoPorId = (id) => {
  return db.agendamentos.get(id);
};

const atualizarAgendamento = (id, dados) => {
  const agendamento = db.agendamentos.get(id);
  if (!agendamento) return null;
  
  const agendamentoAtualizado = { ...agendamento, ...dados, id };
  db.agendamentos.set(id, agendamentoAtualizado);
  return agendamentoAtualizado;
};

const cancelarAgendamento = (id) => {
  const agendamento = db.agendamentos.get(id);
  if (!agendamento) return false;
  
  agendamento.status = 'cancelado';
  agendamento.canceladoEm = new Date();
  db.agendamentos.set(id, agendamento);
  return true;
};

// Verificar disponibilidade de horário
const verificarDisponibilidade = (lojaId, dataHora, duracaoMinutos, profissionalId = null, agendamentoIdIgnorar = null) => {
  const dataHoraInicio = new Date(dataHora);
  const dataHoraFim = new Date(dataHoraInicio.getTime() + duracaoMinutos * 60000);
  
  const agendamentosConflitantes = Array.from(db.agendamentos.values())
    .filter(a => {
      if (a.lojaId !== lojaId) return false;
      if (a.status === 'cancelado') return false;
      if (agendamentoIdIgnorar && a.id === agendamentoIdIgnorar) return false;
      if (profissionalId && a.profissionalId !== profissionalId) return false;
      
      const servico = db.servicos.get(a.servicoId);
      if (!servico) return false;
      
      const agendamentoInicio = new Date(a.dataHora);
      const agendamentoFim = new Date(agendamentoInicio.getTime() + servico.duracao * 60000);
      
      // Verifica sobreposição de horários
      return (dataHoraInicio < agendamentoFim && dataHoraFim > agendamentoInicio);
    });
  
  return agendamentosConflitantes.length === 0;
};

module.exports = {
  db,
  // Lojas
  criarLoja,
  buscarLojaPorEmail,
  buscarLojaPorId,
  atualizarLoja,
  // Profissionais
  criarProfissional,
  listarProfissionaisDaLoja,
  buscarProfissionalPorId,
  atualizarProfissional,
  deletarProfissional,
  // Serviços
  criarServico,
  listarServicosDaLoja,
  buscarServicoPorId,
  atualizarServico,
  deletarServico,
  // Clientes
  criarOuAtualizarCliente,
  buscarClientePorId,
  listarClientesDaLoja,
  atualizarCliente,
  // Agendamentos
  criarAgendamento,
  listarAgendamentosDaLoja,
  buscarAgendamentoPorId,
  atualizarAgendamento,
  cancelarAgendamento,
  verificarDisponibilidade
};
