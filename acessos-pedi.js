// Cadastro com aprovação e matriz de acessos — só PEDI (Lote 3, v41).
// Referência: identidade aprovada da Ártemis (Paleta B, Ardena, tokens
// --pd-*); nenhum padrão novo. Na Silvestre este arquivo não faz nada.
(function () {
  if (window.ARTEMIS_INSTANCIA !== 'pedi') return;
  const API = window.ARTEMIS_API || '';
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  async function chamar(caminho, opcoes) {
    const r = await fetch(API + caminho, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-artemis-cliente': '1' },
      ...(opcoes || {}),
    });
    let j = {};
    try { j = await r.json(); } catch (e) { /* resposta sem corpo */ }
    return { ok: r.ok && j.ok !== false, status: r.status, j };
  }
  const PERFIS = [['operacional', 'Operacional'], ['veterinaria', 'Veterinária'],
    ['supervisao', 'Supervisão'], ['adm', 'ADM']];
  const TIPOS = { funcionario: 'Funcionário', voluntario: 'Voluntário', eso: 'ESO',
    extracurricular: 'Extracurricular', estagiario: 'Estagiário', outro: 'Outro' };

  // ---------- Criar conta na tela de login ----------
  function montarCadastro() {
    const formLogin = document.getElementById('form-login');
    if (!formLogin || document.getElementById('btn-criar-conta')) return;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'btn-criar-conta'; btn.className = 'ac-link';
    btn.textContent = 'Criar conta';
    btn.addEventListener('click', mostrarCadastro);
    formLogin.appendChild(btn);
    const form = document.createElement('form');
    form.id = 'form-cadastro'; form.className = 'hidden'; form.method = 'post'; form.action = './';
    form.innerHTML = `
      <p class="ac-texto">Preencha só o necessário. A conta fica aguardando
      aprovação da administração do parque; sem e-mail configurado, você
      descobre a aprovação ao tentar entrar.</p>
      <label class="ac-rotulo" for="cad_nome">Nome completo</label>
      <input id="cad_nome" name="name" autocomplete="name" required class="input-modern w-full p-4 mb-1 rounded-2xl text-base">
      <p class="ac-erro hidden" id="erro-nome" role="alert"></p>
      <label class="ac-rotulo" for="cad_email">E-mail</label>
      <input id="cad_email" name="email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" required class="input-modern w-full p-4 mb-1 rounded-2xl text-base">
      <p class="ac-erro hidden" id="erro-email" role="alert"></p>
      <label class="ac-rotulo" for="cad_telefone">Telefone</label>
      <input id="cad_telefone" name="tel" type="tel" autocomplete="tel" required class="input-modern w-full p-4 mb-1 rounded-2xl text-base">
      <p class="ac-erro hidden" id="erro-telefone" role="alert"></p>
      <label class="ac-rotulo" for="cad_tipo">Tipo de vínculo</label>
      <select id="cad_tipo" required class="input-modern w-full p-4 mb-1 rounded-2xl text-base">
        <option value="">Escolha…</option>
        ${Object.entries(TIPOS).map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}
      </select>
      <p class="ac-erro hidden" id="erro-tipo_vinculo" role="alert"></p>
      <label class="ac-rotulo" for="cad_senha">Senha (mínimo 8 caracteres)</label>
      <input id="cad_senha" name="new-password" type="password" autocomplete="new-password" minlength="8" required class="input-modern w-full p-4 mb-1 rounded-2xl text-base">
      <p class="ac-erro hidden" id="erro-senha" role="alert"></p>
      <button type="submit" id="btn-enviar-cadastro" class="ac-primario">Enviar cadastro</button>
      <div id="cadastro-msg" role="status" class="hidden ac-msg"></div>
      <button type="button" id="btn-voltar-login-cadastro" class="ac-link">Voltar ao login</button>`;
    formLogin.after(form);
    form.addEventListener('submit', enviarCadastro);
    document.getElementById('btn-voltar-login-cadastro').addEventListener('click', voltarLoginCadastro);
  }
  function mostrarCadastro() {
    document.getElementById('form-login').classList.add('hidden');
    const rec = document.getElementById('form-recuperacao');
    if (rec) rec.classList.add('hidden');
    document.getElementById('form-cadastro').classList.remove('hidden');
    document.getElementById('cad_nome').focus();
  }
  function voltarLoginCadastro() {
    document.getElementById('form-cadastro').classList.add('hidden');
    document.getElementById('form-login').classList.remove('hidden');
    document.getElementById('login_email').focus();
  }
  async function enviarCadastro(ev) {
    ev.preventDefault();
    ['nome', 'email', 'telefone', 'tipo_vinculo', 'senha'].forEach((c) => {
      const e = document.getElementById(`erro-${c}`);
      if (e) { e.classList.add('hidden'); e.textContent = ''; }
    });
    const msg = document.getElementById('cadastro-msg');
    msg.classList.add('hidden');
    const btn = document.getElementById('btn-enviar-cadastro');
    btn.disabled = true;
    try {
      const { ok, j } = await chamar('/cadastro', {
        method: 'POST',
        body: JSON.stringify({
          nome: document.getElementById('cad_nome').value.trim(),
          email: document.getElementById('cad_email').value.trim(),
          telefone: document.getElementById('cad_telefone').value.trim(),
          tipo_vinculo: document.getElementById('cad_tipo').value,
          senha: document.getElementById('cad_senha').value,
        }),
      });
      if (!ok) {
        const alvo = j.campo && document.getElementById(`erro-${j.campo}`);
        if (alvo) { alvo.textContent = j.msg; alvo.classList.remove('hidden'); }
        else { msg.textContent = j.msg || 'Não foi possível enviar o cadastro.'; msg.classList.remove('hidden'); }
        return;
      }
      document.getElementById('cad_senha').value = '';
      msg.textContent = j.msg;
      msg.classList.remove('hidden');
    } catch (e) {
      msg.textContent = 'Erro de conexão com o servidor.';
      msg.classList.remove('hidden');
    } finally { btn.disabled = false; }
  }

  // ---------- Aviso de espera (conta pendente) ----------
  window.mostrarAguardandoAprovacao = function (usuario) {
    const login = document.getElementById('tela-login');
    if (login) { login.classList.add('hidden'); login.classList.remove('flex'); }
    const sistema = document.getElementById('sistema-principal');
    if (sistema) { sistema.classList.add('hidden'); sistema.classList.remove('flex'); }
    let tela = document.getElementById('tela-aguardando');
    if (!tela) {
      tela = document.createElement('div');
      tela.id = 'tela-aguardando';
      tela.innerHTML = `<div class="ac-espera" role="status">
        <h1>Aguardando aprovação</h1>
        <p id="aguardando-texto"></p>
        <p>Sua conta ainda não tem acesso a nenhuma tela ou dado do parque.
        Quando a administração aprovar, entre de novo com seu e-mail e senha.</p>
        <button type="button" id="btn-sair-aguardando" class="ac-primario">Sair</button>
      </div>`;
      document.body.appendChild(tela);
      document.getElementById('btn-sair-aguardando').addEventListener('click', async () => {
        try { await chamar('/logout', { method: 'POST', body: '{}' }); } catch (e) { /* sai mesmo assim */ }
        location.reload();
      });
    }
    document.getElementById('aguardando-texto').textContent =
      `${usuario && usuario.nome ? `${usuario.nome}, seu` : 'Seu'} cadastro foi recebido e aguarda aprovação.`;
    tela.classList.remove('hidden');
    document.getElementById('btn-sair-aguardando').focus();
  };

  // ---------- Painel do ADM: fila, matriz e histórico ----------
  let setores = [];
  function opcoesPerfil(atual) {
    return PERFIS.map(([v, n]) => `<option value="${v}"${v === atual ? ' selected' : ''}>${n}</option>`).join('');
  }
  function opcoesSetor(atual) {
    return '<option value="">Sem setor</option>' + setores.map((s) =>
      `<option value="${s.id}"${String(s.id) === String(atual || '') ? ' selected' : ''}>${esc(s.nome)}</option>`).join('');
  }
  function htmlMatriz(prefixo, dados) {
    const linhas = dados.areas.map((a) => {
      const excecao = dados.excecoes.includes(a.id);
      return `<div class="ac-matriz-linha">
        <label for="${prefixo}-${a.id}">${esc(a.nome)}${excecao ? ' <span class="ac-excecao">exceção</span>' : ''}</label>
        <select id="${prefixo}-${a.id}" data-area="${a.id}" class="ac-select">
          ${dados.niveis.map((n, i) => `<option value="${i}"${dados.matriz[a.id] === i ? ' selected' : ''}>${esc(n)}</option>`).join('')}
        </select>
      </div>`;
    }).join('');
    return `<div class="ac-matriz" role="group" aria-label="Matriz de acessos por área">${linhas}
      <p class="ac-texto">Ficha clínica fora da matriz, travada por perfil:
      ${dados.ficha_clinica.ve ? 'vê' : 'não vê'}${dados.ficha_clinica.prescreve ? ' e prescreve' : ''}.
      Só veterinária, supervisão e ADM veem; só veterinária e ADM prescrevem.</p></div>`;
  }
  function lerMatriz(prefixo, dados) {
    const m = {};
    dados.areas.forEach((a) => {
      m[a.id] = Number(document.getElementById(`${prefixo}-${a.id}`).value);
    });
    return m;
  }
  async function carregarPainel() {
    const painel = document.getElementById('painel-aprovacao-pedi');
    if (!painel) return;
    const [ru, rs] = await Promise.all([chamar('/usuarios'), chamar('/setores')]);
    if (!ru.ok) { painel.innerHTML = '<p class="ac-texto">Não foi possível carregar a fila de aprovação.</p>'; return; }
    setores = rs.ok ? (rs.j.setores || []) : [];
    const usuarios = ru.j.usuarios || [];
    const pendentes = usuarios.filter((u) => u.status_conta === 'pendente');
    const demais = usuarios.filter((u) => u.status_conta !== 'pendente');
    painel.innerHTML = `
      <h3 class="ac-titulo">Cadastro com aprovação</h3>
      <p class="ac-texto">Conta nova começa sem acesso nenhum. Aprove escolhendo
      perfil, setor e matriz, ou recuse com motivo. Recusados ficam guardados
      até o parque decidir o prazo.</p>
      <h4 class="ac-subtitulo">Aguardando aprovação (${pendentes.length})</h4>
      <div id="fila-pendentes">${pendentes.length ? '' : '<p class="ac-texto">Ninguém aguardando.</p>'}</div>
      <h4 class="ac-subtitulo">Matriz de acessos de quem já tem conta</h4>
      <label class="ac-rotulo" for="matriz-usuario">Pessoa</label>
      <select id="matriz-usuario" class="ac-select ac-largo">
        <option value="">Escolha…</option>
        ${demais.map((u) => `<option value="${u.id}">${esc(u.nome)} — ${esc(u.status_conta || 'aprovada')}</option>`).join('')}
      </select>
      <div id="matriz-detalhe"></div>`;
    const fila = document.getElementById('fila-pendentes');
    for (const u of pendentes) {
      const card = document.createElement('div');
      card.className = 'ac-card';
      card.innerHTML = `<p><strong>${esc(u.nome)}</strong> · ${esc(u.email)} ·
        ${esc(u.telefone || 'sem telefone')} · ${esc(TIPOS[u.tipo_vinculo] || u.tipo_vinculo || '')}</p>
        <div class="ac-grade">
          <div><label class="ac-rotulo" for="pend-perfil-${u.id}">Perfil</label>
          <select id="pend-perfil-${u.id}" class="ac-select ac-largo">${opcoesPerfil('operacional')}</select></div>
          <div><label class="ac-rotulo" for="pend-setor-${u.id}">Setor</label>
          <select id="pend-setor-${u.id}" class="ac-select ac-largo">${opcoesSetor(null)}</select></div>
        </div>
        <div id="pend-matriz-${u.id}"><p class="ac-texto">Carregando matriz…</p></div>
        <label class="ac-rotulo" for="pend-motivo-${u.id}">Motivo (obrigatório para recusar)</label>
        <input id="pend-motivo-${u.id}" class="ac-select ac-largo" type="text">
        <p class="ac-erro hidden" id="pend-erro-${u.id}" role="alert"></p>
        <div class="ac-acoes">
          <button type="button" class="ac-primario ac-auto" id="pend-aprovar-${u.id}">Aprovar</button>
          <button type="button" class="ac-secundario" id="pend-recusar-${u.id}">Recusar</button>
        </div>`;
      fila.appendChild(card);
      const dados = await montarMatrizPendente(u);
      document.getElementById(`pend-aprovar-${u.id}`).addEventListener('click', () => decidir(u, true, dados));
      document.getElementById(`pend-recusar-${u.id}`).addEventListener('click', () => decidir(u, false, dados));
      const recarregar = () => montarMatrizPendente(u);
      document.getElementById(`pend-perfil-${u.id}`).addEventListener('change', recarregar);
      document.getElementById(`pend-setor-${u.id}`).addEventListener('change', recarregar);
    }
    document.getElementById('matriz-usuario').addEventListener('change', (ev) => {
      if (ev.target.value) montarMatrizExistente(Number(ev.target.value));
    });
  }
  async function dadosAcessos(id) {
    const { ok, j } = await chamar(`/usuarios/${id}/acessos`);
    return ok ? j : null;
  }
  // Modelo por perfil+setor recalculado no servidor ao aprovar; aqui a
  // matriz exibida parte do modelo atual e o ADM ajusta antes de aprovar.
  async function montarMatrizPendente(u) {
    const dados = await dadosAcessos(u.id);
    const alvo = document.getElementById(`pend-matriz-${u.id}`);
    if (!dados || !alvo) return dados;
    const perfil = document.getElementById(`pend-perfil-${u.id}`).value;
    // Recalcula o modelo localmente igual ao servidor (perfil/setor).
    const setorSel = document.getElementById(`pend-setor-${u.id}`);
    const setorNome = setorSel.options[setorSel.selectedIndex]?.textContent || '';
    dados.matriz = modeloLocal(perfil, setorNome);
    dados.excecoes = [];
    alvo.innerHTML = htmlMatriz(`pend-${u.id}`, dados);
    return dados;
  }
  function modeloLocal(perfil, setorNome) {
    const areaSetor = { CEA: 'cea', Bilheteria: 'adm', Marketing: 'adm', Tratadores: 'dvb',
      DVB: 'dvb', DNA: 'dna', DUC: 'duc', Saneamento: 'duc', Almoxarifado: 'adm',
      'Manutenção': 'adm', 'Administração': 'adm', 'Segurança': 'adm', ADM: 'adm' };
    const chave = Object.keys(areaSetor).find((k) => setorNome.startsWith(k));
    const m = {};
    ['painel', 'cea', 'dvb', 'dna', 'duc', 'adm'].forEach((a) => {
      if (perfil === 'adm' || perfil === 'supervisao') m[a] = 3;
      else if (perfil === 'veterinaria') m[a] = ['dvb', 'dna'].includes(a) ? 2 : 1;
      else m[a] = areaSetor[chave] === a ? 2 : 1;
    });
    return m;
  }
  async function decidir(u, aprovar, dados) {
    const erro = document.getElementById(`pend-erro-${u.id}`);
    erro.classList.add('hidden');
    const motivo = document.getElementById(`pend-motivo-${u.id}`).value.trim();
    if (!aprovar && !motivo) {
      erro.textContent = 'Informe o motivo da recusa.';
      erro.classList.remove('hidden');
      document.getElementById(`pend-motivo-${u.id}`).focus();
      return;
    }
    const corpo = aprovar ? {
      perfil: document.getElementById(`pend-perfil-${u.id}`).value,
      setor_id: document.getElementById(`pend-setor-${u.id}`).value
        ? Number(document.getElementById(`pend-setor-${u.id}`).value) : null,
      acessos: dados ? lerMatriz(`pend-${u.id}`, dados) : undefined,
      motivo: motivo || undefined,
    } : { motivo };
    const { ok, j } = await chamar(`/usuarios/${u.id}/${aprovar ? 'aprovar' : 'recusar'}`,
      { method: 'POST', body: JSON.stringify(corpo) });
    if (!ok) {
      erro.textContent = j.msg || 'Não foi possível concluir.';
      erro.classList.remove('hidden');
      return;
    }
    if (window.showToast) showToast(aprovar ? 'Conta aprovada.' : 'Cadastro recusado.');
    await carregarPainel();
    if (window.carregarUsuarios) carregarUsuarios();
  }
  async function montarMatrizExistente(id) {
    const alvo = document.getElementById('matriz-detalhe');
    const dados = await dadosAcessos(id);
    if (!dados) { alvo.innerHTML = '<p class="ac-texto">Não foi possível carregar a matriz.</p>'; return; }
    const u = dados.usuario;
    alvo.innerHTML = `
      <div class="ac-grade">
        <div><label class="ac-rotulo" for="mat-perfil">Perfil</label>
        <select id="mat-perfil" class="ac-select ac-largo">${opcoesPerfil(u.perfil)}</select></div>
        <div><label class="ac-rotulo" for="mat-setor">Setor</label>
        <select id="mat-setor" class="ac-select ac-largo">${opcoesSetor(u.setor_id)}</select></div>
        <div><label class="ac-rotulo" for="mat-status">Situação</label>
        <select id="mat-status" class="ac-select ac-largo">
          ${[['aprovada', 'Aprovada'], ['suspensa', 'Suspensa'], ['desativada', 'Desativada']]
            .map(([v, n]) => `<option value="${v}"${u.status_conta === v ? ' selected' : ''}>${n}</option>`).join('')}
        </select></div>
      </div>
      ${htmlMatriz('mat', dados)}
      <label class="ac-rotulo" for="mat-motivo">Motivo da mudança</label>
      <input id="mat-motivo" class="ac-select ac-largo" type="text">
      <p class="ac-erro hidden" id="mat-erro" role="alert"></p>
      <div class="ac-acoes"><button type="button" class="ac-primario ac-auto" id="mat-salvar">Salvar acessos</button></div>
      <h4 class="ac-subtitulo">Histórico</h4>
      ${dados.historico.length ? `<ul class="ac-historico">${dados.historico.map((h) => `<li>
        ${esc(new Date(h.criado_em).toLocaleString('pt-BR'))} — ${esc(h.acao)}
        por ${esc(h.autor_nome || '—')}${h.motivo ? ` · motivo: ${esc(h.motivo)}` : ''}
        ${h.detalhe ? `<br><span class="ac-texto">${esc(typeof h.detalhe === 'string' ? h.detalhe : JSON.stringify(h.detalhe))}</span>` : ''}
      </li>`).join('')}</ul>` : '<p class="ac-texto">Sem mudanças registradas.</p>'}`;
    document.getElementById('mat-salvar').addEventListener('click', async () => {
      const erro = document.getElementById('mat-erro');
      erro.classList.add('hidden');
      const { ok, j } = await chamar(`/usuarios/${id}/acessos`, {
        method: 'PUT',
        body: JSON.stringify({
          perfil: document.getElementById('mat-perfil').value,
          setor_id: document.getElementById('mat-setor').value
            ? Number(document.getElementById('mat-setor').value) : null,
          status_conta: document.getElementById('mat-status').value,
          acessos: lerMatriz('mat', dados),
          motivo: document.getElementById('mat-motivo').value.trim() || undefined,
        }),
      });
      if (!ok) {
        erro.textContent = j.msg || 'Não foi possível salvar.';
        erro.classList.remove('hidden');
        return;
      }
      if (window.showToast) showToast('Acessos atualizados. Vale na hora.');
      await carregarPainel();
      document.getElementById('matriz-usuario').value = String(id);
      await montarMatrizExistente(id);
    });
  }
  function montarPainel() {
    const tab = document.getElementById('tab-usuarios');
    if (!tab || document.getElementById('painel-aprovacao-pedi')) return;
    const painel = document.createElement('section');
    painel.id = 'painel-aprovacao-pedi';
    painel.className = 'ac-painel';
    painel.setAttribute('aria-label', 'Cadastro com aprovação e matriz de acessos');
    tab.prepend(painel);
    carregarPainel();
  }
  // Recarrega a fila sempre que a tela de Acessos abre.
  const observer = new MutationObserver(() => {
    const tab = document.getElementById('tab-usuarios');
    if (tab && tab.offsetParent !== null && document.getElementById('painel-aprovacao-pedi')) {
      if (!montarPainel._carregando) {
        montarPainel._carregando = true;
        carregarPainel().finally(() => { montarPainel._carregando = false; });
      }
    }
  });
  document.addEventListener('DOMContentLoaded', () => {
    montarCadastro();
    montarPainel();
    const tab = document.getElementById('tab-usuarios');
    if (tab) observer.observe(tab, { attributes: true, attributeFilter: ['style', 'class'] });
  });
  if (document.readyState !== 'loading') { montarCadastro(); montarPainel(); }
  window.carregarPainelAprovacaoPedi = carregarPainel;
})();
