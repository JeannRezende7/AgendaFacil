const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { verificarAutenticacao } = require('../middleware/auth');
const { atualizarLoja } = require('../database/db');

router.use(verificarAutenticacao);

// Página de configurações
router.get('/', (req, res) => {
  res.render('configuracoes/index', {
    titulo: 'Configurações',
    sucesso: req.query.sucesso || null,
    erro: req.query.erro || null
  });
});

// Atualizar informações da loja
router.post('/loja', (req, res) => {
  const lojaId = req.session.loja.id;
  const { nome, telefone, logo, corPrimaria, corSecundaria } = req.body;
  
  try {
    const lojaAtualizada = atualizarLoja(lojaId, {
      nome,
      telefone,
      logo: logo || null,
      corPrimaria: corPrimaria || '#4F46E5',
      corSecundaria: corSecundaria || '#10B981'
    });
    
    // Atualizar sessão
    req.session.loja = lojaAtualizada;
    
    res.redirect('/configuracoes?sucesso=Informações atualizadas com sucesso');
  } catch (error) {
    console.error('Erro ao atualizar loja:', error);
    res.redirect('/configuracoes?erro=Erro ao atualizar informações');
  }
});

// Atualizar horários de funcionamento
router.post('/horarios', (req, res) => {
  const lojaId = req.session.loja.id;
  const { 
    horarioAbertura, 
    horarioFechamento, 
    intervaloAtendimento,
    tempoBuffer,
    diasFuncionamento 
  } = req.body;
  
  try {
    // Converter diasFuncionamento para array de números
    let diasArray = [];
    if (Array.isArray(diasFuncionamento)) {
      diasArray = diasFuncionamento.map(d => parseInt(d));
    } else if (diasFuncionamento) {
      diasArray = [parseInt(diasFuncionamento)];
    }
    
    const configuracoes = {
      ...req.session.loja.configuracoes,
      horarioAbertura,
      horarioFechamento,
      intervaloAtendimento: parseInt(intervaloAtendimento),
      tempoBuffer: parseInt(tempoBuffer || 0),
      diasFuncionamento: diasArray
    };
    
    const lojaAtualizada = atualizarLoja(lojaId, { configuracoes });
    req.session.loja = lojaAtualizada;
    
    res.redirect('/configuracoes?sucesso=Horários atualizados com sucesso');
  } catch (error) {
    console.error('Erro ao atualizar horários:', error);
    res.redirect('/configuracoes?erro=Erro ao atualizar horários');
  }
});

// Atualizar campos obrigatórios do cliente
router.post('/campos-cliente', (req, res) => {
  const lojaId = req.session.loja.id;
  const { nomeObrigatorio, emailObrigatorio, telefoneObrigatorio } = req.body;
  
  try {
    const tipoCamposCliente = {
      nome: { obrigatorio: nomeObrigatorio === 'true' },
      email: { obrigatorio: emailObrigatorio === 'true' },
      telefone: { obrigatorio: telefoneObrigatorio === 'true' }
    };
    
    const lojaAtualizada = atualizarLoja(lojaId, { tipoCamposCliente });
    req.session.loja = lojaAtualizada;
    
    res.redirect('/configuracoes?sucesso=Campos atualizados com sucesso');
  } catch (error) {
    console.error('Erro ao atualizar campos:', error);
    res.redirect('/configuracoes?erro=Erro ao atualizar campos');
  }
});

// Atualizar configurações de profissionais
router.post('/profissionais', (req, res) => {
  const lojaId = req.session.loja.id;
  const { usaProfissionais } = req.body;
  
  try {
    const configuracoes = {
      ...req.session.loja.configuracoes,
      usaProfissionais: usaProfissionais === 'true'
    };
    
    const lojaAtualizada = atualizarLoja(lojaId, { configuracoes });
    req.session.loja = lojaAtualizada;
    
    res.redirect('/configuracoes?sucesso=Configuração atualizada com sucesso');
  } catch (error) {
    console.error('Erro ao atualizar configuração:', error);
    res.redirect('/configuracoes?erro=Erro ao atualizar configuração');
  }
});

// Atualizar configuração de serviços
router.post('/servicos-config', (req, res) => {
  const lojaId = req.session.loja.id;
  const { usaServicos } = req.body;
  
  try {
    const configuracoes = {
      ...req.session.loja.configuracoes,
      usaServicos: usaServicos === 'true'
    };
    
    const lojaAtualizada = atualizarLoja(lojaId, { configuracoes });
    req.session.loja = lojaAtualizada;
    
    res.redirect('/configuracoes?sucesso=Configuração de serviços atualizada');
  } catch (error) {
    console.error('Erro:', error);
    res.redirect('/configuracoes?erro=Erro ao atualizar');
  }
});

// Atualizar configuração de observações
router.post('/observacoes-config', (req, res) => {
  const lojaId = req.session.loja.id;
  const { exibirObservacoes } = req.body;
  
  try {
    const configuracoes = {
      ...req.session.loja.configuracoes,
      exibirObservacoes: exibirObservacoes === 'true'
    };
    
    const lojaAtualizada = atualizarLoja(lojaId, { configuracoes });
    req.session.loja = lojaAtualizada;
    
    res.redirect('/configuracoes?sucesso=Configuração de observações atualizada');
  } catch (error) {
    console.error('Erro:', error);
    res.redirect('/configuracoes?erro=Erro ao atualizar');
  }
});

// Adicionar campo personalizado
router.post('/campos-personalizados/adicionar', (req, res) => {
  console.log('✅ Rota POST /campos-personalizados/adicionar foi chamada');
  console.log('Body recebido:', req.body);
  
  const lojaId = req.session.loja.id;
  const { pergunta, tipo, opcoes, obrigatorio } = req.body;
  
  try {
    if (!pergunta || !tipo) {
      return res.redirect('/configuracoes?erro=Pergunta e tipo são obrigatórios');
    }
    
    const camposPersonalizados = req.session.loja.camposPersonalizados || [];
    
    const novoCampo = {
      id: uuidv4(),
      pergunta,
      tipo, // texto, numero, simNao, selecao
      opcoes: (tipo === 'selecao' && opcoes) ? opcoes.split(',').map(o => o.trim()).filter(o => o) : [],
      obrigatorio: obrigatorio === 'true'
    };
    
    console.log('✅ Novo campo criado:', novoCampo);
    
    camposPersonalizados.push(novoCampo);
    
    const lojaAtualizada = atualizarLoja(lojaId, { camposPersonalizados });
    req.session.loja = lojaAtualizada;
    
    console.log('✅ Campo adicionado com sucesso!');
    res.redirect('/configuracoes?sucesso=Campo adicionado com sucesso');
  } catch (error) {
    console.error('❌ Erro ao adicionar campo:', error);
    res.redirect('/configuracoes?erro=Erro ao adicionar campo: ' + error.message);
  }
});

// Remover campo personalizado
router.post('/campos-personalizados/remover/:id', (req, res) => {
  const lojaId = req.session.loja.id;
  const campoId = req.params.id;
  
  try {
    const camposPersonalizados = (req.session.loja.camposPersonalizados || [])
      .filter(c => c.id !== campoId);
    
    const lojaAtualizada = atualizarLoja(lojaId, { camposPersonalizados });
    req.session.loja = lojaAtualizada;
    
    res.redirect('/configuracoes?sucesso=Campo removido');
  } catch (error) {
    console.error('Erro:', error);
    res.redirect('/configuracoes?erro=Erro ao remover campo');
  }
});

module.exports = router;
