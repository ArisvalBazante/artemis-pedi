/* Ártemis — conta do usuário e controles globais: tema no topo, menu do
   usuário, Meu cadastro em abas, avisos e sino. Só apresentação e a
   gravação do próprio cadastro; permissões continuam no servidor. */
(function () {
  'use strict';
  var pedi = window.ARTEMIS_INSTANCIA === 'pedi';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto != null) n.textContent = texto;
    return n;
  }
  function ic(nome) { var i = el('i', 'fa-solid ' + nome); i.setAttribute('aria-hidden', 'true'); return i; }
  function botao(classe, icone, texto, aoClicar) {
    var b = el('button', classe);
    b.type = 'button';
    if (icone) b.appendChild(ic(icone));
    if (texto) b.appendChild(el('span', null, texto));
    if (aoClicar) b.addEventListener('click', aoClicar);
    return b;
  }
  function usuario() { try { return usuarioLogado; } catch (e) { return null; } }
  document.documentElement.classList.add('ct');

  /* ---------- Avisos: no topo, sem repetir e sem bloquear cliques ---------- */
  var caixaAvisos = $('toast-container');
  if (caixaAvisos) { caixaAvisos.className = 'ct-avisos'; caixaAvisos.setAttribute('role', 'status'); caixaAvisos.setAttribute('aria-live', 'polite'); }
  window.showToast = function (mensagem, tipo) {
    var erro = tipo === 'erro';
    var texto = String(mensagem == null ? '' : mensagem);
    // "Salvando..." e "Sincronizando..." só atrapalham: o resultado avisa.
    if (!erro && /(\.\.\.|…)$/.test(texto)) return;
    try { if (!erro && userPrefs.toasts === false) return; } catch (e) {}
    if (!caixaAvisos) return;
    Array.prototype.slice.call(caixaAvisos.children).forEach(function (n) {
      if (n.dataset.texto === texto) n.remove();
    });
    while (caixaAvisos.children.length > 1) caixaAvisos.firstChild.remove();
    var t = el('div', 'ct-aviso' + (erro ? ' erro' : ''));
    t.dataset.texto = texto;
    t.append(ic(erro ? 'fa-circle-xmark' : 'fa-circle-check'), el('span', null, texto));
    caixaAvisos.appendChild(t);
    setTimeout(function () { t.remove(); }, erro ? 5000 : 2200);
  };

  /* ---------- Tema no topo ---------- */
  function escuro() { return document.documentElement.classList.contains('dark'); }
  function definirTema(querEscuro) {
    if (querEscuro !== escuro()) window.toggleDarkMode();
    pintarTema();
  }
  function pintarTema() {
    var b = $('ct-tema');
    if (b) {
      var rotulo = escuro() ? 'Mudar para tema claro' : 'Mudar para tema escuro';
      b.firstChild.className = 'fa-solid ' + (escuro() ? 'fa-sun' : 'fa-moon');
      b.title = rotulo;
      b.setAttribute('aria-label', rotulo);
    }
    document.querySelectorAll('[data-ct-tema]').forEach(function (o) {
      o.setAttribute('aria-pressed', String((o.dataset.ctTema === 'escuro') === escuro()));
    });
  }

  /* ---------- Painéis do topo: um por vez, fecham fora e com Esc ---------- */
  function fechar(menos) {
    ['user-dropdown', 'notif-dropdown'].forEach(function (id) {
      if (id !== menos && $(id)) $(id).classList.add('hidden');
    });
  }
  function alternar(id) {
    var p = $(id);
    if (!p) return;
    fechar(id);
    p.classList.toggle('hidden');
    if (!p.classList.contains('hidden')) { if (id === 'user-dropdown') montarMenu(); else montarPendencias(); }
  }
  window.toggleDropdown = function () { alternar('user-dropdown'); };
  window.toggleNotif = function () { alternar('notif-dropdown'); };
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (e.target.closest('#user-dropdown, #notif-dropdown, [onclick*="toggleDropdown"], [onclick*="toggleNotif"]')) return;
    fechar();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });

  /* ---------- Menu do usuário ---------- */
  function ir(aba, painel) {
    fechar();
    window.showTab(aba);
    if (painel) abrirPainel(painel);
  }
  function montarMenu() {
    var menu = $('user-dropdown'), u = usuario();
    if (!menu || !u) return;
    menu.textContent = '';
    var topo = el('div', 'ct-menu-topo');
    topo.append(el('strong', null, u.nome || 'Usuário'), el('span', null, u.email || ''),
      el('em', null, (typeof nomesPerfis !== 'undefined' && nomesPerfis[u.perfil]) || 'Membro'));
    menu.appendChild(topo);
    menu.appendChild(botao('ct-item', 'fa-address-card', 'Meu cadastro', function () { ir('tab-perfil', 'dados'); }));
    menu.appendChild(botao('ct-item', 'fa-palette', 'Aparência e preferências', function () { ir('tab-perfil', 'aparencia'); }));
    if (window.ArtemisPrefs) menu.appendChild(botao('ct-item', 'fa-keyboard', 'Atalhos de teclado', function () { fechar(); window.ArtemisPrefs.ajudaTeclado(); }));
    var config = $('btn-tab-config');
    if (u.perfil === 'adm' && config && config.style.display !== 'none') {
      menu.appendChild(botao('ct-item', 'fa-gear', pedi ? 'Dados do parque' : 'Configurações', function () { ir('tab-config'); }));
    }
    menu.appendChild(el('hr'));
    menu.appendChild(botao('ct-item sair', 'fa-arrow-right-from-bracket', 'Sair', function () { window.fazerLogout(); }));
  }

  /* ---------- Sino: pendências reais dos módulos + alertas ---------- */
  function pendencias() {
    return Array.prototype.map.call(document.querySelectorAll('#sidebar-menu .sidebar-link'), function (l) {
      var selo = l.querySelector('.art-menu-badge'), nome = l.querySelector('.menu-text');
      if (!selo || selo.hidden || l.style.display === 'none' || !Number(selo.textContent)) return null;
      return { n: Number(selo.textContent), nome: nome ? nome.textContent.trim() : '', aba: l.id.replace('btn-', '') };
    }).filter(Boolean);
  }
  function montarPendencias() {
    var painel = $('notif-dropdown'), vazio = $('notif-empty');
    if (!painel) return;
    var caixa = $('ct-pendencias');
    if (!caixa) { caixa = el('div'); caixa.id = 'ct-pendencias'; painel.insertBefore(caixa, $('notif-list')); }
    caixa.textContent = '';
    var lista = pendencias();
    lista.forEach(function (p) {
      var b = botao('ct-item', null, null, function () { ir(p.aba); });
      b.append(el('span', null, p.nome), el('b', null, p.n + (p.n === 1 ? ' pendência' : ' pendências')));
      caixa.appendChild(b);
    });
    if (vazio && lista.length) vazio.classList.add('hidden');
  }
  function pontoNoSino() {
    var sino = document.querySelector('[onclick*="toggleNotif"]');
    if (sino) sino.classList.toggle('ct-tem', pendencias().length > 0);
  }

  /* ---------- Meu cadastro ---------- */
  var CAMPOS = { logradouro: 'p_logradouro', numero: 'p_numero', bairro: 'p_bairro', cidade: 'p_cidade', uf: 'p_estado',
    fator_rh: 'p_rh', alergias: 'p_alergias', emergencia_nome: 'p_emergencia_nome', emergencia_tel: 'p_emergencia_tel' };
  var BASE = { nome: 'meu_nome', cpf: 'meu_cpf', telefone: 'meu_wpp', cep: 'p_cep', sangue: 'p_sangue' };
  var paineis = {}, botoesAba = {}, abaAtual = 'dados', barraSalvar = null;

  function abrirPainel(id) {
    if (!paineis[id]) return;
    abaAtual = id;
    Object.keys(paineis).forEach(function (k) {
      paineis[k].hidden = k !== id;
      botoesAba[k].setAttribute('aria-selected', String(k === id));
    });
    barraSalvar.hidden = id === 'aparencia' || id === 'preferencias';
  }
  function campoComRotulo(input, rotulo) {
    var d = el('div', 'ct-campo');
    var l = el('label', null, rotulo);
    l.htmlFor = input.id;
    d.append(l, input);
    return d;
  }
  function grade(classe, filhos) { var g = el('div', 'ct-grade ' + (classe || '')); filhos.forEach(function (f) { g.appendChild(f); }); return g; }
  function secao(titulo, texto) {
    var s = el('section', 'ct-secao');
    s.appendChild(el('h4', null, titulo));
    if (texto) s.appendChild(el('p', 'ct-ajuda', texto));
    return s;
  }
  function chave(id, titulo, texto) {
    var linha = el('button', 'ct-chave');
    linha.type = 'button';
    linha.dataset.pref = id;
    linha.setAttribute('role', 'switch');
    var t = el('span');
    t.append(el('strong', null, titulo), el('small', null, texto));
    linha.append(t, el('span', 'ct-trilho'));
    linha.addEventListener('click', function () { window.togglePref(id); });
    return linha;
  }
  function pintarPrefs() {
    document.querySelectorAll('.ct-chave').forEach(function (c) {
      try { c.setAttribute('aria-checked', String(Boolean(userPrefs[c.dataset.pref]))); } catch (e) {}
    });
  }

  function organizarPerfil() {
    var aba = $('tab-perfil');
    if (!aba || !$('meu_nome') || aba.dataset.ct) return;
    aba.dataset.ct = '1';
    var campo = function (id) { return $(id); };
    var antigos = Array.prototype.slice.call(aba.children);
    var guardado = el('div'); guardado.hidden = true;

    // Cabeçalho com a foto e botões claros (sem área de arrastar por cima).
    var foto = $('p_foto'); foto.dataset.artUpload = '1';
    var preview = $('perfil-foto-preview');
    var cabecalho = el('div', 'ct-cartao ct-cabecalho');
    var moldura = el('div', 'ct-foto'); moldura.appendChild(preview);
    var quem = el('div', 'ct-quem'); quem.append($('perfil-nome-display'), $('perfil-cargo-display'));
    var acoes = el('div', 'ct-foto-acoes');
    acoes.append(botao('ct-btn', 'fa-camera', 'Trocar foto', function () { foto.click(); }),
      botao('ct-btn ct-leve', null, 'Remover foto', removerFoto));
    quem.appendChild(acoes);
    cabecalho.append(moldura, quem, foto);

    var barra = el('div', 'ct-abas'); barra.setAttribute('role', 'tablist');
    var corpo = el('div', 'ct-cartao ct-corpo');
    [['dados', 'Dados pessoais'], ['saude', 'Saúde e emergência'], ['senha', 'Senha'], ['aparencia', 'Aparência'], ['preferencias', 'Preferências']].forEach(function (a) {
      var b = botao('ct-aba', null, a[1], function () { abrirPainel(a[0]); });
      b.setAttribute('role', 'tab');
      barra.appendChild(b);
      botoesAba[a[0]] = b;
      paineis[a[0]] = el('div'); paineis[a[0]].setAttribute('role', 'tabpanel');
      corpo.appendChild(paineis[a[0]]);
    });

    var ident = secao('Identificação');
    ident.appendChild(grade('dois', [campoComRotulo(campo('meu_nome'), 'Nome completo'), campoComRotulo(campo('meu_email'), 'E-mail de acesso')]));
    ident.appendChild(grade('dois', [campoComRotulo(campo('meu_cpf'), 'CPF'), campoComRotulo(campo('meu_wpp'), 'WhatsApp')]));
    var end = secao('Endereço', 'Digite o CEP e o restante é preenchido.');
    end.appendChild(grade('cep', [campoComRotulo(campo('p_cep'), 'CEP'), campoComRotulo(campo('p_logradouro'), 'Rua ou avenida'), campoComRotulo(campo('p_numero'), 'Número')]));
    end.appendChild(grade('uf', [campoComRotulo(campo('p_bairro'), 'Bairro'), campoComRotulo(campo('p_cidade'), 'Cidade'), campoComRotulo(campo('p_estado'), 'UF')]));
    paineis.dados.append(ident, end);
    var saude = secao('Informações para uma emergência', 'Só você vê e altera estes dados.');
    saude.appendChild(grade('tres', [campoComRotulo(campo('p_sangue'), 'Tipo sanguíneo'), campoComRotulo(campo('p_rh'), 'Fator RH'), campoComRotulo(campo('p_alergias'), 'Alergias ou restrições')]));
    saude.appendChild(grade('dois', [campoComRotulo(campo('p_emergencia_nome'), 'Contato de emergência'), campoComRotulo(campo('p_emergencia_tel'), 'Telefone do contato')]));
    paineis.saude.appendChild(saude);
    var senha = secao('Trocar senha', 'Deixe em branco para manter a atual. Mínimo de 8 caracteres. Para trocar, confirme a senha atual.');
    var atual = el('input'); atual.type = 'password'; atual.id = 'p_senha_atual';
    atual.autocomplete = 'current-password'; atual.placeholder = 'Sua senha de hoje';
    senha.appendChild(grade('dois', [campoComRotulo(atual, 'Senha atual'), campoComRotulo(campo('p_senha1'), 'Nova senha'), campoComRotulo(campo('p_senha2'), 'Repita a nova senha')]));
    paineis.senha.appendChild(senha);

    var tema = secao('Tema');
    var op = el('div', 'ct-temas');
    [['claro', 'fa-sun', 'Claro'], ['escuro', 'fa-moon', 'Escuro']].forEach(function (t) {
      var b = botao('ct-btn', t[1], t[2], function () { if (window.ArtemisPrefs) window.ArtemisPrefs.temaEscolhido(); definirTema(t[0] === 'escuro'); });
      b.dataset.ctTema = t[0];
      op.appendChild(b);
    });
    tema.appendChild(op);
    var vaga = el('div'); vaga.id = 'ct-vaga-aparencia';
    var prefs = secao('Comportamento', 'Ficam salvas na sua conta e valem em qualquer computador.');
    prefs.appendChild(grade('dois', [
      chave('toasts', 'Avisos de confirmação', 'Mensagem rápida ao salvar. Erros sempre aparecem.'),
      chave('animacoes', 'Animações', 'Movimento nos botões e nas telas.'),
      chave('altoContraste', 'Alto contraste', 'Texto e bordas mais fortes, para usar no sol.'),
      chave('tabelas', 'Tabelas compactas', 'Cabem mais linhas na tela.')
    ]));
    paineis.aparencia.append(tema, vaga);
    paineis.preferencias.append(prefs);

    barraSalvar = el('div', 'ct-salvar');
    var salvar = $('btn-salvar-perfil');
    salvar.className = 'ct-btn ct-principal';
    salvar.removeAttribute('onclick');
    salvar.textContent = 'Salvar cadastro';
    salvar.addEventListener('click', function () { window.salvarPerfil(); });
    barraSalvar.appendChild(salvar);
    corpo.appendChild(barraSalvar);

    antigos.forEach(function (n) { guardado.appendChild(n); });
    aba.append(cabecalho, barra, corpo, guardado);
    // Paleta e barra lateral são montadas pelo design depois do login.
    var mover = function () {
      Array.prototype.slice.call(aba.children).forEach(function (n) {
        if (n.classList && n.classList.contains('art-paleta-seletor')) vaga.appendChild(n);
      });
    };
    new MutationObserver(mover).observe(aba, { childList: true });
    mover();
    abrirPainel(abaAtual);
    if (window.ArtemisPrefs) window.ArtemisPrefs.montar(paineis, { el: el, secao: secao, grade: grade, chave: chave, botao: botao, tema: tema });
    pintarPrefs();
    pintarTema();
  }

  function preencherExtras() {
    var u = usuario();
    if (!u) return;
    Object.keys(CAMPOS).forEach(function (k) { if ($(CAMPOS[k])) $(CAMPOS[k]).value = u[k] || ''; });
  }
  var preencherBase = window.preencherPerfilUI;
  window.preencherPerfilUI = function () { preencherBase.apply(this, arguments); preencherExtras(); };

  var salvando = false;
  window.salvarPerfil = function () {
    var u = usuario();
    if (!u || salvando) return Promise.resolve(false);
    var senha = $('p_senha1').value;
    if (senha !== $('p_senha2').value) { abrirPainel('senha'); window.showToast('As senhas não coincidem.', 'erro'); return Promise.resolve(false); }
    if (senha && senha.length < 8) { abrirPainel('senha'); window.showToast('A senha precisa ter pelo menos 8 caracteres.', 'erro'); return Promise.resolve(false); }
    var corpo = { email: u.email, perfil: u.perfil, senha: senha || null, senha_atual: senha ? (($('p_senha_atual') || {}).value || '') : null, foto_base64: u.foto_base64 === '' ? '' : (u.foto_base64 || null) };
    Object.keys(BASE).forEach(function (k) { corpo[k] = $(BASE[k]).value.trim(); });
    Object.keys(CAMPOS).forEach(function (k) { corpo[k] = $(CAMPOS[k]).value.trim(); });
    if (!corpo.nome) { abrirPainel('dados'); window.showToast('Informe seu nome.', 'erro'); return Promise.resolve(false); }
    salvando = true;
    return fetch((window.ARTEMIS_API || '') + '/usuarios/' + u.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.ok) { window.showToast(j.msg || 'Não foi possível salvar.', 'erro'); return false; }
        Object.keys(BASE).concat(Object.keys(CAMPOS)).forEach(function (k) { u[k] = corpo[k]; });
        if ($('p_senha_atual')) $('p_senha_atual').value = ''; $('p_senha1').value = ''; $('p_senha2').value = '';
        window.preencherPerfilUI();
        window.showToast('Cadastro salvo.');
        return true;
      })
      .catch(function () { window.showToast('Sem conexão com o servidor.', 'erro'); return false; })
      .finally(function () { salvando = false; });
  };

  // A foto é reduzida antes de enviar e só vale depois de salva.
  window.carregarFotoPerfil = function (evento) {
    var arquivo = evento.target.files[0], u = usuario();
    evento.target.value = '';
    if (!arquivo || !u) return;
    if (!/^image\//.test(arquivo.type)) { window.showToast('Escolha um arquivo de imagem.', 'erro'); return; }
    var url = URL.createObjectURL(arquivo), img = new Image();
    img.onload = function () {
      var lado = Math.min(img.width, img.height), c = document.createElement('canvas');
      c.width = c.height = 320;
      c.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 320, 320);
      URL.revokeObjectURL(url);
      u.foto_base64 = c.toDataURL('image/jpeg', 0.85);
      window.atualizarFotosUI(u.foto_base64);
      window.showToast('Foto escolhida. Clique em "Salvar cadastro" para manter.');
    };
    img.onerror = function () { URL.revokeObjectURL(url); window.showToast('Não foi possível abrir a imagem.', 'erro'); };
    img.src = url;
  };
  function removerFoto() {
    var u = usuario();
    if (!u || !u.foto_base64) { window.showToast('Não há foto para remover.', 'erro'); return; }
    u.foto_base64 = '';
    window.restaurarIniciaisUI(window.getInitials(u.nome));
    window.showToast('Foto removida. Clique em "Salvar cadastro" para manter.');
  }

  /* ---------- Preferências ---------- */
  var aplicarBase = window.aplicarPrefs;
  window.aplicarPrefs = function () {
    // "Modo foco" virou a opção de barra lateral; o botão flutuante não
    // tem destino no PEDI.
    try { userPrefs.focus = false; if (pedi) userPrefs.speedDial = false; } catch (e) {}
    aplicarBase.apply(this, arguments);
    var dial = $('speed-dial');
    if (dial && pedi) dial.style.display = 'none';
    pintarPrefs();
  };

  /* Configurações/Dados do parque: manual e rótulos têm fonte única no
     aplicarInstancia() do index.html (cartões #config-dados-card e
     #config-manual-card); aqui não se reescreve o manual. */

  function montarTopo() {
    var sino = document.querySelector('[onclick*="toggleNotif"]');
    if (!sino) return;
    var b = $('ct-tema');
    if (!b) {
      b = botao('ct-redondo', 'fa-sun', null, function () {
        if (window.ArtemisPrefs) window.ArtemisPrefs.temaEscolhido();
        definirTema(!escuro());
      });
      b.id = 'ct-tema';
    }
    // Fica sempre colado ao sino, mesmo quando o desenho reorganiza o topo.
    var caixa = sino.parentElement;
    if (caixa.previousElementSibling !== b) caixa.parentElement.insertBefore(b, caixa);
    pintarTema();
  }

  /* ---------- Telas antigas em abas, no mesmo padrão das outras ---------- */
  var filhos = function (n) { return Array.prototype.slice.call(n.children); };
  // Colunas lado a lado (cada uma com seu título) viram uma sequência só.
  function achatar(nos) {
    return nos.reduce(function (saida, n) {
      var colunas = n.tagName === 'DIV' && !n.id && n.children.length > 1
        && filhos(n).every(function (c) { return c.tagName === 'DIV' && c.querySelector(':scope > h4'); });
      return saida.concat(colunas ? filhos(n).reduce(function (a, c) { return a.concat(filhos(c)); }, []) : [n]);
    }, []);
  }
  // Cada aba começa no primeiro elemento que casa com o seu seletor.
  var TELAS = {
    manutencao: [['Ordens de serviço', 'h4'], ['Preventivas', 'h4:Preventivas'], ['Frota', 'h4:Frota']],
    saneamento: [['Nova medição', 'h4'], ['Faixas aceitáveis', 'h4:Faixas'], ['Histórico', 'h4:Histórico'], ['Relatório', 'h4:Relatório']],
    administracao: [['Ciclos PDCA', 'h4'], ['POPs', 'h4:Biblioteca'], ['Contratos', 'h4:Contratos'], ['Financeiro', 'h4:Financeiro']],
    seguranca: [['Emergência', 'h4'], ['EPI', 'h4:EPI'], ['Escalas', 'h4:Escalas'], ['Acidentes', 'h4:Acidente'], ['Pesquisas', 'h4:Pesquisa']],
    acabamento: [['Busca', 'h4'], ['Avisos e relatórios', ':#acab-notificacoes'], ['Ajuda', 'h4:Ajuda']],
    marketing: [['Demandas', 'h4:Nova demanda'], ['Calendário editorial', ':#marketing-peca-form'], ['Materiais', ':#marketing-material-form'], ['Ouvidoria e QR', ':#comunicacao-secao']]
  };
  function casa(n, regra) {
    var p = regra.split(':');
    if (!p[0]) return n.matches(p[1]) || !!n.querySelector(p[1]);
    return n.tagName === p[0].toUpperCase() && (!p[1] || n.textContent.replace(/^[^A-Za-zÀ-ú]+/, '').indexOf(p[1]) === 0);
  }
  function organizarTela(id) {
    var nome = id.replace('tab-', ''), regras = TELAS[nome], U = window.PediUI;
    if (!pedi || !regras || !U) return;
    var tab = $(id), cartao = tab && tab.querySelector(':scope > div:not(.art-page-hero)');
    if (!cartao || cartao.dataset.ctAbas) return;
    var grupos = [], i = 0;
    var nos = filhos(cartao);
    // Ouvidoria é injetada depois do login: espera por ela.
    if (nome === 'marketing' && !$('comunicacao-secao')) return;
    achatar(nos).forEach(function (n) {
      if (regras[i] && casa(n, regras[i][1])) grupos.push({ id: 'g' + i, nome: regras[i++][0], nos: [] });
      if (grupos.length) grupos[grupos.length - 1].nos.push(n);
    });
    if (grupos.length < 2) return;
    cartao.dataset.ctAbas = '1';
    var area = U.el('div', 'ct-telas');
    U.criarAbas(area, grupos);
    cartao.appendChild(area);
    // As colunas esvaziadas saem de cena.
    filhos(cartao).forEach(function (n) {
      if (n !== area && n.tagName === 'DIV' && !n.id && !n.textContent.trim() && !n.querySelector('input,select')) n.remove();
    });
    cartao.classList.add('ct-cartao-abas');
  }

  window.ArtemisTema = definirTema;
  var abrir = window.showTab;
  window.showTab = function (id) {
    fechar();
    var r = abrir.apply(this, arguments);
    montarTopo(); organizarPerfil(); organizarTela(id);
    if (id === 'tab-perfil') { pintarPrefs(); pintarTema(); }
    setTimeout(pontoNoSino, 1500);
    return r;
  };
  montarTopo();
  organizarPerfil();
  setInterval(pontoNoSino, 5000);
  setInterval(montarTopo, 1500);
})();
