/* Ártemis — preferências de cada conta: tela inicial, tamanho do texto, tema
   do aparelho, atalhos rápidos, favoritos, teclado e rascunho automático.
   Esconder ou mostrar aqui não é permissão: o acesso continua no servidor,
   e atalhos/favoritos só oferecem o que o menu da pessoa já mostra. */
(function () {
  'use strict';
  var pedi = window.ARTEMIS_INSTANCIA === 'pedi';
  var $ = function (id) { return document.getElementById(id); };
  var todos = function (s, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(s)); };
  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto != null) n.textContent = texto;
    return n;
  }
  function ic(nome) { var i = el('i', 'fa-solid ' + nome); i.setAttribute('aria-hidden', 'true'); return i; }
  function usuario() { try { return usuarioLogado; } catch (e) { return null; } }

  var PADRAO = { toasts: true, animacoes: true, altoContraste: false, tabelas: false,
    rascunho: true, temaAuto: false, teclado: true, texto: 'normal', telaInicial: '' };
  var CHAVES = Object.keys(PADRAO).concat(['atalhos', 'favoritos']);

  function pref(k) {
    try { return userPrefs[k] === undefined ? PADRAO[k] : userPrefs[k]; } catch (e) { return PADRAO[k]; }
  }

  /* ---------- Telas e ações que a pessoa enxerga ---------- */
  function telas() {
    var lista = todos('#sidebar-menu .sidebar-link[id^="btn-tab-"]').filter(function (l) {
      return l.style.display !== 'none' && !l.hidden && !l.classList.contains('hidden');
    }).map(function (l) {
      var nome = l.querySelector('.menu-text'), i = l.querySelector('i');
      return { id: l.id.replace('btn-tab-', ''), nome: (nome ? nome.textContent : l.textContent).trim(),
        icone: i ? i.className : 'fa-solid fa-circle', botao: l };
    });
    return lista.filter(function (t) { return t.id !== 'perfil'; });
  }
  function abrirTela(id) {
    var b = $('btn-tab-' + id);
    if (b) b.click(); else window.showTab('tab-' + id);
  }
  var ACOES = [
    { id: 'vender', nome: 'Vender ingresso', tela: 'bilheteria', aba: 'Vender', icone: 'fa-ticket' },
    { id: 'trato', nome: 'Registrar trato', tela: 'tratadores', icone: 'fa-bowl-food' },
    { id: 'ocorrencia', nome: 'Abrir ocorrência', tela: 'plantao', icone: 'fa-triangle-exclamation' },
    { id: 'agendamento', nome: 'Novo agendamento', tela: 'cea', icone: 'fa-calendar-plus' },
    { id: 'ordem', nome: 'Nova ordem de serviço', tela: 'manutencao', aba: 'Ordens', icone: 'fa-screwdriver-wrench' },
    { id: 'medicao', nome: 'Nova medição de água', tela: 'saneamento', aba: 'Nova medição', icone: 'fa-droplet' },
    { id: 'animal', nome: 'Ver o plantel', tela: 'plantel', icone: 'fa-feather' },
    { id: 'buscar', nome: 'Buscar no sistema', icone: 'fa-magnifying-glass' }
  ];
  function acoes() {
    var ids = telas().map(function (t) { return t.id; });
    return ACOES.filter(function (a) { return !a.tela || ids.indexOf(a.tela) !== -1; });
  }
  function atalhosEscolhidos() {
    var disponiveis = acoes(), marcados = pref('atalhos');
    if (!marcados) return disponiveis.slice(0, 4);
    return marcados.map(function (id) { return disponiveis.filter(function (a) { return a.id === id; })[0]; }).filter(Boolean);
  }
  function executar(acao) {
    fecharRapido();
    if (!acao.tela) { window.openSearch(); return; }
    abrirTela(acao.tela);
    if (!acao.aba) return;
    setTimeout(function () {
      todos('#tab-' + acao.tela + ' [role="tab"]').filter(function (b) {
        return b.textContent.trim().indexOf(acao.aba) === 0;
      }).slice(0, 1).forEach(function (b) { b.click(); });
    }, 350);
  }

  /* ---------- Botão de atalhos ---------- */
  var rapido = null;
  function fecharRapido() {
    if (!rapido) return;
    rapido.lista.hidden = true;
    rapido.botao.setAttribute('aria-expanded', 'false');
  }
  function alternarRapido() {
    if (!rapido || rapido.caixa.hidden) return;
    var abrir = rapido.lista.hidden;
    rapido.lista.hidden = !abrir;
    rapido.botao.setAttribute('aria-expanded', String(abrir));
    if (abrir && rapido.lista.firstChild) rapido.lista.firstChild.focus();
  }
  function montarRapido() {
    var sistema = $('sistema-principal');
    if (!pedi || !sistema) return;
    if (!rapido) {
      var caixa = el('div', 'ct-rapido'); caixa.id = 'ct-rapido';
      var lista = el('div', 'ct-rapido-lista'); lista.hidden = true;
      var botao = el('button', 'ct-rapido-botao'); botao.type = 'button';
      botao.setAttribute('aria-label', 'Atalhos rápidos'); botao.title = 'Atalhos rápidos (A)';
      botao.setAttribute('aria-expanded', 'false');
      botao.appendChild(ic('fa-bolt'));
      botao.addEventListener('click', alternarRapido);
      caixa.append(lista, botao);
      sistema.appendChild(caixa);
      rapido = { caixa: caixa, lista: lista, botao: botao };
    }
    var escolhidos = atalhosEscolhidos();
    var assinatura = escolhidos.map(function (a) { return a.id; }).join();
    rapido.caixa.hidden = !usuario() || !escolhidos.length;
    if (rapido.lista.dataset.assinatura === assinatura) return;
    rapido.lista.dataset.assinatura = assinatura;
    rapido.lista.textContent = '';
    escolhidos.forEach(function (a) {
      var b = el('button'); b.type = 'button';
      b.append(ic(a.icone), el('span', null, a.nome));
      b.addEventListener('click', function () { executar(a); });
      rapido.lista.appendChild(b);
    });
  }
  document.addEventListener('click', function (e) {
    if (rapido && e.target.closest && !e.target.closest('#ct-rapido')) fecharRapido();
  });

  /* ---------- Favoritos no topo do menu ---------- */
  function montarFavoritos() {
    var menu = $('sidebar-menu');
    if (!menu) return;
    var visiveis = telas();
    var favs = (pref('favoritos') || []).map(function (id) {
      return visiveis.filter(function (t) { return t.id === id; })[0];
    }).filter(Boolean);
    var assinatura = favs.map(function (f) { return f.id; }).join();
    var caixa = $('ct-favoritos');
    if (caixa && caixa.dataset.assinatura === assinatura && caixa.parentElement === menu) return marcarFavorito();
    if (caixa) caixa.remove();
    if (!favs.length) return;
    caixa = el('div'); caixa.id = 'ct-favoritos'; caixa.dataset.assinatura = assinatura;
    caixa.appendChild(el('p', 'ct-fav-titulo menu-text', 'FAVORITOS'));
    favs.forEach(function (f) {
      // Sem a classe dos itens do menu: o desenho reagrupa aqueles.
      var b = el('button', 'ct-fav'); b.type = 'button'; b.dataset.tela = f.id; b.title = f.nome;
      var i = el('i', f.icone); i.setAttribute('aria-hidden', 'true');
      b.append(i, el('span', 'menu-text', f.nome));
      b.addEventListener('click', function () { abrirTela(f.id); });
      caixa.appendChild(b);
    });
    menu.insertBefore(caixa, menu.firstChild);
    marcarFavorito();
  }
  function marcarFavorito() {
    var ativa = document.querySelector('.content.active');
    todos('.ct-fav').forEach(function (b) {
      b.setAttribute('aria-current', String(Boolean(ativa) && ativa.id === 'tab-' + b.dataset.tela));
    });
  }

  /* ---------- Texto e tema ---------- */
  function aplicarVisual() {
    var raiz = document.documentElement, t = pref('texto');
    raiz.classList.toggle('ct-texto-grande', t === 'grande');
    raiz.classList.toggle('ct-texto-maior', t === 'maior');
    seguirAparelho();
  }
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function seguirAparelho() {
    if (usuario() && pref('temaAuto') && mq && window.ArtemisTema) window.ArtemisTema(mq.matches);
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', seguirAparelho);

  /* ---------- Gravação na conta ---------- */
  var envio = null;
  function salvar() {
    clearTimeout(envio);
    envio = setTimeout(function () {
      var u = usuario();
      if (!u) return;
      var corpo = {};
      CHAVES.forEach(function (k) { var v = pref(k); if (v !== undefined) corpo[k] = v; });
      u.preferencias = corpo;
      fetch((window.ARTEMIS_API || '') + '/usuarios/' + u.id, { method: 'PUT',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ preferencias: corpo }) })
        .then(function (r) { if (!r.ok) throw new Error(); })
        .catch(function () { window.showToast('Preferência aplicada aqui, mas não foi salva na conta.', 'erro'); });
    }, 500);
  }
  function definir(k, v) {
    try { userPrefs[k] = v; localStorage.setItem(window.chaveArtemis('prefs'), JSON.stringify(userPrefs)); } catch (e) {}
    window.aplicarPrefs();
    salvar();
  }
  window.togglePref = function (k) { definir(k, !pref(k)); };

  // Cada conta começa do padrão: nada de herdar o ajuste de quem usou antes.
  var contaAtual = null;
  function carregarConta(u) {
    try {
      CHAVES.forEach(function (k) { delete userPrefs[k]; });
      Object.assign(userPrefs, PADRAO, u && u.preferencias ? u.preferencias : {});
      localStorage.setItem(window.chaveArtemis('prefs'), JSON.stringify(userPrefs));
    } catch (e) {}
    window.aplicarPrefs();
  }
  function vigiarConta() {
    var u = usuario(), id = u && u.id ? u.id : null;
    if (id !== contaAtual) {
      contaAtual = id;
      esconderAviso();
      carregarConta(u);
      if (id) entrarNaTelaInicial();
    }
    montarRapido();
    montarFavoritos();
  }
  function entrarNaTelaInicial() {
    var inicial = String(pref('telaInicial') || '').replace('tab-', '');
    var ativa = document.querySelector('.content.active');
    // Só troca se a pessoa ainda está na tela de chegada.
    if (!inicial || (ativa && ativa.id !== 'tab-dashboard')) return;
    if (telas().some(function (t) { return t.id === inicial; })) abrirTela(inicial);
  }

  /* ---------- Rascunho automático ---------- */
  var SEM_RASCUNHO = ['tab-perfil', 'tab-config', 'tab-usuarios', 'tab-acabamento', 'tab-importador'];
  var VALIDADE = 3 * 24 * 60 * 60 * 1000;
  var pendente = {}, gravacao = null;
  function chaveRascunho(aba) { return window.chaveArtemis('rascunho:' + contaAtual + ':' + aba); }
  function ler(aba) {
    try {
      var r = JSON.parse(localStorage.getItem(chaveRascunho(aba)));
      if (r && Date.now() - r.quando < VALIDADE) return r.campos;
      localStorage.removeItem(chaveRascunho(aba));
    } catch (e) {}
    return null;
  }
  function apagar(aba) { delete pendente[aba]; try { localStorage.removeItem(chaveRascunho(aba)); } catch (e) {} }
  function gravar() {
    clearTimeout(gravacao);
    Object.keys(pendente).forEach(function (aba) {
      var campos = Object.assign(ler(aba) || {}, pendente[aba]);
      Object.keys(campos).forEach(function (k) { if (campos[k] === '') delete campos[k]; });
      try {
        if (Object.keys(campos).length) localStorage.setItem(chaveRascunho(aba), JSON.stringify({ quando: Date.now(), campos: campos }));
        else localStorage.removeItem(chaveRascunho(aba));
      } catch (e) {}
    });
    pendente = {};
  }
  function anotar(e) {
    var c = e.target;
    if (!e.isTrusted || !contaAtual || !pref('rascunho') || !c || !c.id || !c.closest) return;
    if (!/^(INPUT|TEXTAREA|SELECT)$/.test(c.tagName) || /^(password|file|hidden|search|checkbox|radio|button|submit)$/.test(c.type)) return;
    var aba = c.closest('.content');
    if (!aba || SEM_RASCUNHO.indexOf(aba.id) !== -1 || /busca|filtro|pesquisa/i.test(c.id)) return;
    (pendente[aba.id] = pendente[aba.id] || {})[c.id] = c.value;
    clearTimeout(gravacao);
    gravacao = setTimeout(gravar, 700);
  }
  document.addEventListener('input', anotar, true);
  document.addEventListener('change', anotar, true);
  window.addEventListener('pagehide', gravar);
  document.addEventListener('visibilitychange', function () { if (document.hidden) gravar(); });

  // Salvou no servidor: o rascunho daquela tela já cumpriu o papel.
  var buscar = window.fetch;
  window.fetch = function (alvo, opcoes) {
    var resposta = buscar.apply(this, arguments);
    var metodo = String((opcoes && opcoes.method) || 'GET').toUpperCase();
    var ativa = document.querySelector('.content.active');
    if (metodo !== 'GET' && ativa && !/\/(login|logout|usuarios)\b/.test(String(alvo))) {
      var aba = ativa.id;
      resposta.then(function (r) {
        if (!r.ok) return;
        return r.clone().json().then(function (j) { if (j && j.ok !== false) { apagar(aba); esconderAviso(); } });
      }).catch(function () {});
    }
    return resposta;
  };

  function esconderAviso() { var a = $('ct-rascunho'); if (a) a.remove(); }
  function oferecer() {
    esconderAviso();
    var ativa = document.querySelector('.content.active');
    if (!ativa || !contaAtual || !pref('rascunho')) return;
    gravar();
    var campos = ler(ativa.id);
    if (!campos) return;
    var difere = Object.keys(campos).some(function (id) { return $(id) && $(id).value !== campos[id]; });
    if (!difere) return;
    var aviso = el('div', 'ct-rascunho'); aviso.id = 'ct-rascunho'; aviso.setAttribute('role', 'status');
    var sim = el('button', 'ct-btn ct-principal', 'Recuperar'); sim.type = 'button';
    var nao = el('button', 'ct-btn ct-leve', 'Descartar'); nao.type = 'button';
    sim.addEventListener('click', function () {
      var faltou = 0;
      Object.keys(campos).forEach(function (id) {
        var c = $(id);
        if (!c) { faltou += 1; return; }
        c.value = campos[id];
        c.dispatchEvent(new Event('input', { bubbles: true }));
        c.dispatchEvent(new Event('change', { bubbles: true }));
      });
      esconderAviso();
      window.showToast(faltou ? 'Recuperado. Alguns campos não estão mais nesta tela.' : 'Preenchimento recuperado. Confira e salve.');
    });
    nao.addEventListener('click', function () { apagar(ativa.id); esconderAviso(); });
    aviso.append(el('span', null, 'Há um preenchimento desta tela que não foi salvo.'), sim, nao);
    ativa.insertBefore(aviso, ativa.firstChild);
  }

  /* ---------- Teclado ---------- */
  var LETRAS = { dashboard: 'd', plantel: 'p', plantao: 'l', cea: 'c', bilheteria: 'b', tratadores: 't', marketing: 'm',
    dna: 'n', duc: 'u', manutencao: 'o', saneamento: 's', seguranca: 'e', almoxarifado: 'x', administracao: 'r',
    acabamento: 'f', importador: 'v', usuarios: 'q', config: 'j' };
  var esperandoG = 0, janela = null, voltarPara = null;
  function temLetra() { return telas().filter(function (t) { return LETRAS[t.id]; }); }
  function fecharAjuda() {
    if (!janela) return;
    janela.remove(); janela = null;
    if (voltarPara && voltarPara.focus) voltarPara.focus();
  }
  function ajudaTeclado() {
    if (janela) { fecharAjuda(); return; }
    voltarPara = document.activeElement;
    janela = el('div', 'ct-janela-fundo');
    var caixa = el('div', 'ct-janela'); caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-modal', 'true');
    caixa.setAttribute('aria-label', 'Atalhos de teclado');
    var topo = el('div', 'ct-janela-topo');
    var fechar = el('button', 'ct-btn ct-leve', 'Fechar'); fechar.type = 'button';
    fechar.addEventListener('click', fecharAjuda);
    topo.append(el('h3', null, 'Atalhos de teclado'), fechar);
    caixa.appendChild(topo);
    caixa.appendChild(el('p', 'ct-ajuda', pref('teclado')
      ? 'Funcionam quando você não está digitando em um campo. Para ir a uma tela, aperte G, solte e aperte a letra dela.'
      : 'Os atalhos de uma tecla estão desligados em Preferências. Ctrl + K e Esc continuam valendo.'));
    function grupo(titulo, linhas) {
      if (!linhas.length) return;
      caixa.appendChild(el('h4', null, titulo));
      var dl = el('dl');
      linhas.forEach(function (l) {
        var dt = el('dt');
        l[0].forEach(function (k, i) { if (i) dt.appendChild(document.createTextNode(l[2] || ' depois ')); dt.appendChild(el('kbd', null, k)); });
        dl.append(dt, el('dd', null, l[1]));
      });
      caixa.appendChild(dl);
    }
    grupo('Em qualquer tela', [
      [['Ctrl', 'K'], 'Buscar no sistema (no Mac, Command + K)', ' + '],
      [['/'], 'Buscar no sistema'],
      [['?'], 'Abrir esta ajuda'],
      [['A'], 'Abrir os atalhos rápidos'],
      [['Y'], 'Trocar entre claro e escuro'],
      [['G', 'I'], 'Meu cadastro'],
      [['Esc'], 'Fechar o que estiver aberto']
    ]);
    grupo('Ir para uma tela', temLetra().map(function (t) { return [['G', LETRAS[t.id].toUpperCase()], t.nome]; }));
    var favs = todos('#ct-favoritos .ct-fav');
    grupo('Seus favoritos', favs.map(function (f, i) { return [[String(i + 1)], f.title]; }));
    janela.appendChild(caixa);
    janela.addEventListener('click', function (e) { if (e.target === janela) fecharAjuda(); });
    document.body.appendChild(janela);
    fechar.focus();
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { fecharAjuda(); fecharRapido(); return; }
    if (!contaAtual || e.ctrlKey || e.metaKey || e.altKey || e.repeat || !pref('teclado')) return;
    var alvo = e.target;
    if (alvo && alvo.closest && (alvo.closest('input, textarea, select, [contenteditable="true"]'))) return;
    var tecla = e.key.toLowerCase();
    if (janela) { if (tecla === '?') { e.preventDefault(); fecharAjuda(); } return; }
    // Com um diálogo aberto (busca, edição), as teclas são dele.
    if (todos('[id^="modal-"], [role="dialog"]').some(function (m) { return m.offsetParent !== null || getComputedStyle(m).display === 'flex'; })) return;
    if (esperandoG && Date.now() - esperandoG < 1500) {
      esperandoG = 0;
      var destino = temLetra().filter(function (t) { return LETRAS[t.id] === tecla; })[0];
      if (tecla === 'i') { e.preventDefault(); window.showTab('tab-perfil'); } else if (destino) { e.preventDefault(); abrirTela(destino.id); }
      return;
    }
    if (tecla === 'g') { esperandoG = Date.now(); return; }
    var fav = /^[1-6]$/.test(tecla) && todos('#ct-favoritos .ct-fav')[Number(tecla) - 1];
    if (fav) { e.preventDefault(); fav.click(); }
    else if (tecla === '?') { e.preventDefault(); ajudaTeclado(); }
    else if (tecla === '/') { e.preventDefault(); window.openSearch(); }
    else if (tecla === 'a') { e.preventDefault(); alternarRapido(); }
    else if (tecla === 'y') { e.preventDefault(); var b = $('ct-tema'); if (b) b.click(); }
  });

  /* ---------- Aba "Preferências" do Meu cadastro ---------- */
  var pintores = [];
  function seletor(id, rotulo, opcoes, k) {
    var d = el('div', 'ct-campo'), l = el('label', null, rotulo), s = el('select');
    s.id = id; l.htmlFor = id;
    s.addEventListener('change', function () { definir(k, s.value); });
    d.append(l, s);
    pintores.push(function () {
      var lista = typeof opcoes === 'function' ? opcoes() : opcoes;
      s.textContent = '';
      lista.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; s.appendChild(op); });
      s.value = String(pref(k) || lista[0][0]);
    });
    return d;
  }
  function marcadores(k, maximo, opcoes, atual) {
    var caixa = el('div', 'ct-marcas');
    pintores.push(function () {
      var marcados = atual();
      caixa.textContent = '';
      opcoes().forEach(function (o) {
        var b = el('button', 'ct-marca'); b.type = 'button'; b.dataset.id = o.id;
        var ligado = marcados.indexOf(o.id) !== -1;
        b.setAttribute('aria-pressed', String(ligado));
        b.append(ic(ligado ? 'fa-check' : 'fa-plus'), el('span', null, o.nome));
        b.addEventListener('click', function () {
          var novo = ligado ? marcados.filter(function (x) { return x !== o.id; }) : marcados.concat(o.id);
          if (novo.length > maximo) { window.showToast('Escolha até ' + maximo + '. Desmarque um para trocar.', 'erro'); return; }
          definir(k, novo);
        });
        caixa.appendChild(b);
      });
    });
    return caixa;
  }
  function pintar() { pintores.forEach(function (f) { f(); }); }
  function montar(paineis, ui) {
    pintores = [];
    var aparencia = ui.secao('Leitura');
    aparencia.appendChild(ui.grade('dois', [
      seletor('ct-texto', 'Tamanho do texto nas telas', [['normal', 'Normal'], ['grande', 'Grande'], ['maior', 'Muito grande']], 'texto'),
      ui.chave('temaAuto', 'Tema do aparelho', 'Segue o claro ou escuro do computador ou celular.')
    ]));
    ui.tema.after(aparencia);

    var chegada = ui.secao('Ao entrar');
    chegada.appendChild(ui.grade('dois', [seletor('ct-inicial', 'Tela inicial', function () {
      return [['', 'Painel de Controle']].concat(telas().filter(function (t) { return t.id !== 'dashboard'; })
        .map(function (t) { return ['tab-' + t.id, t.nome]; }));
    }, 'telaInicial'), ui.chave('rascunho', 'Salvar rascunho automático', 'Guarda neste aparelho o que você digita e ainda não salvou, por 3 dias.')]));

    var extras = [chegada];
    if (pedi) {
      var rapidos = ui.secao('Atalhos rápidos', 'Até quatro ações no botão com o raio, no canto da tela. Sem nenhuma, o botão some.');
      rapidos.appendChild(marcadores('atalhos', 4, acoes, function () { return atalhosEscolhidos().map(function (a) { return a.id; }); }));
      extras.push(rapidos);
    }
    var favoritos = ui.secao('Favoritos no menu', 'Até seis telas fixadas no topo do menu. No teclado, são as teclas 1 a 6.');
    favoritos.appendChild(marcadores('favoritos', 6, telas, function () { return pref('favoritos') || []; }));
    var teclado = ui.secao('Teclado');
    teclado.appendChild(ui.grade('dois', [
      ui.chave('teclado', 'Atalhos de uma tecla', 'Por exemplo, G e depois B abre a Bilheteria.'),
      ui.botao('ct-btn', 'fa-keyboard', 'Ver todos os atalhos', ajudaTeclado)
    ]));
    extras.push(favoritos, teclado);
    var primeira = paineis.preferencias.firstChild;
    extras.forEach(function (s, i) { if (i === 0) paineis.preferencias.insertBefore(s, primeira); else paineis.preferencias.appendChild(s); });
    pintar();
  }

  var aplicar = null;
  function ligar() {
    aplicar = window.aplicarPrefs;
    window.aplicarPrefs = function () {
      aplicar.apply(this, arguments);
      aplicarVisual(); montarRapido(); montarFavoritos(); pintar();
    };
    var mostrar = window.showTab;
    window.showTab = function () {
      var r = mostrar.apply(this, arguments);
      fecharRapido(); esconderAviso(); marcarFavorito(); pintar();
      setTimeout(oferecer, 700);
      return r;
    };
    vigiarConta();
    setInterval(vigiarConta, 700);
  }

  window.ArtemisPrefs = {
    montar: montar, ajudaTeclado: ajudaTeclado,
    temaEscolhido: function () { if (pref('temaAuto')) definir('temaAuto', false); }
  };
  // Liga depois que conta.js terminar de envolver as funções do sistema.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ligar);
  else setTimeout(ligar, 0);
})();
