/* Ártemis — layout Ardena, paletas por usuário (24/12/2026).
   Aplica o design system em todas as telas do PEDI e da Silvestre e na
   navegação global, sem tocar nos fluxos: tudo aqui é apresentação
   e atalho para funções que já existem. O laboratório da proposta
   foi removido; paleta é preferência do usuário, com B como padrão. */
(function () {
  'use strict';
  var instancia = window.ARTEMIS_INSTANCIA || 'silvestre';

  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto != null) n.textContent = texto;
    return n;
  }
  function icone(nome) { var i = el('i', 'fa-solid ' + nome); i.setAttribute('aria-hidden', 'true'); return i; }
  function prefs() {
    try { return JSON.parse(localStorage.getItem(window.chaveArtemis('prefs')) || '{}'); }
    catch (e) { return {}; }
  }
  function animacoesLigadas() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return prefs().animacoes !== false;
  }
  function aplicarAnimacoes() {
    document.body.classList.toggle('sem-animacoes', !animacoesLigadas());
  }
  /* Paletas por usuário (complemento do El): B identidade é o padrão;
     A roxo premium e C verde-azulado/violeta são escolha da pessoa,
     salvas na conta dela neste sistema, com cache local por usuário
     como reserva se a conta não confirmar. Laboratório não volta. */
  var PALETAS = [
    { id: 'roxo-premium', letra: 'A', nome: 'Índigo',
      descricao: 'Azul-violeta discreto.' },
    { id: 'identidade', letra: 'B', nome: 'Mata',
      descricao: 'Padrão: verde da floresta.' },
    { id: 'verde-azulado-violeta', letra: 'C', nome: 'Oceano',
      descricao: 'Azul petróleo.' }
  ];
  if (window.ARTEMIS_INSTANCIA !== 'pedi') {
    PALETAS[1].nome = 'Âmbar';
    PALETAS[1].descricao = 'Padrão: a cor da Silvestre.';
  }
  /* Só no PEDI: segundo grupo, na proporção 60-30-10. */
  if (window.ARTEMIS_INSTANCIA === 'pedi') {
    PALETAS.push(
      { id: 'creme', letra: 'D', nome: 'Creme e musgo', grupo: 'marcantes',
        descricao: 'Creme, verde fechado e vermelho.' },
      { id: 'meia-noite', letra: 'E', nome: 'Meia-noite', grupo: 'marcantes',
        descricao: 'Marinho, lavanda e amarelo.' },
      { id: 'retro', letra: 'F', nome: 'Azul retrô', grupo: 'marcantes',
        descricao: 'Azul, menta e rosa.' },
      { id: 'marfim', letra: 'G', nome: 'Marfim e coral', grupo: 'marcantes',
        descricao: 'Marfim, pinho e coral.' },
      { id: 'titanio', letra: 'H', nome: 'Titânio e lima', grupo: 'marcantes',
        descricao: 'Ardósia, titânio e lima.' },
      { id: 'manga', letra: 'I', nome: 'Manga e cobalto', grupo: 'marcantes',
        descricao: 'Manga, café e cobalto.' },
      { id: 'nordlys', letra: 'J', nome: 'Nordlys', grupo: 'marcantes',
        descricao: 'Noite polar, gelo e aurora.' },
      { id: 'volt', letra: 'K', nome: 'Volt', grupo: 'marcantes',
        descricao: 'Grafite, osso e laranja.' },
      { id: 'haven', letra: 'L', nome: 'Haven', grupo: 'marcantes',
        descricao: 'Ameixa, lilás e coral.' });
  }
  function mostrarGrupoPaleta(caixa, grupo) {
    caixa.querySelectorAll('.art-paleta-grupos button').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.dataset.grupo === grupo));
    });
    caixa.querySelectorAll('.art-paleta-opcoes[data-grupo]').forEach(function (o) {
      o.hidden = o.dataset.grupo !== grupo;
    });
  }
  function normalizarPaleta(valor) {
    var v = String(valor || '').trim();
    return PALETAS.some(function (p) { return p.id === v; }) ? v : 'identidade';
  }
  function usuarioAtualDesign() {
    if (window.usuarioLogado) return window.usuarioLogado;
    try {
      if (typeof usuarioLogado !== 'undefined') return usuarioLogado;
    } catch (e) {}
    return null;
  }
  function chavePaletaLocal(usuario) {
    var quem = usuario && (usuario.id || usuario.email)
      ? String(usuario.id || usuario.email).toLowerCase() : 'sem-login';
    return window.chaveArtemis('paleta-usuario-' + quem);
  }
  var paletaAplicada = 'identidade';
  var paletaUsuarioSincronizado = '';
  function paletaAtual() { return paletaAplicada; }
  function aplicarPaleta(paleta) {
    paletaAplicada = normalizarPaleta(paleta);
    document.body.dataset.paleta = paletaAplicada;
    if (document.documentElement) {
      document.documentElement.dataset.paleta = paletaAplicada;
    }
    try {
      localStorage.removeItem(window.chaveArtemis('paleta-design-b'));
      localStorage.removeItem(window.chaveArtemis('paleta-design'));
    } catch (e) {}
    document.querySelectorAll('.art-paleta-opcao').forEach(function (btn) {
      var ativa = btn.dataset.paleta === paletaAplicada;
      btn.classList.toggle('ativa', ativa);
      btn.setAttribute('aria-pressed', String(ativa));
    });
    var escolhida = PALETAS.filter(function (x) { return x.id === paletaAplicada; })[0];
    if (PALETAS.length > 3) {
      document.querySelectorAll('.art-paleta-seletor:not(.art-barra-seletor)').forEach(function (caixa) {
        mostrarGrupoPaleta(caixa, (escolhida && escolhida.grupo) || 'classicas');
      });
    }
    return paletaAplicada;
  }
  function sincronizarPaletaUsuario() {
    var usuario = usuarioAtualDesign();
    var assinatura = usuario
      ? String(usuario.id || usuario.email || '') + ':'
        + normalizarPaleta(usuario.paleta_preferida)
      : 'sem-login';
    if (assinatura === paletaUsuarioSincronizado) return paletaAplicada;
    paletaUsuarioSincronizado = assinatura;
    if (!usuario) return aplicarPaleta('identidade');
    var local = null;
    try { local = localStorage.getItem(chavePaletaLocal(usuario)); } catch (e) {}
    /* Conta manda quando traz preferência; cache local por usuário só
       cobre conta antiga/sem campo ou confirmação que falhou. */
    return aplicarPaleta(usuario.paleta_preferida || local || 'identidade');
  }
  function statusPaleta(texto) {
    document.querySelectorAll('.art-paleta-status:not(.art-barra-status)').forEach(function (n) {
      if (n.textContent !== texto) n.textContent = texto;
    });
  }
  function escolherPaleta(paleta) {
    var escolhida = aplicarPaleta(paleta);
    var usuario = usuarioAtualDesign();
    if (!usuario || !usuario.id) {
      statusPaleta('Paleta aplicada nesta tela. Entre para salvar na sua conta.');
      return Promise.resolve(false);
    }
    try { localStorage.setItem(chavePaletaLocal(usuario), escolhida); } catch (e) {}
    statusPaleta('Salvando na sua conta…');
    var api = String(window.ARTEMIS_API || '').replace(/\/+$/, '');
    return fetch(api + '/usuarios/' + encodeURIComponent(usuario.id), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paleta_preferida: escolhida })
    }).then(function (resposta) {
      if (!resposta.ok) throw new Error('conta não confirmou');
      return resposta.json ? resposta.json() : {};
    }).then(function (dados) {
      /* Backend antigo responderia ok sem o campo: isso não é
         confirmação da conta e cai para a reserva local declarada. */
      if (!dados || dados.paleta_preferida !== escolhida) {
        throw new Error('conta não confirmou a paleta');
      }
      usuario.paleta_preferida = normalizarPaleta(dados.paleta_preferida);
      paletaUsuarioSincronizado = String(usuario.id || usuario.email || '')
        + ':' + usuario.paleta_preferida;
      aplicarPaleta(usuario.paleta_preferida);
      statusPaleta('Paleta salva na sua conta neste sistema.');
      if (window.showToast) showToast('Paleta salva na sua conta.');
      return true;
    }).catch(function () {
      statusPaleta('Aplicada e salva neste navegador para o seu usuário; '
        + 'a conta não confirmou agora.');
      if (window.showToast) {
        showToast('Paleta aplicada aqui; a conta não confirmou agora.', 'erro');
      }
      return false;
    });
  }
  function montarSeletorPaleta() {
    sincronizarPaletaUsuario();
    ['tab-perfil', 'tab-config'].forEach(function (tabId) {
      var aba = document.getElementById(tabId);
      if (!aba || (aba.querySelector && aba.querySelector('.art-paleta-seletor'))) return;
      var caixa = el('section', 'art-paleta-seletor card');
      caixa.setAttribute('aria-label', 'Paleta de cores do seu usuário');
      var cab = el('div', 'art-paleta-cabecalho');
      cab.append(el('h3', '', 'Paleta de cores'),
        el('p', '', 'Escolha sua, salva na sua conta neste sistema. '
          + 'Vale no claro e no escuro.'));
      var opcoes = el('div', 'art-paleta-opcoes');
      var extras = el('div', 'art-paleta-opcoes');
      opcoes.dataset.grupo = 'classicas';
      extras.dataset.grupo = 'marcantes';
      PALETAS.forEach(function (paleta) {
        var btn = el('button', 'art-paleta-opcao');
        btn.type = 'button';
        btn.dataset.paleta = paleta.id;
        btn.setAttribute('aria-pressed', String(paleta.id === paletaAplicada));
        btn.setAttribute('aria-label', 'Paleta ' + paleta.letra + ': ' + paleta.nome);
        var amostra = el('span', 'art-paleta-amostra');
        amostra.dataset.paleta = paleta.id;
        amostra.setAttribute('aria-hidden', 'true');
        var textos = el('span', 'art-paleta-textos');
        textos.append(el('strong', '', paleta.nome),
          el('small', '', paleta.descricao));
        btn.append(amostra, textos, icone('fa-check'));
        btn.classList.toggle('ativa', paleta.id === paletaAplicada);
        btn.addEventListener('click', function () { escolherPaleta(paleta.id); });
        if (paleta.grupo) extras.appendChild(btn);
        else opcoes.appendChild(btn);
      });
      var status = el('p', 'art-paleta-status',
        'A escolha vale para o seu usuário, não muda o sistema dos outros.');
      if (extras.childNodes.length) {
        var grupos = el('div', 'art-paleta-grupos');
        grupos.setAttribute('role', 'tablist');
        [['classicas', 'Clássicas'], ['marcantes', 'Marcantes']].forEach(function (g) {
          var b = el('button', '', g[1]);
          b.type = 'button';
          b.dataset.grupo = g[0];
          b.setAttribute('role', 'tab');
          b.addEventListener('click', function () { mostrarGrupoPaleta(caixa, g[0]); });
          grupos.appendChild(b);
        });
        caixa.append(cab, grupos, opcoes, extras, status);
        var ativa = PALETAS.filter(function (x) { return x.id === paletaAplicada; })[0];
        mostrarGrupoPaleta(caixa, (ativa && ativa.grupo) || 'classicas');
      } else {
        caixa.append(cab, opcoes, status);
      }
      aba.appendChild(caixa);
    });
  }
  /* Barra lateral por usuário no PEDI (pedido do El): expandida é o padrão
     atual; recolhida fica só-ícones com tooltip; híbrida fica
     recolhida e expande com mouse fino ou foco de teclado, voltando
     ao sair. Preferência salva na conta neste sistema, com cache
     local por usuário só como reserva declarada. */
  var MODOS_BARRA = [
    { id: 'expandida', nome: 'Expandida', icone: 'fa-angles-left',
      descricao: 'Padrão: menu aberto, com grupos e nomes.' },
    { id: 'recolhida', nome: 'Retraída', icone: 'fa-angles-right',
      descricao: 'Só ícones, com o nome de cada item no tooltip.' },
    { id: 'hibrida', nome: 'Híbrida', icone: 'fa-arrows-left-right',
      descricao: 'Recolhida; expande ao passar o mouse ou navegar por teclado e contrai ao sair.' }
  ];
  function normalizarModoBarra(valor) {
    var v = String(valor || '').trim();
    return MODOS_BARRA.some(function (m) { return m.id === v; }) ? v : 'expandida';
  }
  function chaveBarraLocal(usuario) {
    var quem = usuario && (usuario.id || usuario.email)
      ? String(usuario.id || usuario.email).toLowerCase() : 'sem-login';
    return window.chaveArtemis('barra-lateral-usuario-' + quem);
  }
  var modoBarraAplicado = 'expandida';
  var barraUsuarioSincronizado = '';
  var barraHover = false;
  var barraFoco = false;
  function modoBarraAtual() { return modoBarraAplicado; }
  function barraExpandidaAgora() {
    return modoBarraAplicado === 'expandida'
      || (modoBarraAplicado === 'hibrida' && (barraHover || barraFoco));
  }
  function atualizarBotaoBarra() {
    document.querySelectorAll('.art-btn-modo-barra').forEach(function (btn) {
      var modo = MODOS_BARRA.filter(function (m) {
        return m.id === modoBarraAplicado;
      })[0] || MODOS_BARRA[0];
      btn.dataset.modo = modo.id;
      btn.setAttribute('aria-expanded', String(barraExpandidaAgora()));
      btn.setAttribute('aria-label', 'Barra lateral: ' + modo.nome
        + '. Toque para mudar o modo da barra lateral.');
      btn.title = 'Barra lateral: ' + modo.nome;
      var texto = btn.querySelector ? btn.querySelector('.menu-text') : null;
      if (texto) texto.textContent = 'Barra ' + modo.nome.toLowerCase();
      var ic = btn.querySelector ? btn.querySelector('i') : null;
      if (ic) ic.className = 'fa-solid ' + modo.icone;
    });
  }
  function aplicarModoBarra(modo) {
    if (instancia !== 'pedi') { modoBarraAplicado = 'expandida'; return modoBarraAplicado; }
    modoBarraAplicado = normalizarModoBarra(modo);
    if (modoBarraAplicado !== 'hibrida') { barraHover = false; barraFoco = false; }
    document.body.dataset.barraLateral = modoBarraAplicado;
    if (document.documentElement) {
      document.documentElement.dataset.barraLateral = modoBarraAplicado;
    }
    document.body.classList.toggle('sidebar-recolhida', !barraExpandidaAgora());
    document.querySelectorAll('.art-barra-opcao').forEach(function (btn) {
      var ativa = btn.dataset.modo === modoBarraAplicado;
      btn.classList.toggle('ativa', ativa);
      btn.setAttribute('aria-pressed', String(ativa));
    });
    atualizarBotaoBarra();
    if (typeof sincronizarTelaArdena === 'function') {
      setTimeout(function () { sincronizarTelaArdena(false); }, 430);
    }
    return modoBarraAplicado;
  }
  function sincronizarModoBarraUsuario() {
    if (instancia !== 'pedi') return 'expandida';
    var usuario = usuarioAtualDesign();
    var assinatura = usuario
      ? String(usuario.id || usuario.email || '') + ':'
        + normalizarModoBarra(usuario.barra_lateral_preferida)
      : 'sem-login';
    if (assinatura === barraUsuarioSincronizado) return modoBarraAplicado;
    barraUsuarioSincronizado = assinatura;
    if (!usuario) return aplicarModoBarra('expandida');
    var local = null;
    try { local = localStorage.getItem(chaveBarraLocal(usuario)); } catch (e) {}
    return aplicarModoBarra(usuario.barra_lateral_preferida || local || 'expandida');
  }
  function statusBarra(texto) {
    document.querySelectorAll('.art-barra-status').forEach(function (n) {
      if (n.textContent !== texto) n.textContent = texto;
    });
  }
  function escolherModoBarra(modo) {
    if (instancia !== 'pedi') return Promise.resolve(false);
    var escolhido = aplicarModoBarra(modo);
    var usuario = usuarioAtualDesign();
    if (!usuario || !usuario.id) {
      statusBarra('Modo aplicado nesta tela. Entre para salvar na sua conta.');
      return Promise.resolve(false);
    }
    try { localStorage.setItem(chaveBarraLocal(usuario), escolhido); } catch (e) {}
    statusBarra('Salvando na sua conta…');
    var api = String(window.ARTEMIS_API || '').replace(/\/+$/, '');
    return fetch(api + '/usuarios/' + encodeURIComponent(usuario.id), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ barra_lateral_preferida: escolhido })
    }).then(function (resposta) {
      if (!resposta.ok) throw new Error('conta não confirmou');
      return resposta.json ? resposta.json() : {};
    }).then(function (dados) {
      if (!dados || dados.barra_lateral_preferida !== escolhido) {
        throw new Error('conta não confirmou a barra lateral');
      }
      usuario.barra_lateral_preferida = normalizarModoBarra(
        dados.barra_lateral_preferida);
      barraUsuarioSincronizado = String(usuario.id || usuario.email || '')
        + ':' + usuario.barra_lateral_preferida;
      aplicarModoBarra(usuario.barra_lateral_preferida);
      statusBarra('Modo da barra lateral salvo na sua conta neste sistema.');
      if (window.showToast) showToast('Barra lateral salva na sua conta.');
      return true;
    }).catch(function () {
      statusBarra('Aplicado e salvo neste navegador para o seu usuário; '
        + 'a conta não confirmou agora.');
      if (window.showToast) {
        showToast('Barra lateral aplicada aqui; a conta não confirmou agora.', 'erro');
      }
      return false;
    });
  }
  function montarSeletorBarraLateral() {
    if (instancia !== 'pedi') return;
    sincronizarModoBarraUsuario();
    ['tab-perfil', 'tab-config'].forEach(function (tabId) {
      var aba = document.getElementById(tabId);
      if (!aba || (aba.querySelector && aba.querySelector('.art-barra-seletor'))) return;
      var caixa = el('section', 'art-barra-seletor art-paleta-seletor card');
      caixa.setAttribute('aria-label', 'Modo da barra lateral do seu usuário');
      var cab = el('div', 'art-paleta-cabecalho');
      cab.append(el('h3', '', 'Barra lateral'),
        el('p', '', 'Escolha sua, salva na sua conta neste sistema. '
          + 'O padrão é expandida. No celular, o menu aberto continua expandido.'));
      var opcoes = el('div', 'art-paleta-opcoes art-barra-opcoes');
      MODOS_BARRA.forEach(function (modo) {
        var btn = el('button', 'art-barra-opcao art-paleta-opcao');
        btn.type = 'button';
        btn.dataset.modo = modo.id;
        btn.setAttribute('aria-pressed', String(modo.id === modoBarraAplicado));
        btn.setAttribute('aria-label', 'Barra lateral ' + modo.nome);
        var amostra = el('span', 'art-barra-amostra');
        amostra.dataset.modo = modo.id;
        amostra.setAttribute('aria-hidden', 'true');
        amostra.append(el('span', 'art-barra-amostra-menu'),
          el('span', 'art-barra-amostra-tela'));
        var textos = el('span', 'art-paleta-textos');
        textos.append(el('strong', '', modo.nome),
          el('small', '', modo.descricao));
        btn.append(amostra, textos, icone('fa-check'));
        btn.classList.toggle('ativa', modo.id === modoBarraAplicado);
        btn.addEventListener('click', function () { escolherModoBarra(modo.id); });
        opcoes.appendChild(btn);
      });
      var status = el('p', 'art-barra-status art-paleta-status',
        'Padrão expandida. A escolha vale para o seu usuário neste sistema.');
      caixa.append(cab, opcoes, status);
      aba.appendChild(caixa);
    });
  }
  function prepararInteracaoBarra(sidebar) {
    if (instancia !== 'pedi' || !sidebar || sidebar.dataset.artBarraInteracao) return;
    sidebar.dataset.artBarraInteracao = '1';
    function mouseFino(ev) {
      if (ev && ev.pointerType && ev.pointerType !== 'mouse'
        && ev.pointerType !== 'pen') return false;
      return !window.matchMedia
        || matchMedia('(hover: hover) and (pointer: fine)').matches;
    }
    sidebar.addEventListener('pointerenter', function (ev) {
      if (modoBarraAplicado !== 'hibrida' || !mouseFino(ev)) return;
      barraHover = true; aplicarModoBarra('hibrida');
    });
    sidebar.addEventListener('pointerleave', function (ev) {
      if (modoBarraAplicado !== 'hibrida' || !mouseFino(ev)) return;
      barraHover = false; aplicarModoBarra('hibrida');
    });
    sidebar.addEventListener('focusin', function () {
      if (modoBarraAplicado !== 'hibrida') return;
      barraFoco = true; aplicarModoBarra('hibrida');
    });
    sidebar.addEventListener('focusout', function (ev) {
      if (modoBarraAplicado !== 'hibrida') return;
      if (ev.relatedTarget && sidebar.contains
        && sidebar.contains(ev.relatedTarget)) return;
      barraFoco = false; aplicarModoBarra('hibrida');
    });
    sidebar.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape' || modoBarraAplicado !== 'hibrida') return;
      barraHover = false; barraFoco = false;
      aplicarModoBarra('hibrida');
      if (document.activeElement && sidebar.contains
        && sidebar.contains(document.activeElement)
        && document.activeElement.blur) document.activeElement.blur();
    });
  }
  /* ---------- Barra vertical ---------- */
  function montarSidebar() {
    var sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    sincronizarModoBarraUsuario();
    prepararInteracaoBarra(sidebar);
    garantirIconesMenu();
    organizarMenuArdena();
    atualizarBadgesMenu();
    document.querySelectorAll('#sidebar-menu .sidebar-link').forEach(function (link) {
      var texto = link.querySelector('.menu-text');
      var rotulo = texto ? texto.textContent.trim() : link.textContent.trim();
      if (rotulo) { link.dataset.tooltip = rotulo; link.setAttribute('aria-label', rotulo); }
      if (!link.hasAttribute('tabindex')) link.setAttribute('tabindex', '0');
      if (link.dataset.artMenu) return;
      link.dataset.artMenu = '1';
      link.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); link.click(); }
      });
      link.addEventListener('click', function () {
        document.body.classList.remove('sidebar-aberta');
        setTimeout(function () { sincronizarBottomNav(); sincronizarTelaArdena(true); }, 60);
      });
    });
    var rodapeExistente = null;
    Array.prototype.slice.call(sidebar.children || []).forEach(function (n) {
      if (n.classList && n.classList.contains('art-sidebar-rodape')) rodapeExistente = n;
    });
    if (rodapeExistente) {
      atualizarBotaoBarra(); atualizarRodapeUsuario();
      sincronizarTelaArdena(false); return;
    }
    var rodape = el('div', 'art-sidebar-rodape');
    var recolher = el('button', instancia === 'pedi'
      ? 'art-btn-barra art-btn-modo-barra' : 'art-btn-barra');
    recolher.type = 'button';
    recolher.append(icone('fa-angles-left'),
      el('span', 'menu-text', instancia === 'pedi' ? 'Barra expandida' : 'Recolher menu'));
    if (instancia === 'pedi') {
      recolher.addEventListener('click', function () {
        var indice = MODOS_BARRA.findIndex(function (m) {
          return m.id === modoBarraAplicado;
        });
        escolherModoBarra(MODOS_BARRA[(indice + 1) % MODOS_BARRA.length].id);
      });
    } else {
      recolher.setAttribute('aria-expanded', 'true');
      recolher.addEventListener('click', function () {
        var recolhida = document.body.classList.toggle('sidebar-recolhida');
        recolher.setAttribute('aria-expanded', String(!recolhida));
        recolher.querySelector('i').className = 'fa-solid '
          + (recolhida ? 'fa-angles-right' : 'fa-angles-left');
      });
    }
    var sair = el('button', 'art-btn-barra art-btn-sair');
    sair.type = 'button';
    var cena = el('span', 'art-sair-cena');
    var boneco = el('span', 'art-sair-boneco', '🚶'); boneco.setAttribute('aria-hidden', 'true');
    var porta = el('span', 'art-sair-porta'); porta.setAttribute('aria-hidden', 'true');
    cena.append(boneco, porta);
    sair.append(cena, el('span', 'menu-text', 'Sair'));
    sair.addEventListener('click', function () {
      sair.classList.add('saindo');
      var espera = animacoesLigadas() ? 420 : 0;
      setTimeout(function () { if (window.fazerLogout) window.fazerLogout(); }, espera);
    });
    rodape.append(recolher, sair);
    sidebar.appendChild(rodape);
    atualizarBotaoBarra();
    atualizarRodapeUsuario();
  }

  /* ---------- Barra horizontal: ações da tela aberta ---------- */
  function abaAtiva() { return document.querySelector('.content.active'); }
  function focarNaAba(seletor) {
    var aba = abaAtiva(); if (!aba) return false;
    var alvo = aba.querySelector(seletor);
    if (alvo) { var recolhido = alvo.closest('details'); if (recolhido) recolhido.open = true; alvo.scrollIntoView({ behavior: animacoesLigadas() ? 'smooth' : 'auto', block: 'center' }); alvo.focus(); return true; }
    return false;
  }
  function clicarNaAba(padrao) {
    var aba = abaAtiva(); if (!aba) return false;
    var botoes = aba.querySelectorAll('button');
    for (var i = 0; i < botoes.length; i++) {
      if (padrao.test(botoes[i].textContent) && botoes[i].offsetParent !== null) { botoes[i].click(); return true; }
    }
    return false;
  }
  function montarTopo() {
    var header = document.querySelector('header');
    if (!header) return;
    montarTopoArdena();
    if (document.querySelector('.art-topo-acoes')) return;
    var caixa = el('div', 'art-topo-acoes');
    function acao(rotulo, ic, fn, cheio) {
      var b = el('button', 'art-btn-outline' + (cheio ? ' art-btn-cheio' : ''));
      b.type = 'button'; b.append(icone(ic), el('span', null, ' ' + rotulo));
      b.setAttribute('aria-label', rotulo + ' na tela aberta');
      b.addEventListener('click', fn); caixa.appendChild(b); return b;
    }
    acao('Novo', 'fa-plus', function () {
      if (!focarNaAba('form input, form select, input:not([type=hidden]), select, textarea')) {
        if (window.showToast) showToast('Abra um módulo para cadastrar um novo registro.');
      }
    }, true);
    acao('Exportar', 'fa-file-csv', function () {
      if (!clicarNaAba(/csv|exportar|baixar/i) && window.showToast) {
        showToast('Esta tela não tem exportação própria; veja Busca, Relatórios e Ajuda.');
      }
    });
    acao('Filtrar', 'fa-filter', function () {
      if (!focarNaAba('input[type=search], input[placeholder*="iltr"], input[placeholder*="uscar"], input[type=date]')) {
        if (window.showToast) showToast('Esta tela não tem filtro rápido.');
      }
    });
    var direita = header.children[1];
    if (direita) header.insertBefore(caixa, direita); else header.appendChild(caixa);
  }

  /* ---------- Celular: abas inferiores ---------- */
  var bottomNav = null;
  function itensBottomNav() {
    var links = Array.prototype.slice.call(
      document.querySelectorAll('#sidebar-menu .sidebar-link'));
    /* No celular a sidebar inteira fica display:none; offsetParent de
       todos os módulos vira null e só sobrava o botão Mais. Quem decide
       se o módulo entra é a permissão aplicada no próprio item
       (style.display/classe hidden), nunca a visibilidade da sidebar. */
    var visiveis = links.filter(function (l) {
      return l.style.display !== 'none'
        && !l.classList.contains('hidden')
        && !l.classList.contains('art-setor-fechado')
        && getComputedStyle(l).display !== 'none';
    });
    var dash = visiveis.filter(function (l) { return l.id === 'btn-tab-dashboard'; });
    var resto = visiveis.filter(function (l) { return l.id !== 'btn-tab-dashboard'; });
    return dash.concat(resto).slice(0, 4);
  }
  function montarBottomNav() {
    if (bottomNav) return;
    bottomNav = el('nav', 'art-bottom-nav');
    bottomNav.setAttribute('aria-label', 'Navegação principal');
    bottomNav.appendChild(el('span', 'art-circulo'));
    document.body.appendChild(bottomNav);
    sincronizarBottomNav();
  }
  function sincronizarBottomNav() {
    if (!bottomNav) return;
    var sistema = document.getElementById('sistema-principal');
    bottomNav.style.display = sistema && !sistema.classList.contains('hidden')
      ? '' : 'none';
    var circulo = bottomNav.querySelector('.art-circulo');
    Array.prototype.slice.call(bottomNav.querySelectorAll('button')).forEach(function (b) { b.remove(); });
    var itens = itensBottomNav();
    itens.forEach(function (link) {
      var b = el('button');
      b.type = 'button';
      var ic = link.querySelector('i');
      var texto = link.querySelector('.menu-text');
      var rotulo = texto ? texto.textContent.trim() : link.textContent.trim();
      b.append(icone(ic ? ic.className.replace('fa-solid ', '').split(' ')[0] : 'fa-circle'),
        el('span', null, rotulo.split(' ')[0]));
      b.setAttribute('aria-label', rotulo);
      if (link.classList.contains('nav-active')) b.setAttribute('aria-current', 'page');
      b.addEventListener('click', function () { link.click(); });
      bottomNav.appendChild(b);
    });
    var mais = el('button');
    mais.type = 'button';
    mais.append(icone('fa-bars'), el('span', null, 'Mais'));
    mais.setAttribute('aria-label', 'Abrir todos os módulos');
    mais.addEventListener('click', function () { document.body.classList.toggle('sidebar-aberta'); });
    bottomNav.appendChild(mais);
    requestAnimationFrame(function () {
      var atual = bottomNav.querySelector('button[aria-current="page"]');
      if (atual && circulo) {
        circulo.style.left = (atual.offsetLeft + atual.offsetWidth / 2 - 26) + 'px';
        circulo.style.opacity = '1';
      } else if (circulo) { circulo.style.opacity = '0'; }
    });
  }

  /* ---------- Speed dial ---------- */
  function montarSpeedDial() {
    if (document.querySelector('.art-speed')) return;
    var caixa = el('div', 'art-speed');
    var acoes = el('div', 'art-speed-acoes');
    [['Novo registro', 'fa-plus', function () {
        if (!focarNaAba('input:not([type=hidden]), select, textarea') && window.showToast) {
          showToast('Abra um módulo para cadastrar.');
        }
      }],
     ['Buscar', 'fa-magnifying-glass', function () { if (window.openSearch) openSearch(); }],
     ['Painel', 'fa-chart-column', function () { if (window.showTab) showTab('tab-dashboard'); }]]
    .forEach(function (item) {
      var b = el('button'); b.type = 'button';
      b.append(icone(item[1]), el('span', null, ' ' + item[0]));
      b.addEventListener('click', function () { caixa.classList.remove('aberto'); item[2](); });
      acoes.appendChild(b);
    });
    var principal = el('button', 'art-speed-main', '+');
    principal.type = 'button';
    principal.setAttribute('aria-label', 'Ações rápidas');
    principal.setAttribute('aria-expanded', 'false');
    principal.addEventListener('click', function () {
      var aberto = caixa.classList.toggle('aberto');
      principal.setAttribute('aria-expanded', String(aberto));
    });
    caixa.append(acoes, principal);
    document.body.appendChild(caixa);
  }

  /* ============================================================
     Design em todas as telas: aprimoradores idempotentes.
     Só apresentação e atalho: nenhum fluxo, permissão ou regra
     muda. Rodam de novo quando listas são redesenhadas.
     ============================================================ */
  var ICONES_MENU = {
    'btn-tab-dashboard': 'fa-chart-column', 'btn-tab-operacao': 'fa-location-dot',
    'btn-tab-agenda': 'fa-calendar-days', 'btn-tab-pdca': 'fa-clipboard-list',
    'btn-tab-propostas': 'fa-briefcase', 'btn-tab-clientes': 'fa-users',
    'btn-tab-contratos': 'fa-file-signature', 'btn-tab-financeiro': 'fa-money-bill-wave',
    'btn-tab-plantel': 'fa-feather', 'btn-tab-estoque': 'fa-boxes-stacked',
    'btn-tab-falcoaria': 'fa-magnifying-glass', 'btn-tab-cliente': 'fa-chart-line',
    'btn-tab-usuarios': 'fa-shield-halved', 'btn-tab-config': 'fa-gear',
    'btn-tab-plantao': 'fa-clipboard-check', 'btn-tab-cea': 'fa-graduation-cap',
    'btn-tab-bilheteria': 'fa-ticket', 'btn-tab-marketing': 'fa-bullhorn',
    'btn-tab-tratadores': 'fa-people-carry-box', 'btn-tab-dna': 'fa-utensils',
    'btn-tab-almoxarifado': 'fa-boxes-stacked', 'btn-tab-duc': 'fa-tree',
    'btn-tab-manutencao': 'fa-screwdriver-wrench', 'btn-tab-saneamento': 'fa-droplet',
    'btn-tab-administracao': 'fa-briefcase', 'btn-tab-seguranca': 'fa-shield-halved',
    'btn-tab-acabamento': 'fa-magnifying-glass', 'btn-tab-importador': 'fa-file-csv',
    'btn-tab-voluntarios': 'fa-id-badge', 'btn-tab-perfil': 'fa-address-card'
  };
  function garantirIconesMenu() {
    document.querySelectorAll('#sidebar-menu .sidebar-link').forEach(function (link) {
      /* Texto solto (ex.: Almoxarifado da Silvestre) vira menu-text,
         senão ele continua aparecendo com o menu recolhido. */
      if (!link.querySelector('.menu-text')) {
        Array.prototype.slice.call(link.childNodes).forEach(function (n) {
          if (n.nodeType === 3 && n.textContent.trim()) {
            var span = el('span', 'font-medium menu-text', n.textContent.trim());
            link.replaceChild(span, n);
          }
        });
      }
      if (!link.querySelector('i.fa-solid, i.fa-regular, i.fa-brands')) {
        var ic = icone(ICONES_MENU[link.id] || 'fa-circle');
        ic.className += ' w-5 h-5 text-center shrink-0';
        link.insertBefore(ic, link.firstChild);
      }
      var texto = link.querySelector('.menu-text');
      var rotulo = texto ? texto.textContent.trim() : link.textContent.trim();
      if (rotulo) { link.dataset.tooltip = rotulo; link.setAttribute('aria-label', rotulo); }
    });
  }

  /* ---------- Telefone: máscara ao vivo + validação ---------- */
  function formatarTelefone(valor) {
    var d = String(valor || '').replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d ? '(' + d : '';
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }
  function telefoneValido(valor) {
    var d = String(valor || '').replace(/\D/g, '');
    return d.length === 0 || d.length === 10 || d.length === 11;
  }
  function aprimorarTelefones() {
    document.querySelectorAll('input.tel-mask').forEach(function (input) {
      if (input.dataset.artTel) return;
      input.dataset.artTel = '1';
      input.setAttribute('inputmode', 'tel');
      input.setAttribute('autocomplete', 'tel');
      var dica = el('span', 'art-campo-dica'); dica.hidden = true;
      input.insertAdjacentElement('afterend', dica);
      input.addEventListener('input', function () {
        input.value = formatarTelefone(input.value);
        if (telefoneValido(input.value)) { input.removeAttribute('aria-invalid'); dica.hidden = true; }
      });
      input.addEventListener('blur', function () {
        var ok = telefoneValido(input.value);
        input.setAttribute('aria-invalid', ok ? 'false' : 'true');
        dica.hidden = ok;
        dica.textContent = ok ? '' : 'Telefone incompleto: use DDD + número (10 ou 11 dígitos).';
      });
    });
  }

  /* ---------- Senha: olho + força/checklist de orientação ---------- */
  function avaliarSenha(senha) {
    var s = String(senha || '');
    var itens = [
      { rotulo: '8 ou mais caracteres', ok: s.length >= 8 },
      { rotulo: 'letra maiúscula e minúscula', ok: /[a-z]/.test(s) && /[A-Z]/.test(s) },
      { rotulo: 'número', ok: /\d/.test(s) },
      { rotulo: 'símbolo', ok: /[^A-Za-z0-9]/.test(s) }
    ];
    var pontos = itens.filter(function (i) { return i.ok; }).length;
    return { itens: itens, pontos: pontos, nivel: pontos <= 1 ? 'fraca' : pontos <= 3 ? 'média' : 'forte' };
  }
  function aprimorarSenhas() {
    document.querySelectorAll('input[type="password"]').forEach(function (input) {
      if (input.dataset.artSenha) return;
      input.dataset.artSenha = '1';
      var caixa = el('div', 'art-senha-caixa');
      input.parentNode.insertBefore(caixa, input);
      caixa.appendChild(input);
      var olho = el('button', 'art-senha-olho');
      olho.type = 'button';
      olho.setAttribute('aria-label', 'Mostrar ou ocultar a senha');
      olho.appendChild(icone('fa-eye'));
      olho.addEventListener('click', function () {
        var mostrar = input.type === 'password';
        input.type = mostrar ? 'text' : 'password';
        olho.querySelector('i').className = 'fa-solid ' + (mostrar ? 'fa-eye-slash' : 'fa-eye');
        input.focus();
      });
      caixa.appendChild(olho);
      /* Força/checklist só onde a senha é definida, nunca no login. */
      if (input.id === 'login_senha') return;
      var barra = el('div', 'art-senha-forca'); barra.appendChild(el('span'));
      var lista = el('ul', 'art-senha-check');
      caixa.insertAdjacentElement('afterend', lista);
      caixa.insertAdjacentElement('afterend', barra);
      function atualizar() {
        var r = avaliarSenha(input.value);
        var preenchimento = barra.firstChild;
        preenchimento.style.width = (r.pontos * 25) + '%';
        preenchimento.style.background = r.pontos <= 1 ? '#dc2626' : r.pontos <= 3 ? '#d97706' : '#16a34a';
        lista.innerHTML = '';
        r.itens.forEach(function (item) {
          var li = el('li', item.ok ? 'ok' : '', (item.ok ? '✓ ' : '○ ') + item.rotulo);
          lista.appendChild(li);
        });
        barra.setAttribute('aria-label', 'Força da senha: ' + r.nivel + ' (orientação, não bloqueia salvar)');
      }
      input.addEventListener('input', atualizar);
      atualizar();
    });
  }

  /* ---------- Roda de hora nos campos de hora ---------- */
  function aprimorarHoras() {
    document.querySelectorAll('input[type="time"]').forEach(function (input) {
      if (input.dataset.artHora) return;
      input.dataset.artHora = '1';
      var caixa = el('div', 'art-hora-caixa');
      input.parentNode.insertBefore(caixa, input);
      caixa.appendChild(input);
      var btn = el('button', 'art-hora-btn');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Escolher hora na roda');
      btn.appendChild(icone('fa-clock'));
      caixa.appendChild(btn);
      btn.addEventListener('click', function () { abrirRodaHora(input, btn); });
    });
  }
  function abrirRodaHora(input, ancora) {
    fecharRodaHora();
    var partes = (input.value || '08:00').split(':');
    var hora = parseInt(partes[0], 10) || 0;
    var minuto = parseInt(partes[1], 10) || 0;
    var roda = el('div', 'art-roda-hora');
    roda.setAttribute('role', 'dialog');
    roda.setAttribute('aria-label', 'Escolher hora e minuto');
    function coluna(titulo, valores, atual, aoEscolher) {
      var wrap = el('div');
      wrap.appendChild(el('div', 'art-roda-titulo', titulo));
      var col = el('div', 'art-roda-coluna');
      valores.forEach(function (v) {
        var b = el('button', '', String(v).padStart(2, '0'));
        b.type = 'button';
        b.setAttribute('aria-pressed', String(v === atual));
        b.addEventListener('click', function () {
          col.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true');
          aoEscolher(v);
        });
        col.appendChild(b);
        if (v === atual) setTimeout(function () { b.scrollIntoView({ block: 'center' }); }, 30);
      });
      wrap.appendChild(col);
      return wrap;
    }
    function aplicar() {
      input.value = String(hora).padStart(2, '0') + ':' + String(minuto).padStart(2, '0');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    var horas = []; for (var h = 0; h < 24; h++) horas.push(h);
    var minutos = []; for (var m = 0; m < 60; m += 5) minutos.push(m);
    roda.append(
      coluna('Hora', horas, hora, function (v) { hora = v; aplicar(); }),
      coluna('Minuto', minutos, minuto, function (v) { minuto = v; aplicar(); })
    );
    document.body.appendChild(roda);
    var r = ancora.getBoundingClientRect();
    roda.style.top = Math.min(window.innerHeight - 280, r.bottom + 8) + 'px';
    roda.style.left = Math.max(12, r.right - 240) + 'px';
    setTimeout(function () {
      document.addEventListener('click', function fechar(ev) {
        if (!roda.contains(ev.target)) { fecharRodaHora(); document.removeEventListener('click', fechar); }
      });
    }, 30);
  }
  function fecharRodaHora() {
    document.querySelectorAll('.art-roda-hora').forEach(function (r) { r.remove(); });
  }

  /* ---------- Presets de período e resumo do dia (Recife) ---------- */
  function dataRecife(deslocamentoDias) {
    var agora = new Date(Date.now() + (deslocamentoDias || 0) * 86400000);
    var partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Fortaleza', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(agora);
    return partes; /* AAAA-MM-DD */
  }
  function mesRecife(deslocamentoMeses) {
    var hoje = dataRecife(0).split('-');
    var d = new Date(Date.UTC(+hoje[0], +hoje[1] - 1 + (deslocamentoMeses || 0), 1));
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
  }
  function definirValor(input, valor) {
    input.value = valor;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function aprimorarPeriodos() {
    var dias = {
      'relatorio-data': [['Hoje', 0], ['Ontem', -1]],
      'tratadores-data': [['Hoje', 0], ['Ontem', -1], ['Amanhã', 1]],
      'dna-data': [['Hoje', 0], ['Ontem', -1]],
      'ceac-freq-data': [['Hoje', 0], ['Ontem', -1]],
      'ag_data': [['Hoje', 0], ['Amanhã', 1]]
    };
    Object.keys(dias).forEach(function (id) {
      var input = document.getElementById(id);
      if (!input || input.dataset.artPreset) return;
      input.dataset.artPreset = '1';
      var caixa = el('div', 'art-presets');
      caixa.setAttribute('aria-label', 'Atalhos de período');
      dias[id].forEach(function (preset) {
        var b = el('button', '', preset[0]);
        b.type = 'button';
        b.addEventListener('click', function () { definirValor(input, dataRecife(preset[1])); });
        caixa.appendChild(b);
      });
      input.insertAdjacentElement('afterend', caixa);
    });
    document.querySelectorAll('input[type="month"]').forEach(function (input) {
      if (input.dataset.artPreset) return;
      input.dataset.artPreset = '1';
      var caixa = el('div', 'art-presets');
      [['Este mês', 0], ['Mês passado', -1]].forEach(function (preset) {
        var b = el('button', '', preset[0]);
        b.type = 'button';
        b.addEventListener('click', function () { definirValor(input, mesRecife(preset[1])); });
        caixa.appendChild(b);
      });
      input.insertAdjacentElement('afterend', caixa);
    });
  }

  /* ---------- Upload drag-and-drop com validação e progresso ---------- */
  function arquivoAceito(input, arquivo) {
    var aceitos = (input.getAttribute('accept') || '').split(',').map(function (a) { return a.trim().toLowerCase(); }).filter(Boolean);
    if (!aceitos.length) return true;
    return aceitos.some(function (a) {
      if (a.endsWith('/*')) return (arquivo.type || '').startsWith(a.slice(0, -1));
      if (a.startsWith('.')) return arquivo.name.toLowerCase().endsWith(a);
      return arquivo.type === a;
    });
  }
  function aprimorarUploads() {
    document.querySelectorAll('input[type="file"]').forEach(function (input) {
      if (input.dataset.artUpload) return;
      input.dataset.artUpload = '1';
      var zona = el('div', 'art-upload');
      zona.setAttribute('role', 'button');
      zona.setAttribute('tabindex', '0');
      zona.setAttribute('aria-label', 'Arraste o arquivo aqui ou clique para escolher');
      zona.innerHTML = '<i class="fa-solid fa-cloud-arrow-up" aria-hidden="true"></i> Arraste o arquivo aqui ou clique para escolher';
      var progresso = el('div', 'art-upload-progresso'); progresso.appendChild(el('span'));
      var info = el('div', 'art-upload-info');
      zona.append(progresso, info);
      input.insertAdjacentElement('afterend', zona);
      function mostrarArquivos() {
        var arquivos = Array.prototype.slice.call(input.files || []);
        if (!arquivos.length) { info.textContent = ''; progresso.style.display = 'none'; return; }
        var invalidos = arquivos.filter(function (a) { return !arquivoAceito(input, a); });
        info.textContent = arquivos.map(function (a) {
          return a.name + ' (' + Math.max(1, Math.round(a.size / 1024)) + ' KB)';
        }).join(' · ') + (invalidos.length ? ' — tipo não aceito neste campo, confira antes de salvar.' : '');
        info.style.color = invalidos.length ? '#b91c1c' : '';
        /* Progresso honesto: leitura local do arquivo escolhido. */
        progresso.style.display = 'block';
        progresso.firstChild.style.width = '35%';
        var leitor = new FileReader();
        leitor.onload = function () { progresso.firstChild.style.width = '100%'; };
        leitor.onerror = function () { progresso.firstChild.style.width = '100%'; };
        try { leitor.readAsArrayBuffer(arquivos[0].slice(0, 1024 * 1024)); }
        catch (e) { progresso.firstChild.style.width = '100%'; }
      }
      input.addEventListener('change', mostrarArquivos);
      zona.addEventListener('click', function () { input.click(); });
      zona.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); input.click(); }
      });
      ['dragenter', 'dragover'].forEach(function (ev) {
        zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add('art-arrastando'); });
      });
      ['dragleave', 'drop'].forEach(function (ev) {
        zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.remove('art-arrastando'); });
      });
      zona.addEventListener('drop', function (e) {
        var arquivos = e.dataTransfer && e.dataTransfer.files;
        if (!arquivos || !arquivos.length) return;
        try {
          var dt = new DataTransfer();
          Array.prototype.slice.call(arquivos).forEach(function (a) { dt.items.add(a); });
          input.files = dt.files;
        } catch (err) { /* navegador sem DataTransfer: clique continua valendo */ }
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
  }

  /* ---------- Paginação das listas longas ---------- */
  function indicesPagina(total, pagina, tamanho) {
    var paginas = Math.max(1, Math.ceil(total / tamanho));
    var atual = Math.min(Math.max(1, pagina), paginas);
    return { paginas: paginas, atual: atual, inicio: (atual - 1) * tamanho, fim: Math.min(total, atual * tamanho) };
  }
  var estadoPaginacao = {};
  var LISTAS_SEM_PAGINACAO = ['lista-alertas', 'lista-emergencia-seguranca',
    'lista-missoes-pendentes', 'lista-historico-rapido', 'lista-plantao'];
  function paginarItens(chave, itens, ancora) {
    if (itens.length <= 10) {
      itens.forEach(function (i) { i.classList.remove('art-pagina-oculto'); });
      var antiga = document.querySelector('.art-paginacao[data-para="' + chave + '"]');
      if (antiga) antiga.remove();
      return;
    }
    var estado = estadoPaginacao[chave] || (estadoPaginacao[chave] = { pagina: 1, tamanho: 10 });
    var idx = indicesPagina(itens.length, estado.pagina, estado.tamanho);
    estado.pagina = idx.atual;
    itens.forEach(function (item, i) {
      item.classList.toggle('art-pagina-oculto', i < idx.inicio || i >= idx.fim);
    });
    var assinatura = itens.length + ':' + idx.atual + ':' + estado.tamanho;
    var caixa = document.querySelector('.art-paginacao[data-para="' + chave + '"]');
    if (caixa && caixa.dataset.assinatura === assinatura) return;
    if (!caixa) {
      caixa = el('nav', 'art-paginacao');
      caixa.dataset.para = chave;
      caixa.setAttribute('aria-label', 'Paginação da lista');
      ancora.insertAdjacentElement('afterend', caixa);
    }
    caixa.dataset.assinatura = assinatura;
    caixa.innerHTML = '';
    var resumo = el('span', '', (idx.inicio + 1) + '–' + idx.fim + ' de ' + itens.length);
    var tamanho = el('select');
    tamanho.setAttribute('aria-label', 'Itens por página');
    [10, 20, 50].forEach(function (n) {
      var op = el('option', '', n + ' por página'); op.value = n;
      if (n === estado.tamanho) op.selected = true;
      tamanho.appendChild(op);
    });
    tamanho.addEventListener('change', function () {
      estado.tamanho = parseInt(tamanho.value, 10); estado.pagina = 1; aprimorarTelas();
    });
    function botao(rotulo, pagina, desabilitado) {
      var b = el('button', '', rotulo); b.type = 'button'; b.disabled = !!desabilitado;
      b.addEventListener('click', function () { estado.pagina = pagina; aprimorarTelas(); });
      return b;
    }
    var ir = el('input'); ir.type = 'number'; ir.min = '1'; ir.max = String(idx.paginas);
    ir.value = String(idx.atual); ir.setAttribute('aria-label', 'Ir para a página');
    ir.addEventListener('change', function () {
      estado.pagina = parseInt(ir.value, 10) || 1; aprimorarTelas();
    });
    caixa.append(resumo, tamanho,
      botao('‹ Anterior', idx.atual - 1, idx.atual <= 1), ir,
      el('span', '', 'de ' + idx.paginas),
      botao('Próxima ›', idx.atual + 1, idx.atual >= idx.paginas));
  }
  function aprimorarPaginacao() {
    document.querySelectorAll('[id^="lista-"]').forEach(function (lista) {
      if (LISTAS_SEM_PAGINACAO.indexOf(lista.id) >= 0) return;
      if (lista.closest('#tab-dashboard')) return;
      var tabela = lista.querySelector(':scope > table, :scope > div > table');
      if (tabela) {
        paginarItens(lista.id, Array.prototype.slice.call(tabela.querySelectorAll('tbody tr')), lista);
        return;
      }
      var itens = Array.prototype.slice.call(lista.children).filter(function (n) {
        return n.nodeType === 1 && !n.classList.contains('art-paginacao');
      });
      paginarItens(lista.id, itens, lista);
    });
    document.querySelectorAll('.content table').forEach(function (tabela, i) {
      if (tabela.closest('[id^="lista-"]')) return;
      paginarItens('tabela-' + (tabela.id || i),
        Array.prototype.slice.call(tabela.querySelectorAll('tbody tr')), tabela);
    });
  }

  /* ---------- Botões animados e outline em todas as telas ---------- */
  var ultimoConfirmar = null;
  function aprimorarBotoes() {
    document.querySelectorAll('.content button, [id^="modal"] button, #tab-perfil button').forEach(function (btn) {
      if (btn.dataset.artBotao) return;
      btn.dataset.artBotao = '1';
      var texto = btn.textContent.trim().toLowerCase();
      var onclick = btn.getAttribute('onclick') || '';
      var ehExcluir = /excluir|deletar|remover|apagar/.test(texto)
        || /deletar|excluir|remover/.test(onclick)
        || !!btn.querySelector('.fa-trash, .fa-trash-can');
      if (ehExcluir) {
        btn.classList.add('art-delete');
        if (!btn.title) btn.title = 'Excluir';
        if (!btn.getAttribute('aria-label')) btn.setAttribute('aria-label', 'Excluir');
        return;
      }
      var ehConfirmar = /salvar|confirmar|registrar venda|fechar caixa|concluir|finalizar|registrar|enviar|atualizar/.test(texto)
        || /salvar|confirmar|fecharCaixa|registrarVenda/.test(onclick);
      if (ehConfirmar) {
        btn.classList.add('art-confirm');
        btn.addEventListener('click', function () {
          /* Sem interceptar nem atrasar: Nível 0 e bilheteria intactos.
             O "feito" só aparece se vier toast de sucesso. */
          ultimoConfirmar = btn;
          btn.classList.add('art-confirmando');
          setTimeout(function () { btn.classList.remove('art-confirmando'); }, 4000);
        });
        return;
      }
      if (/sair|logout/.test(texto) || /fazerLogout/.test(onclick)) {
        btn.classList.add('art-btn-sair');
        return;
      }
      var classes = btn.className || '';
      if (/bg-zinc-100|bg-white|border/.test(classes) && !/bg-primary|bg-red|bg-emerald|bg-green|text-white/.test(classes)) {
        btn.classList.add('art-outline-hover');
      }
    });
  }
  function vigiarToast() {
    if (window.__artToastVigiado || typeof window.showToast !== 'function') return;
    window.__artToastVigiado = true;
    var original = window.showToast;
    window.showToast = function (mensagem, tipo) {
      var r = original.apply(this, arguments);
      if (ultimoConfirmar) {
        var btn = ultimoConfirmar;
        ultimoConfirmar = null;
        btn.classList.remove('art-confirmando');
        if (tipo !== 'erro') {
          var antes = btn.innerHTML;
          btn.classList.add('art-feito');
          btn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Feito';
          setTimeout(function () {
            btn.classList.remove('art-feito');
            btn.innerHTML = antes;
          }, animacoesLigadas() ? 1800 : 900);
        }
      }
      return r;
    };
  }

  /* ---------- Calendário, foto e dashboard com dado real ---------- */
  function aprimorarCalendarios() {
    document.querySelectorAll('.content h3, .content h4').forEach(function (h) {
      if (/calendário|agenda/i.test(h.textContent)) h.classList.add('art-calendario-cabecalho');
    });
  }
  function aprimorarFotos() {
    var preview = document.getElementById('perfil-foto-preview');
    if (preview && !preview.parentNode.classList.contains('art-foto-anel')) {
      var anel = el('span', 'art-foto-anel');
      preview.parentNode.insertBefore(anel, preview);
      anel.appendChild(preview);
    }
    if (preview) {
      var campos = document.querySelectorAll('#tab-perfil input:not([type="file"]):not([type="password"]), #tab-perfil select, #tab-perfil textarea');
      var preenchidos = 0;
      campos.forEach(function (c) { if (String(c.value || '').trim()) preenchidos++; });
      var pct = campos.length ? Math.round(preenchidos / campos.length * 100) : 0;
      var anelAtual = preview.parentNode;
      anelAtual.style.setProperty('--art-foto-progresso', pct);
      anelAtual.title = 'Cadastro ' + pct + '% preenchido';
    }
    document.querySelectorAll('#tab-plantel img.rounded-full, #iniciais-logado').forEach(function (img) {
      img.classList.add('art-foto-anel-img');
    });
  }
  function sparklineReal() {
    /* Sem série inventada: só desenha com os dados reais do gráfico
       do painel (interações dos últimos dias). Sem dado, sem linha. */
    var grafico = window.meuGraficoDash;
    var dados = grafico && grafico.data && grafico.data.datasets
      && grafico.data.datasets[0] && grafico.data.datasets[0].data;
    var canvasGrafico = document.getElementById('chartEvolucao');
    if (!dados || !dados.length || !canvasGrafico) return;
    var caixa = canvasGrafico.parentNode;
    var c = caixa.querySelector('.art-spark-real');
    if (!c) {
      c = el('canvas', 'art-spark-real');
      c.width = 560; c.height = 44;
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', 'Tendência real de interações dos últimos dias');
      caixa.appendChild(c);
    }
    var assinatura = dados.join(',');
    if (c.dataset.assinatura === assinatura) return;
    c.dataset.assinatura = assinatura;
    var ctx = c.getContext('2d'); if (!ctx) return;
    var cor = getComputedStyle(document.body).getPropertyValue('--art-primaria').trim() || '#166534';
    var max = Math.max.apply(null, dados.concat([1]));
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.strokeStyle = cor; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath();
    dados.forEach(function (v, i) {
      var x = 6 + i * ((c.width - 12) / Math.max(1, dados.length - 1));
      var y = c.height - 6 - (v / max) * (c.height - 14);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }


  /* ============================================================
     Layout Ardena (decisão do El, 24/12/2026)
     Sidebar flutuante com grupos/badges/usuário, topbar sem fundo,
     título grande, cartões 24px, botões pílula, tema escuro padrão
     e paleta B fixa. Só apresentação: fluxo/permissão intactos.
     ============================================================ */
  var GRUPOS_MENU = {
    'btn-tab-dashboard': 'Visão geral',
    'btn-tab-operacao': 'Operação', 'btn-tab-agenda': 'Operação',
    'btn-tab-pdca': 'Operação', 'btn-tab-plantel': 'Operação',
    'btn-tab-estoque': 'Operação',
    'btn-tab-propostas': 'Comercial', 'btn-tab-clientes': 'Comercial',
    'btn-tab-contratos': 'Comercial', 'btn-tab-financeiro': 'Comercial',
    'btn-tab-cliente': 'Comercial',
    'btn-tab-plantao': 'Parque', 'btn-tab-tratadores': 'Parque',
    'btn-tab-dna': 'Parque', 'btn-tab-duc': 'Parque',
    'btn-tab-saneamento': 'Parque', 'btn-tab-manutencao': 'Parque',
    'btn-tab-seguranca': 'Parque',
    'btn-tab-cea': 'Visitação', 'btn-tab-bilheteria': 'Visitação',
    'btn-tab-marketing': 'Visitação',
    'btn-tab-almoxarifado': 'Gestão', 'btn-tab-administracao': 'Gestão',
    'btn-tab-acabamento': 'Gestão', 'btn-tab-importador': 'Gestão',
    'btn-tab-voluntarios': 'Gestão',
    'btn-tab-falcoaria': 'Sistema', 'btn-tab-usuarios': 'Sistema',
    'btn-tab-config': 'Sistema'
  };
  var ORDEM_GRUPOS = ['Visão geral', 'Parque', 'Visitação', 'Operação',
    'Comercial', 'Gestão', 'Sistema'];
  var TITULOS_TELA = {
    'tab-dashboard': ['Painel de Controle', 'O dia do sistema em indicadores reais, sem número inventado.'],
    'tab-perfil': ['Meu cadastro', 'Seus dados, foto, senha e preferências de uso.'],
    'tab-operacao': ['Operação de campo', 'Check-in, visitas e registros da operação.'],
    'tab-agenda': ['Agenda', 'Missões e compromissos programados.'],
    'tab-pdca': ['Planos de ação', 'Melhorias acompanhadas do plano à verificação.'],
    'tab-propostas': ['Propostas comerciais', 'Da proposta ao contrato, sem perder o funil.'],
    'tab-clientes': ['Clientes', 'Carteira, contatos e histórico comercial.'],
    'tab-contratos': ['Contratos', 'Contratos ativos, vigências e responsáveis.'],
    'tab-financeiro': ['Financeiro', 'Lançamentos, recebimentos e extrato.'],
    'tab-plantel': ['Plantel', 'Animais, identidade e prontuário com acesso por perfil.'],
    'tab-estoque': ['Almoxarifado', 'Estoque, retiradas, devoluções e compras.'],
    'tab-falcoaria': ['Busca, relatórios e ajuda', 'Busca global, notificações, CSV e treinamento.'],
    'tab-cliente': ['Relatórios do cliente', 'Resultados apresentados ao cliente.'],
    'tab-usuarios': ['Acessos', 'Equipe, perfis e permissões deste sistema.'],
    'tab-config': instancia === 'pedi'
      ? ['Dados do parque', 'Identidade do parque e manual de uso.']
      : ['Configurações', 'Identidade da instância e manual de uso.'],
    'tab-plantao': ['Plantão DVB', 'Passagem de plantão por setor, com pendências visíveis.'],
    'tab-cea': ['CEA', 'Agendamentos, equipe, frequência, certificados e eventos.'],
    'tab-bilheteria': ['Bilheteria', 'PDV rápido: vender sem animação atrasando o caixa.'],
    'tab-marketing': ['Marketing e comunicação', 'Demandas, calendário editorial e ouvidoria.'],
    'tab-tratadores': ['Tratadores', 'Rotina, checklist e orientações do plantel.'],
    'tab-dna': ['DNA', 'Nutrição e Biotério, cada um com sua entrada na barra.'],
    'tab-almoxarifado': ['Almoxarifado', 'FEFO, requisições, compras e patrimônio.'],
    'tab-duc': ['DUC', 'Botânico, viveiro, trilhas e resíduos.'],
    'tab-manutencao': ['Manutenção', 'Ordens, preventivas, frota e Nível 0 sem atraso.'],
    'tab-saneamento': ['Saneamento', 'Água por recinto, medições e correções com trilha.'],
    'tab-administracao': ['Administração', 'Qualidade, POPs, contratos e financeiro do parque.'],
    'tab-seguranca': ['Segurança', 'EPI, emergência, escalas e pesquisas.'],
    'tab-acabamento': ['Busca, relatórios e ajuda', 'Busca global, notificações, CSV e treinamento.'],
    'tab-voluntarios': ['Voluntários e estágio', 'Demandas, documentos, presenças e horas.'],
    'tab-importador': ['Importador CSV', 'Prévia legível antes de confirmar qualquer importação.']
  };
  var BADGES_MENU = {
    'btn-tab-dashboard': ['notif-badge', 'alertas não lidos'],
    'btn-tab-agenda': ['dash-kpi-agenda', 'missões pendentes'],
    'btn-tab-estoque': ['card-critico', 'itens em estoque crítico'],
    'btn-tab-cea': ['parque-cea', 'agendamentos de hoje'],
    'btn-tab-bilheteria': ['parque-entradas', 'entradas de hoje'],
    'btn-tab-marketing': ['parque-marketing', 'demandas vencendo'],
    'btn-tab-tratadores': ['parque-rotina', 'pendências de rotina hoje'],
    'btn-tab-manutencao': ['parque-ocorrencias', 'ocorrências abertas'],
    'btn-tab-plantao': ['parque-passagens', 'passagens pendentes']
  };
  /* PEDI: navegação por setor (fronteiras do El, 29/12/2026). Só 5
     setores por hora, Painel Geral mais CEA, DVB, DNA, DUC e ADM;
     Saneamento na DUC, Vínculos no CEA, Almoxarifado, Manutenção e
     Segurança na ADM. É camada sobre o menu: rotas, favoritos,
     atalhos e preferências não mudam. Para desmembrar um setor
     depois, basta mover a tela de lista aqui. Meu cadastro segue no
     menu do usuário, fora da barra, com casa declarada no Painel
     Geral para o destaque. Ouvidoria dentro de
     Marketing/comunicação. Subdivisões separadas na barra (El,
     29/12/2026): no DNA, Nutrição (btn-tab-dna, id antigo para
     favorito/tela inicial continuarem) e Biotério (btn-tab-bioterio)
     abrem direto na sua aba da tela tab-dna; na DVB, Biologia
     (Plantel, Tratadores, Importador) e Veterinária (Plantão DVB e
     ficha clínica pelo plantel) são itens próprios sobre as telas
     existentes, sem rota nova. */
  var SETORES_PEDI = {
    'Painel Geral': ['dashboard', 'acabamento', 'perfil'],
    /* CEA nível 1 só na barra (El, 29/12/2026): Agenda e modalidades,
       Pessoas, Materiais e público. Telas antigas são nível 2 nas
       pílulas; ids btn-tab-cea e btn-vol-* ficam no DOM. Mapa sem
       órfãos: Agenda = agendamentos/modalidades/eventos; Pessoas =
       Voluntários, ESO e Extracurriculares, Estagiários, equipe/escala
       e certificados; Materiais e público = biofatos/jogos,
       empréstimos, relatórios de público e uso de imagem. */
    'CEA': ['cea-agenda', 'cea-pessoas', 'cea-materiais'],
    'DVB': ['sub-biologia', 'plantel', 'tratadores',
      'sub-veterinaria', 'plantao'],
    'DNA': ['dna', 'bioterio'],
    'DUC': ['duc', 'trilhas', 'saneamento', 'residuos'],
    /* ADM nível 1 só na barra (El, 29/12/2026): Gestão e financeiro,
       Público e receita, Infraestrutura e apoio. As telas antigas são
       nível 2, alcançáveis pelas pílulas no topo da tela; os ids
       btn-tab-* continuam no DOM para favorito, atalho e tela inicial
       salvos seguirem valendo. Mapa sem órfãos: Gestão = Administração,
       Acessos, Configurações; Público = Bilheteria, Marketing/ouvidoria;
       Infra = Almoxarifado, Manutenção, Segurança, Importador CSV. */
    'ADM': ['adm-gestao', 'adm-publico', 'adm-infra']
  };
  var ICONES_SETOR = {
    'Painel Geral': 'fa-chart-column', 'CEA': 'fa-graduation-cap',
    'DVB': 'fa-feather', 'DNA': 'fa-utensils', 'DUC': 'fa-tree',
    'ADM': 'fa-briefcase'
  };
  var setorAbertoPedi = null; /* null = ainda nao decidido; '' = nenhum */
  var ultimaTelaSetor = '';
  var ORDEM_MENU_PEDI = [];
  if (instancia === 'pedi') {
    Object.keys(SETORES_PEDI).forEach(function (setor) {
      SETORES_PEDI[setor].forEach(function (tela) {
        ORDEM_MENU_PEDI.push(tela);
        GRUPOS_MENU['btn-tab-' + tela] = setor;
        GRUPOS_MENU['btn-' + tela] = setor;
      });
    });
    GRUPOS_MENU['btn-tab-voluntarios'] = 'CEA';
    ['cea', 'vol-0', 'vol-1', 'vol-2'].forEach(function (tela) {
      GRUPOS_MENU['btn-tab-' + tela] = 'CEA';
      GRUPOS_MENU['btn-' + tela] = 'CEA';
    });
    ['administracao', 'usuarios', 'config', 'bilheteria', 'marketing',
     'almoxarifado', 'manutencao', 'seguranca', 'importador']
      .forEach(function (tela) {
        GRUPOS_MENU['btn-tab-' + tela] = 'ADM';
        GRUPOS_MENU['btn-' + tela] = 'ADM';
      });
    ORDEM_GRUPOS = Object.keys(SETORES_PEDI);
  }
  function posicaoMenu(id) {
    var i = ORDEM_MENU_PEDI.indexOf(
      String(id).replace('btn-tab-', '').replace('btn-', ''));
    return i < 0 ? 99 : i;
  }
  function doGrupoNaOrdem(links, grupo) {
    var lista = links.filter(function (l) { return grupoDoMenu(l.id) === grupo; });
    if (instancia === 'pedi') lista.sort(function (a, b) { return posicaoMenu(a.id) - posicaoMenu(b.id); });
    return lista;
  }
  function grupoDoMenu(id) {
    if (instancia !== 'pedi' && id === 'btn-tab-plantel') return 'Operação';
    return GRUPOS_MENU[id] || (instancia === 'pedi' ? 'Painel Geral' : 'Sistema');
  }
  function setorDaTela(tabId) {
    return grupoDoMenu('btn-' + String(tabId || ''));
  }
  function tomStatus(texto) {
    var t = String(texto || '').trim().toLowerCase();
    if (/^(ativo|ativa|aprovado|aprovada|conclu[ií]do|conclu[ií]da|pago|paga|ok|liberado|liberada|presente|feito)$/.test(t)) return 'ok';
    if (/^(pendente|aguardando|em andamento|aberto|aberta|vencendo|atenção|alerta)$/.test(t)) return 'atencao';
    if (/^(cancelado|cancelada|recusado|recusada|vencido|vencida|cr[ií]tico|cr[ií]tica|erro|inativo|inativa)$/.test(t)) return 'perigo';
    if (/^(rascunho|arquivado|arquivada|informa[cç][aã]o)$/.test(t)) return 'neutro';
    return '';
  }
  function variacaoPercentual(atual, anterior) {
    var a = Number(atual); var b = Number(anterior);
    if (!isFinite(a) || !isFinite(b) || b === 0) return null;
    return Math.round(((a - b) / Math.abs(b)) * 100);
  }
  function dadosDonut(pares) {
    var itens = (pares || []).filter(function (p) {
      return p && p[1] != null && p[1] !== '';
    }).map(function (p) {
      return { rotulo: p[0], valor: Number(p[1]) };
    }).filter(function (p) { return isFinite(p.valor) && p.valor >= 0; });
    var total = itens.reduce(function (s, p) { return s + p.valor; }, 0);
    itens.forEach(function (p) {
      p.percentual = total ? Math.round((p.valor / total) * 100) : 0;
    });
    return { itens: itens, total: total };
  }
  function numeroExibido(id) {
    var n = document.getElementById(id);
    if (!n) return null;
    var texto = String(n.textContent || '').trim();
    if (!texto || texto === '—' || texto === '-') return null;
    var m = texto.replace(/\./g, '').match(/-?\d+(?:,\d+)?/);
    return m ? Number(m[0].replace(',', '.')) : null;
  }
  function aplicarTemaArdena() {
    var tema = 'dark';
    try { tema = localStorage.getItem(window.chaveArtemis('tema')) || 'dark'; } catch (e) {}
    var escuro = tema !== 'light';
    if (document.documentElement && document.documentElement.classList) {
      document.documentElement.classList.toggle('dark', escuro);
      document.documentElement.dataset.tema = escuro ? 'dark' : 'light';
    }
    if (document.body && document.body.classList) {
      document.body.classList.toggle('dark', escuro);
      document.body.dataset.tema = escuro ? 'dark' : 'light';
    }
    return escuro ? 'dark' : 'light';
  }
  function itemVisivel(item) {
    return item.style.display !== 'none' && !item.classList.contains('hidden');
  }
  function aplicarSetoresPedi(links) {
    if (instancia !== 'pedi') return;
    if (setorAbertoPedi === null) {
      var ativo = links.filter(function (l) {
        return l.classList && l.classList.contains('nav-active');
      })[0];
      setorAbertoPedi = ativo ? grupoDoMenu(ativo.id) : 'Painel Geral';
    }
    document.querySelectorAll('#sidebar-menu .art-setor-item').forEach(function (btn) {
      var aberto = btn.dataset.grupo === setorAbertoPedi;
      btn.classList.toggle('art-setor-aberto', aberto);
      btn.setAttribute('aria-expanded', String(aberto));
    });
    links.forEach(function (l) {
      l.classList.toggle('art-setor-fechado',
        grupoDoMenu(l.id) !== setorAbertoPedi);
    });
  }
  function botaoSetorPedi(grupo) {
    var btn = el('button', 'art-setor-item art-grupo-menu');
    btn.type = 'button';
    btn.dataset.grupo = grupo;
    btn.dataset.tooltip = grupo;
    btn.setAttribute('aria-label', 'Setor ' + grupo);
    btn.setAttribute('aria-expanded', 'false');
    var nome = el('span', 'menu-text art-setor-nome', grupo);
    var seta = icone('fa-chevron-down');
    seta.className += ' art-setor-seta';
    btn.append(icone(ICONES_SETOR[grupo] || 'fa-layer-group'), nome, seta);
    btn.addEventListener('click', function () {
      setorAbertoPedi = setorAbertoPedi === grupo ? '' : grupo;
      aplicarSetoresPedi(Array.prototype.slice.call(
        document.querySelectorAll('#sidebar-menu .sidebar-link')));
      sincronizarTelaArdena(false);
    });
    return btn;
  }
  function organizarMenuArdena() {
    var nav = document.getElementById('sidebar-menu');
    if (!nav || !nav.appendChild) return;
    var links = Array.prototype.slice.call(
      document.querySelectorAll('#sidebar-menu .sidebar-link'));
    if (!links.length) return;
    links.forEach(function (link) { link.dataset.grupo = grupoDoMenu(link.id); });
    var desejada = [];
    ORDEM_GRUPOS.forEach(function (grupo) {
      var doGrupo = doGrupoNaOrdem(links, grupo);
      if (!doGrupo.length) return;
      desejada.push('grupo:' + grupo);
      doGrupo.forEach(function (l) { desejada.push(l.id); });
    });
    links.filter(function (l) { return desejada.indexOf(l.id) < 0; })
      .forEach(function (l) { desejada.push(l.id); });
    var atual = Array.prototype.slice.call(nav.children || []).map(function (n) {
      return n.classList && n.classList.contains('art-grupo-menu')
        ? 'grupo:' + n.dataset.grupo : n.id;
    }).filter(Boolean);
    /* Autocorrecao (29/12/2026): rotulo antigo em div, na ordem certa,
       fazia atual === desejada e o botao de setor nunca nascia. No PEDI
       todo grupo com tela precisa do botao; div antiga e substituida. */
    var rotuloAntigo = instancia === 'pedi' && Array.prototype.slice
      .call(nav.children || []).some(function (n) {
        return n.classList && n.classList.contains('art-grupo-menu')
          && !n.classList.contains('art-setor-item');
      });
    var faltaBotao = instancia === 'pedi' && ORDEM_GRUPOS.some(function (grupo) {
      return doGrupoNaOrdem(links, grupo).length
        && !Array.prototype.slice.call(nav.children || []).some(function (n) {
          return n.classList && n.classList.contains('art-setor-item')
            && n.dataset.grupo === grupo;
        });
    });
    if (atual.join('|') !== desejada.join('|') || rotuloAntigo || faltaBotao) {
      ORDEM_GRUPOS.forEach(function (grupo) {
        var doGrupo = doGrupoNaOrdem(links, grupo);
        if (!doGrupo.length) return;
        var rotulo = null;
        Array.prototype.slice.call(nav.children || []).forEach(function (n) {
          if (n.classList && n.classList.contains('art-grupo-menu')
            && n.dataset.grupo === grupo) rotulo = n;
        });
        if (rotulo && instancia === 'pedi'
          && !rotulo.classList.contains('art-setor-item')) {
          if (rotulo.remove) rotulo.remove();
          else if (rotulo.parentNode) rotulo.parentNode.removeChild(rotulo);
          rotulo = null;
        }
        if (!rotulo) {
          if (instancia === 'pedi') {
            rotulo = botaoSetorPedi(grupo);
          } else {
            rotulo = el('div', 'art-grupo-menu', grupo);
            rotulo.dataset.grupo = grupo;
            rotulo.setAttribute('aria-hidden', 'true');
          }
        }
        nav.appendChild(rotulo);
        doGrupo.forEach(function (l) { nav.appendChild(l); });
      });
      links.forEach(function (l) {
        if (desejada.indexOf(l.id) >= 0 && l.parentNode !== nav) nav.appendChild(l);
      });
    }
    /* Subdivisão segue o alvo: perfil sem a tela não vê a entrada. */
    [['btn-sub-biologia', 'btn-tab-plantel'],
     ['btn-sub-veterinaria', 'btn-tab-plantao'],
     ['btn-tab-bioterio', 'btn-tab-dna'],
     ['btn-tab-trilhas', 'btn-tab-duc'],
     ['btn-tab-residuos', 'btn-tab-duc'],
     ['btn-adm-gestao', 'btn-tab-administracao'],
     ['btn-adm-publico', 'btn-tab-bilheteria'],
     ['btn-adm-infra', 'btn-tab-almoxarifado'],
     ['btn-cea-agenda', 'btn-tab-cea'],
     ['btn-cea-pessoas', 'btn-vol-0'],
     ['btn-cea-materiais', 'btn-tab-cea']].forEach(function (par) {
      var entrada = document.getElementById(par[0]);
      var alvo = document.getElementById(par[1]);
      if (entrada) entrada.style.display = alvo && itemVisivel(alvo) ? '' : 'none';
    });
    Array.prototype.slice.call(nav.querySelectorAll
      ? nav.querySelectorAll('.art-grupo-menu') : []).forEach(function (rotulo) {
      var algum = links.some(function (l) {
        return grupoDoMenu(l.id) === rotulo.dataset.grupo && itemVisivel(l);
      });
      rotulo.style.display = algum ? '' : 'none';
    });
    if (instancia === 'pedi') {
      ['btn-tab-administracao', 'btn-tab-usuarios', 'btn-tab-config',
       'btn-tab-bilheteria', 'btn-tab-marketing', 'btn-tab-almoxarifado',
       'btn-tab-manutencao', 'btn-tab-seguranca', 'btn-tab-importador',
       'btn-tab-cea', 'btn-vol-0', 'btn-vol-1', 'btn-vol-2']
        .forEach(function (id) {
          var n2 = document.getElementById(id);
          if (n2) n2.classList.add('art-nivel2');
        });
      nav.dataset.camadaSetores = 'v49';
      if (document.documentElement && document.documentElement.dataset) {
        document.documentElement.dataset.camadaSetores = 'v49';
      }
    }
    aplicarSetoresPedi(links);
    if (!nav.querySelector || !nav.querySelector('.art-nav-pill')) {
      var pill = el('span', 'art-nav-pill');
      pill.setAttribute('aria-hidden', 'true');
      if (nav.insertBefore && nav.firstChild) nav.insertBefore(pill, nav.firstChild);
      else nav.appendChild(pill);
    }
  }
  function atualizarBadgesMenu() {
    document.querySelectorAll('#sidebar-menu .sidebar-link').forEach(function (link) {
      var fonte = BADGES_MENU[link.id];
      var badge = null;
      Array.prototype.slice.call(link.children || []).forEach(function (n) {
        if (n.classList && n.classList.contains('art-menu-badge')) badge = n;
      });
      if (!fonte) { if (badge) badge.hidden = true; return; }
      var valor = numeroExibido(fonte[0]);
      if (!badge) {
        badge = el('span', 'art-menu-badge');
        link.appendChild(badge);
      }
      if (valor == null || valor <= 0) { badge.hidden = true; return; }
      badge.hidden = false;
      var badgeTexto = valor > 99 ? '99+' : String(Math.round(valor));
      if (badge.textContent !== badgeTexto) badge.textContent = badgeTexto;
      badge.title = Math.round(valor) + ' ' + fonte[1];
      badge.setAttribute('aria-label', badge.title);
    });
  }
  function atualizarRodapeUsuario() {
    var sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    var rodape = null;
    Array.prototype.slice.call(sidebar.children || []).forEach(function (n) {
      if (n.classList && n.classList.contains('art-sidebar-rodape')) rodape = n;
    });
    if (!rodape) return;
    var usuario = null;
    Array.prototype.slice.call(rodape.children || []).forEach(function (n) {
      if (n.classList && n.classList.contains('art-sidebar-usuario')) usuario = n;
    });
    if (!usuario) {
      usuario = el('button', 'art-sidebar-usuario');
      usuario.type = 'button';
      usuario.setAttribute('aria-label', 'Abrir meu cadastro');
      var avatar = el('span', 'art-sidebar-avatar', 'A');
      var textos = el('span', 'art-sidebar-usuario-textos');
      textos.append(el('strong', 'menu-text', 'Usuário'),
        el('small', 'menu-text', ''));
      usuario.append(avatar, textos);
      usuario.addEventListener('click', function () {
        if (window.showTab) showTab('tab-perfil');
        document.body.classList.remove('sidebar-aberta');
      });
      if (rodape.insertBefore && rodape.firstChild) {
        rodape.insertBefore(usuario, rodape.firstChild);
      } else rodape.appendChild(usuario);
    }
    var nome = document.getElementById('nome-logado-header');
    var cargo = document.getElementById('perfil-cargo-header');
    var iniciais = document.getElementById('iniciais-logado');
    var nomeTexto = nome && nome.textContent.trim() ? nome.textContent.trim() : 'Usuário';
    var cargoTexto = cargo ? cargo.textContent.trim() : '';
    var avatarEl = usuario.querySelector ? usuario.querySelector('.art-sidebar-avatar') : null;
    var nomeEl = usuario.querySelector ? usuario.querySelector('strong') : null;
    var cargoEl = usuario.querySelector ? usuario.querySelector('small') : null;
    if (avatarEl) {
      var avatarTexto = iniciais && iniciais.textContent.trim()
        ? iniciais.textContent.trim().slice(0, 2).toUpperCase()
        : nomeTexto.split(/\s+/).map(function (p) { return p[0]; }).join('').slice(0, 2).toUpperCase();
      if (avatarEl.textContent !== avatarTexto) avatarEl.textContent = avatarTexto;
    }
    if (nomeEl && nomeEl.textContent !== nomeTexto) nomeEl.textContent = nomeTexto;
    if (cargoEl && cargoEl.textContent !== cargoTexto) cargoEl.textContent = cargoTexto;
  }
  function dataTopoArdena() {
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Fortaleza', weekday: 'short',
        day: '2-digit', month: 'short'
      }).format(new Date()).replace('.', '');
    } catch (e) { return ''; }
  }
  function montarTopoArdena() {
    var header = document.querySelector('header');
    if (!header) return;
    header.classList.add('art-topbar-ardena');
    if (!header.querySelector || !header.querySelector('.art-breadcrumb')) {
      var breadcrumb = el('nav', 'art-breadcrumb');
      breadcrumb.setAttribute('aria-label', 'Você está em');
      breadcrumb.append(el('span', 'art-breadcrumb-raiz',
        instancia === 'pedi' ? 'Ártemis PEDI' : 'Ártemis Silvestre'),
        el('span', 'art-breadcrumb-sep', '›'),
        el('strong', 'art-breadcrumb-atual', 'Painel de Controle'));
      var titulo = document.getElementById('page-title');
      if (titulo && titulo.parentNode && titulo.parentNode.insertBefore) {
        titulo.parentNode.insertBefore(breadcrumb, titulo);
      } else if (header.children && header.children[0] && header.children[0].appendChild) {
        header.children[0].appendChild(breadcrumb);
      } else header.appendChild(breadcrumb);
    }
    if (!header.querySelector || !header.querySelector('.art-data-topo')) {
      var data = el('span', 'art-data-topo', dataTopoArdena());
      data.title = 'Data de hoje no Recife';
      var acoes = header.querySelector ? header.querySelector('.art-topo-acoes') : null;
      if (acoes && acoes.parentNode && acoes.parentNode.insertBefore) {
        acoes.parentNode.insertBefore(data, acoes);
      } else if (header.children && header.children[1]
        && header.children[1].insertBefore && header.children[1].firstChild) {
        header.children[1].insertBefore(data, header.children[1].firstChild);
      } else header.appendChild(data);
    } else {
      var dataAtual = header.querySelector('.art-data-topo');
      if (dataAtual && dataAtual.textContent !== dataTopoArdena()) dataAtual.textContent = dataTopoArdena();
    }
    if (header.querySelectorAll) {
      header.querySelectorAll('button').forEach(function (btn) {
        var onclick = btn.getAttribute ? (btn.getAttribute('onclick') || '') : '';
        if (/openSearch/.test(onclick)) {
          btn.classList.add('art-busca-pill');
          if (!btn.querySelector || !btn.querySelector('kbd')) {
            btn.appendChild(el('kbd', 'art-kbd', '⌘K'));
          }
          btn.setAttribute('aria-label', 'Buscar na plataforma (Ctrl+K ou Command+K)');
        }
        if (/toggleNotif/.test(onclick)) btn.classList.add('art-sino-ardena');
        if (/toggleDropdown/.test(onclick)) btn.classList.add('art-avatar-topo');
      });
    }
  }
  function rotuloTela(id) {
    return (TITULOS_TELA[id] || ['Ártemis', ''])[0];
  }
  function acaoPrimariaHero(aba) {
    if (!aba) return;
    if (aba.id === 'tab-perfil') {
      var salvar = document.getElementById('btn-salvar-perfil');
      if (salvar) { salvar.scrollIntoView({ block: 'center' }); salvar.focus(); return; }
    }
    var botoes = aba.querySelectorAll ? aba.querySelectorAll('button') : [];
    for (var i = 0; i < botoes.length; i++) {
      var b = botoes[i];
      if (b.closest && b.closest('.art-page-hero')) continue;
      if (b.closest && b.closest('details:not([open])')) continue;
      if (/^(novo|nova|adicionar|cadastrar|registrar|agendar|firmar)/i.test(b.textContent.trim())
        && b.offsetParent !== null) { b.click(); return; }
    }
    var campo = aba.querySelector
      ? aba.querySelector('form input, form select, input:not([type=hidden]), select, textarea')
      : null;
    if (campo) {
      var recolhido = campo.closest('details');
      if (recolhido) recolhido.open = true;
      campo.scrollIntoView({ behavior: animacoesLigadas() ? 'smooth' : 'auto', block: 'center' });
      campo.focus();
    } else if (window.showToast) {
      showToast('Esta tela não tem cadastro direto; use os cartões dela.');
    }
  }
  function aprimorarCabecalhosTelas() {
    document.querySelectorAll('.content').forEach(function (aba) {
      if (!aba.id || (aba.querySelector && aba.querySelector('.art-page-hero'))) return;
      var info = TITULOS_TELA[aba.id] || [rotuloTela(aba.id), ''];
      var hero = el('div', 'art-page-hero');
      var textos = el('div', 'art-page-hero-textos');
      textos.append(el('span', 'art-page-eyebrow',
        (instancia === 'pedi' ? 'Ártemis PEDI' : 'Ártemis Silvestre')
        + ' · ' + grupoDoMenu('btn-' + aba.id)),
        el('h1', 'art-page-title', info[0]),
        el('p', 'art-page-subtitle', info[1]));
      var primaria = el('button', 'art-btn-outline art-btn-cheio art-page-primary');
      primaria.type = 'button';
      primaria.append(icone(aba.id === 'tab-dashboard' ? 'fa-rotate' : 'fa-plus'),
        el('span', null, aba.id === 'tab-dashboard' ? ' Atualizar'
          : aba.id === 'tab-bilheteria' ? ' Nova venda'
          : aba.id === 'tab-perfil' ? ' Salvar cadastro' : ' Novo'));
      primaria.setAttribute('aria-label', primaria.textContent.trim() + ' em ' + info[0]);
      primaria.addEventListener('click', function () {
        if (aba.id === 'tab-dashboard') {
          sincronizarTelaArdena(false);
          if (window.showToast) showToast('Painel atualizado com os dados já carregados.');
        } else acaoPrimariaHero(aba);
      });
      // Vínculos já tem + Novo vínculo no contexto do grupo; sem genérico duplicado.
      if (aba.id === 'tab-voluntarios') hero.append(textos);
      else hero.append(textos, primaria);
      if (aba.insertBefore && aba.firstChild) aba.insertBefore(hero, aba.firstChild);
      else aba.appendChild(hero);
    });
  }
  function aprimorarAbasPilula() {
    document.querySelectorAll('.content button').forEach(function (btn) {
      var onclick = btn.getAttribute ? (btn.getAttribute('onclick') || '') : '';
      var ehAba = /^btn-view-/.test(btn.id || '') || /mudarView\(/.test(onclick)
        || (btn.hasAttribute && (btn.hasAttribute('data-aba') || btn.hasAttribute('data-tab')));
      if (!ehAba) return;
      btn.classList.add('art-aba-pilula');
      if (btn.parentNode && btn.parentNode.classList) {
        btn.parentNode.classList.add('art-abas-pilula');
      }
    });
  }
  function aprimorarStatusChips() {
    document.querySelectorAll('.content span, .content small').forEach(function (n) {
      if (n.children && n.children.length) return;
      if (n.classList.contains('art-menu-badge')
        || n.classList.contains('art-status-chip')) return;
      var tom = tomStatus(n.textContent);
      if (!tom) return;
      n.classList.add('art-status-chip');
      n.dataset.tom = tom;
    });
  }
  function corInstancia() {
    if (paletaAplicada === 'roxo-premium') return '#a855f7';
    if (paletaAplicada === 'verde-azulado-violeta') return '#14b8a6';
    return instancia === 'pedi' ? '#22c55e' : '#f59e0b';
  }
  function aprimorarGraficoArdena() {
    var grafico = window.meuGraficoDash;
    if (!grafico || !grafico.data || !grafico.data.datasets
      || !grafico.data.datasets.length) return;
    var dados = grafico.data.datasets[0].data || [];
    var assinatura = dados.join(',') + '|' + temaAssinatura();
    if (grafico.__artArdena === assinatura) return;
    grafico.__artArdena = assinatura;
    var max = Math.max.apply(null, dados.concat([0]));
    var cor = corInstancia();
    grafico.data.datasets[0].type = 'bar';
    grafico.data.datasets[0].backgroundColor = dados.map(function (v) {
      return v === max && max > 0 ? cor
        : paletaAplicada === 'roxo-premium' ? 'rgba(168,85,247,.35)'
        : paletaAplicada === 'verde-azulado-violeta' ? 'rgba(20,184,166,.35)'
        : (instancia === 'pedi' ? 'rgba(34,197,94,.35)' : 'rgba(245,158,11,.35)');
    });
    grafico.data.datasets[0].borderColor = cor;
    grafico.data.datasets[0].borderRadius = 999;
    grafico.data.datasets[0].maxBarThickness = 34;
    if (grafico.data.datasets[1]) {
      grafico.data.datasets[1].type = 'line';
      grafico.data.datasets[1].pointRadius = (grafico.data.datasets[1].data || [])
        .map(function (v) {
          return v === Math.max.apply(null,
            (grafico.data.datasets[1].data || []).concat([0])) && v > 0 ? 6 : 3;
        });
    }
    // Mexe na configuração, não em grafico.options: reatribuir o proxy do
    // Chart.js a ele mesmo estourava a pilha ("Maximum call stack").
    var escalas = grafico.config && grafico.config.options && grafico.config.options.scales;
    if (escalas) {
      ['x', 'y'].forEach(function (eixo) {
        escalas[eixo] = escalas[eixo] || {};
        escalas[eixo].ticks = escalas[eixo].ticks || {};
        escalas[eixo].ticks.color =
          document.body.classList.contains('dark') ? '#a1a1aa' : '#52525b';
      });
    }
    if (grafico.update) grafico.update('none');
    var canvas = document.getElementById('chartEvolucao');
    if (!canvas || !canvas.parentNode) return;
    var chip = canvas.parentNode.querySelector
      ? canvas.parentNode.querySelector('.art-kpi-variacao') : null;
    if (!chip) {
      chip = el('span', 'art-kpi-variacao');
      canvas.parentNode.insertBefore(chip, canvas);
    }
    var atual = dados.length ? Number(dados[dados.length - 1]) : 0;
    var anterior = dados.length > 1 ? Number(dados[dados.length - 2]) : 0;
    var variacao = variacaoPercentual(atual, anterior);
    chip.textContent = variacao == null
      ? 'Interações hoje: ' + atual + ' · ontem: ' + anterior
      : (variacao >= 0 ? '▲ ' : '▼ ') + Math.abs(variacao)
        + '% de interações vs. ontem (' + atual + ' hoje)';
    chip.dataset.tom = variacao == null ? 'neutro' : variacao >= 0 ? 'ok' : 'atencao';
  }
  function temaAssinatura() {
    return (document.body && document.body.classList.contains('dark') ? 'dark' : 'light')
      + ':' + paletaAplicada;
  }
  function desenharDonut(canvas, dados) {
    if (!canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var cores = paletaAplicada === 'roxo-premium'
      ? ['#a855f7', '#ec4899', '#38bdf8', '#f59e0b', '#22c55e']
      : paletaAplicada === 'verde-azulado-violeta'
        ? ['#14b8a6', '#8b5cf6', '#38bdf8', '#f59e0b', '#f472b6']
        : instancia === 'pedi'
          ? ['#22c55e', '#0ea5e9', '#f59e0b', '#a78bfa', '#f472b6']
          : ['#f59e0b', '#22c55e', '#38bdf8', '#a78bfa', '#f472b6'];
    var centro = canvas.width / 2;
    var raio = centro - 18;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 34;
    ctx.strokeStyle = document.body.classList.contains('dark')
      ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.08)';
    ctx.beginPath(); ctx.arc(centro, centro, raio, 0, Math.PI * 2); ctx.stroke();
    if (!dados.total) return;
    var maior = Math.max.apply(null, dados.itens.map(function (i) { return i.valor; }));
    var inicio = -Math.PI / 2;
    dados.itens.forEach(function (item, i) {
      if (!item.valor) return;
      var fim = inicio + (item.valor / dados.total) * Math.PI * 2;
      ctx.strokeStyle = cores[i % cores.length];
      ctx.lineWidth = item.valor === maior ? 42 : 34;
      ctx.beginPath(); ctx.arc(centro, centro, raio, inicio, fim); ctx.stroke();
      inicio = fim;
    });
  }
  function aprimorarDonutArdena() {
    var dash = document.getElementById('tab-dashboard');
    if (!dash) return;
    var pares = null;
    var titulo = '';
    if (instancia === 'pedi') {
      var ids = [['Ocorrências abertas', 'parque-ocorrencias'],
        ['Rotina pendente', 'parque-rotina'],
        ['Marketing vencendo', 'parque-marketing'],
        ['Plantão pendente', 'parque-passagens']];
      if (ids.some(function (p) { return numeroExibido(p[1]) == null; })) return;
      pares = ids.map(function (p) { return [p[0], numeroExibido(p[1])]; });
      titulo = 'Pendências de hoje';
    } else {
      var grafico = window.meuGraficoDash;
      var series = grafico && grafico.data && grafico.data.datasets;
      if (!series || series.length < 2) return;
      pares = [['Interações', (series[0].data || []).reduce(function (s, v) {
          return s + (Number(v) || 0);
        }, 0)],
        ['Capturas', (series[1].data || []).reduce(function (s, v) {
          return s + (Number(v) || 0);
        }, 0)]];
      titulo = 'Campo nos últimos 7 dias';
    }
    var dados = dadosDonut(pares);
    var assinatura = titulo + '|' + dados.itens.map(function (i) {
      return i.rotulo + ':' + i.valor;
    }).join('|') + '|' + temaAssinatura();
    var card = dash.querySelector ? dash.querySelector('.art-donut-card') : null;
    if (card && card.dataset.assinatura === assinatura) return;
    if (!card) {
      card = el('section', 'art-donut-card card');
      card.setAttribute('aria-label', titulo);
      var ancora = document.getElementById('dash-executivo')
        || document.getElementById('dash-parque')
        || document.getElementById('dash-falcoaria');
      if (ancora && ancora.parentNode && ancora.nextSibling) {
        ancora.parentNode.insertBefore(card, ancora.nextSibling);
      } else dash.appendChild(card);
    }
    card.dataset.assinatura = assinatura;
    card.innerHTML = '';
    var cab = el('div', 'art-donut-cabecalho');
    cab.append(el('h3', '', titulo),
      el('span', 'art-donut-fonte', 'dados exibidos no painel'));
    var corpo = el('div', 'art-donut-corpo');
    var graficoBox = el('div', 'art-donut-grafico');
    var canvas = el('canvas', 'art-donut-canvas');
    canvas.width = 220; canvas.height = 220;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', titulo + ': total ' + dados.total);
    var centro = el('div', 'art-donut-centro');
    centro.append(el('strong', '', String(dados.total)), el('small', '', 'total'));
    graficoBox.append(canvas, centro);
    var legenda = el('ul', 'art-donut-legenda');
    dados.itens.forEach(function (item, i) {
      var li = el('li');
      var ponto = el('span', 'art-donut-ponto');
      ponto.dataset.indice = String(i);
      li.append(ponto, el('span', '', item.rotulo),
        el('strong', '', item.valor + ' · ' + item.percentual + '%'));
      legenda.appendChild(li);
    });
    corpo.append(graficoBox, legenda);
    card.append(cab, corpo);
    desenharDonut(canvas, dados);
  }
  /* Painel de Controle na referência Ardena (pedido do El ao ver o
     publicado): título+subtítulo, abas pílula, 4 KPIs no topo,
     barras ao lado do donut e atividade recente embaixo. Só move
     cartões já existentes e lê contagens já exibidas/carregadas;
     nenhum número é inventado e nenhum corte de perfil é furado. */
  function filhoComClasse(pai, classe) {
    var achado = null;
    Array.prototype.slice.call((pai && pai.children) || []).forEach(function (n) {
      if (!achado && n.classList && n.classList.contains(classe)) achado = n;
    });
    return achado;
  }
  function garantirEstruturaPainel(dash) {
    var hero = dash.querySelector ? dash.querySelector('.art-page-hero') : null;
    var abas = filhoComClasse(dash, 'art-dash-abas');
    if (!abas) {
      abas = el('nav', 'art-dash-abas art-abas-pilula');
      abas.setAttribute('aria-label', 'Seções do Painel de Controle');
      [['resumo', 'Resumo'], ['graficos', 'Gráficos'],
        ['atividade', 'Atividade recente']].forEach(function (item, i) {
        var btn = el('button', 'art-aba-pilula art-dash-aba'
          + (i === 0 ? ' ativa' : ''), item[1]);
        btn.type = 'button';
        btn.dataset.alvo = item[0];
        btn.setAttribute('aria-pressed', String(i === 0));
        btn.addEventListener('click', function () {
          abas.querySelectorAll('.art-dash-aba').forEach(function (b) {
            var ativa = b === btn;
            b.classList.toggle('ativa', ativa);
            b.setAttribute('aria-pressed', String(ativa));
          });
          var destino = item[0] === 'resumo'
            ? filhoComClasse(dash, 'art-dash-kpis-topo')
            : item[0] === 'graficos'
              ? filhoComClasse(dash, 'art-dash-graficos')
              : filhoComClasse(dash, 'art-dash-atividade');
          if (destino && destino.scrollIntoView) {
            destino.scrollIntoView({
              behavior: animacoesLigadas() ? 'smooth' : 'auto',
              block: 'start'
            });
          }
        });
        abas.appendChild(btn);
      });
      if (hero && hero.nextSibling && dash.insertBefore) {
        dash.insertBefore(abas, hero.nextSibling);
      } else if (dash.firstChild && dash.insertBefore) {
        dash.insertBefore(abas, dash.firstChild);
      } else dash.appendChild(abas);
    }
    var topo = filhoComClasse(dash, 'art-dash-kpis-topo');
    if (!topo) {
      topo = el('section', 'art-dash-kpis-topo');
      topo.setAttribute('aria-label', 'Indicadores principais');
      var alertas = document.getElementById('container-alertas');
      var ancora = alertas && alertas.parentNode === dash ? alertas : abas;
      if (ancora && ancora.nextSibling && dash.insertBefore) {
        dash.insertBefore(topo, ancora.nextSibling);
      } else dash.appendChild(topo);
    }
    var graficos = filhoComClasse(dash, 'art-dash-graficos');
    if (!graficos) {
      graficos = el('section', 'art-dash-graficos');
      graficos.setAttribute('aria-label', 'Gráficos do painel');
      if (topo.nextSibling && dash.insertBefore) {
        dash.insertBefore(graficos, topo.nextSibling);
      } else dash.appendChild(graficos);
    }
    var atividade = filhoComClasse(dash, 'art-dash-atividade');
    if (!atividade) {
      atividade = el('section', 'art-dash-atividade card');
      atividade.setAttribute('aria-label', 'Atividade recente');
      dash.appendChild(atividade);
    }
    return { abas: abas, topo: topo, graficos: graficos, atividade: atividade };
  }
  function cartaoDoValor(id) {
    var valor = document.getElementById(id);
    return valor && valor.closest ? valor.closest('.card') : null;
  }
  function organizarKpisTopo(topo) {
    var usuario = usuarioAtualDesign();
    /* Sem login nada sobe para o topo: cartão executivo da Silvestre
       continua onde o corte de perfil manda. */
    topo.hidden = !usuario;
    if (!usuario) return;
    var ids = instancia === 'pedi'
      ? ['parque-plantel', 'parque-cea', 'parque-entradas', 'parque-ocorrencias']
      : usuario.perfil === 'adm'
        ? ['dash-kpi-receita', 'dash-kpi-areceber',
          'dash-kpi-propostas', 'dash-kpi-contratos']
        : [];
    if (ids.length) {
      Array.prototype.slice.call(topo.children || []).forEach(function (card) {
        if (card.dataset && card.dataset.artKpiDinamico) card.remove();
      });
      ids.forEach(function (id) {
        var card = cartaoDoValor(id);
        if (card && card.parentNode !== topo) topo.appendChild(card);
      });
      return;
    }
    if (usuario.perfil === 'cliente') { topo.hidden = true; return; }
    /* Silvestre sem perfil adm: os 4 primeiros cartões reais de
       Falcoaria hoje (já cortados pelo backend) sobem; quando a
       lista é recarregada inteira, os antigos saem e os novos sobem. */
    var alvo = document.getElementById('dash-falcoaria-cards');
    if (!alvo || !alvo.children) return;
    var dinamicos = Array.prototype.slice.call(topo.children || [])
      .filter(function (c) { return c.dataset && c.dataset.artKpiDinamico; });
    if (alvo.children.length >= 7 && dinamicos.length) {
      dinamicos.forEach(function (c) { c.remove(); });
      dinamicos = [];
    }
    while (dinamicos.length < 4 && alvo.children.length) {
      var card = alvo.children[0];
      card.dataset.artKpiDinamico = '1';
      topo.appendChild(card);
      dinamicos.push(card);
    }
  }
  var graficoBarrasPedi = null;
  function garantirGraficoBarrasPedi(graficos) {
    if (instancia !== 'pedi') return;
    var pares = [['CEA hoje', 'parque-cea'],
      ['Entradas hoje', 'parque-entradas'],
      ['Ocorrências abertas', 'parque-ocorrencias'],
      ['Rotina pendente', 'parque-rotina'],
      ['Marketing vencendo', 'parque-marketing'],
      ['Plantão pendente', 'parque-passagens']];
    var dados = pares.map(function (p) {
      return { rotulo: p[0], valor: numeroExibido(p[1]) };
    });
    var card = filhoComClasse(graficos, 'art-dash-barras');
    if (!card) {
      card = el('section', 'art-dash-barras card');
      card.setAttribute('aria-label', 'Movimento e pendências de hoje');
      if (graficos.firstChild && graficos.insertBefore) {
        graficos.insertBefore(card, graficos.firstChild);
      } else graficos.appendChild(card);
    }
    var assinatura = dados.map(function (d) {
      return d.rotulo + ':' + d.valor;
    }).join('|') + '|' + temaAssinatura();
    if (card.dataset.assinatura === assinatura) return;
    card.dataset.assinatura = assinatura;
    if (graficoBarrasPedi && graficoBarrasPedi.destroy) {
      graficoBarrasPedi.destroy(); graficoBarrasPedi = null;
    }
    card.innerHTML = '';
    var cab = el('div', 'art-donut-cabecalho');
    cab.append(el('h3', '', 'Movimento e pendências de hoje'),
      el('span', 'art-donut-fonte', 'contagens exibidas no painel'));
    card.appendChild(cab);
    if (dados.some(function (d) { return d.valor == null; })) {
      card.appendChild(el('p', 'art-dash-vazio',
        'Aguardando as contagens reais do painel para desenhar as barras.'));
      return;
    }
    var canvas = el('canvas', 'art-dash-barras-canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Barras: ' + dados.map(function (d) {
      return d.rotulo + ' ' + d.valor;
    }).join(', '));
    card.appendChild(canvas);
    var lista = el('ul', 'art-dash-barras-lista');
    dados.forEach(function (d) {
      var li = el('li');
      li.append(el('span', '', d.rotulo), el('strong', '', String(d.valor)));
      lista.appendChild(li);
    });
    card.appendChild(lista);
    if (window.Chart && canvas.getContext) {
      var max = Math.max.apply(null, dados.map(function (d) { return d.valor; }).concat([0]));
      graficoBarrasPedi = new window.Chart(canvas, {
        type: 'bar',
        data: {
          labels: dados.map(function (d) { return d.rotulo; }),
          datasets: [{
            label: 'Hoje',
            data: dados.map(function (d) { return d.valor; }),
            backgroundColor: dados.map(function (d) {
              return d.valor === max && max > 0 ? corInstancia()
                : 'rgba(34,197,94,.35)';
            }),
            borderColor: corInstancia(),
            borderRadius: 999,
            maxBarThickness: 34
          }]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: document.body.classList.contains('dark') ? '#a1a1aa' : '#52525b' } },
            y: { beginAtZero: true, ticks: { precision: 0,
              color: document.body.classList.contains('dark') ? '#a1a1aa' : '#52525b' } }
          }
        }
      });
    }
  }
  function organizarGraficosPainel(dash, graficos) {
    garantirGraficoBarrasPedi(graficos);
    var barras = instancia === 'pedi'
      ? filhoComClasse(graficos, 'art-dash-barras')
      : document.getElementById('dash-grafico-falcoaria');
    if (barras && barras.parentNode !== graficos) graficos.appendChild(barras);
    var donut = dash.querySelector ? dash.querySelector('.art-donut-card') : null;
    if (donut && donut.parentNode !== graficos) graficos.appendChild(donut);
    if (barras && donut && graficos.insertBefore
      && graficos.children[0] !== barras) {
      graficos.insertBefore(barras, graficos.firstChild);
    }
    graficos.hidden = !barras && !donut;
  }
  function textosAtividadeRecente() {
    var textos = [];
    function coletar(seletor) {
      document.querySelectorAll(seletor).forEach(function (n) {
        var texto = String(n.textContent || '').replace(/\s+/g, ' ').trim();
        if (texto && textos.indexOf(texto) < 0) textos.push(texto);
      });
    }
    /* Só o que já foi carregado e está visível para este perfil:
       alertas do painel e notificações do sino. Sem fonte nova,
       sem registro inventado. */
    coletar('#lista-alertas li');
    coletar('#notif-list > div');
    return textos.slice(0, 8);
  }
  function organizarAtividadeRecente(atividade) {
    var textos = textosAtividadeRecente();
    var assinatura = textos.join('|');
    if (atividade.dataset.assinatura === assinatura) return;
    atividade.dataset.assinatura = assinatura;
    atividade.innerHTML = '';
    var cab = el('div', 'art-donut-cabecalho');
    cab.append(el('h3', '', 'Atividade recente'),
      el('span', 'art-donut-fonte', 'alertas e notificações já carregados'));
    atividade.appendChild(cab);
    if (!textos.length) {
      atividade.appendChild(el('p', 'art-dash-vazio',
        'Nenhum alerta ou notificação carregado para o seu perfil agora.'));
      return;
    }
    var lista = el('ul', 'art-dash-atividade-lista');
    textos.forEach(function (texto) {
      var li = el('li');
      li.append(icone('fa-bell'), el('span', '', texto));
      lista.appendChild(li);
    });
    atividade.appendChild(lista);
  }
  function aprimorarDashboardArdena() {
    // No PEDI o painel oficial é o do design-pedi (Visão geral, Fauna...);
    // montar o Ardena aqui fazia dois painéis piscarem em sequência.
    if (instancia === 'pedi') return;
    var dash = document.getElementById('tab-dashboard');
    if (!dash) return;
    var estrutura = garantirEstruturaPainel(dash);
    organizarKpisTopo(estrutura.topo);
    if (dash.querySelectorAll) {
      dash.querySelectorAll('.card').forEach(function (card) {
        card.classList.add('art-kpi-card');
        var secundarios = card.querySelectorAll ? card.querySelectorAll('p') : [];
        if (secundarios.length > 2) {
          var detalhe = secundarios[secundarios.length - 1];
          if (detalhe.textContent.trim()) detalhe.classList.add('art-kpi-contexto');
        }
      });
    }
    aprimorarGraficoArdena();
    aprimorarDonutArdena();
    organizarGraficosPainel(dash, estrutura.graficos);
    organizarAtividadeRecente(estrutura.atividade);
  }
  var ultimaTelaArdena = '';
  function sincronizarTelaArdena(cascata) {
    var ativa = document.querySelector('.content.active');
    var id = ativa ? ativa.id : '';
    var abaDna = window.dnaAbaAtual ? window.dnaAbaAtual() : 'nutricao';
    var abaDuc = window.ducAbaAtual ? window.ducAbaAtual() : 'botanica';
    var abaCea = window.ceaAbaAtual ? window.ceaAbaAtual() : 'agenda';
    document.querySelectorAll('#sidebar-menu .sidebar-link').forEach(function (link) {
      var ativo = (link.id === 'btn-' + id && id !== 'tab-dna' && id !== 'tab-duc')
        || (id === 'tab-dna' && link.id === (abaDna === 'bio' ? 'btn-tab-bioterio' : 'btn-tab-dna'))
        || (id === 'tab-duc' && link.id === (abaDuc === 'trilhas' ? 'btn-tab-trilhas'
          : abaDuc === 'residuos' ? 'btn-tab-residuos' : 'btn-tab-duc'))
        || (link.id === 'btn-sub-biologia'
          && ['tab-plantel', 'tab-tratadores'].indexOf(id) >= 0)
        || (link.id === 'btn-adm-gestao'
          && ['tab-administracao', 'tab-usuarios', 'tab-config'].indexOf(id) >= 0)
        || (link.id === 'btn-adm-publico'
          && ['tab-bilheteria', 'tab-marketing'].indexOf(id) >= 0)
        || (link.id === 'btn-adm-infra'
          && ['tab-almoxarifado', 'tab-manutencao', 'tab-seguranca',
            'tab-importador'].indexOf(id) >= 0)
        || (link.id === 'btn-sub-veterinaria' && id === 'tab-plantao')
        || (link.id === 'btn-cea-pessoas' && id === 'tab-voluntarios')
        || (link.id === 'btn-cea-agenda' && id === 'tab-cea'
          && ['agenda', 'eventos'].indexOf(abaCea) >= 0)
        || (link.id === 'btn-cea-materiais' && id === 'tab-cea'
          && ['bio', 'relatorio', 'imagem'].indexOf(abaCea) >= 0)
        || (link.id === 'btn-cea-pessoas' && id === 'tab-cea'
          && ['equipe', 'cert'].indexOf(abaCea) >= 0);
      link.classList.toggle('nav-active', ativo);
      if (ativo) link.setAttribute('aria-current', 'page');
      else if (link.removeAttribute) link.removeAttribute('aria-current');
    });
    var breadcrumb = document.querySelector('.art-breadcrumb-atual');
    if (breadcrumb && id && breadcrumb.textContent !== rotuloTela(id)) breadcrumb.textContent = rotuloTela(id);
    var titulo = document.getElementById('page-title');
    if (titulo && id && titulo.textContent !== rotuloTela(id)) titulo.textContent = rotuloTela(id);
    if (instancia === 'pedi' && id && id !== ultimaTelaSetor) {
      ultimaTelaSetor = id;
      setorAbertoPedi = setorDaTela(id);
    }
    organizarMenuArdena();
    if (instancia === 'pedi') {
      var setorAtual = setorDaTela(id);
      document.querySelectorAll('#sidebar-menu .art-grupo-menu').forEach(function (rotulo) {
        rotulo.classList.toggle('art-grupo-ativo', rotulo.dataset.grupo === setorAtual);
      });
    }
    atualizarBadgesMenu();
    atualizarRodapeUsuario();
    var nav = document.getElementById('sidebar-menu');
    var pill = nav && nav.querySelector ? nav.querySelector('.art-nav-pill') : null;
    var ativo = nav && nav.querySelector ? nav.querySelector('.sidebar-link.nav-active') : null;
    if (pill) {
      if (ativo && itemVisivel(ativo) && !ativo.classList.contains('art-setor-fechado')) {
        pill.style.opacity = '1';
        pill.style.top = ativo.offsetTop + 'px';
        pill.style.left = ativo.offsetLeft + 'px';
        pill.style.width = ativo.offsetWidth + 'px';
        pill.style.height = ativo.offsetHeight + 'px';
      } else pill.style.opacity = '0';
    }
    if (ativa && cascata !== false && id !== ultimaTelaArdena) {
      ultimaTelaArdena = id;
      ativa.classList.remove('art-cascata');
      if (ativa.querySelectorAll) {
        ativa.querySelectorAll(':scope > div, :scope > section, .card')
          .forEach(function (n, i) {
            n.style.setProperty('--art-i', Math.min(i, 14));
          });
      }
      if (window.requestAnimationFrame) {
        requestAnimationFrame(function () { ativa.classList.add('art-cascata'); });
      } else ativa.classList.add('art-cascata');
      setTimeout(function () { ativa.classList.remove('art-cascata'); }, 900);
    } else if (id) ultimaTelaArdena = id;
  }

  var aprimorando = false;
  function aprimorarTelas() {
    if (aprimorando) return;
    aprimorando = true;
    try {
      garantirIconesMenu();
      aprimorarTelefones(); aprimorarSenhas(); aprimorarHoras();
      aprimorarPeriodos(); aprimorarUploads(); aprimorarBotoes();
      aprimorarCalendarios(); aprimorarFotos(); aprimorarPaginacao();
      montarSeletorPaleta(); montarSeletorBarraLateral();
      aprimorarCabecalhosTelas(); aprimorarAbasPilula();
      aprimorarStatusChips(); aprimorarDashboardArdena();
      sparklineReal(); vigiarToast(); sincronizarTelaArdena(true);
    } finally { aprimorando = false; }
  }

  function iniciar() {
    document.body.classList.add('design-proposta');
    document.body.classList.add('design-ardena');
    aplicarTemaArdena();
    document.body.dataset.instancia = instancia;
    sincronizarPaletaUsuario();
    sincronizarModoBarraUsuario();
    aplicarAnimacoes();
    montarSidebar(); montarTopo(); montarBottomNav(); montarSpeedDial();
    aprimorarTelas();
    var tg = document.getElementById('tg-animacoes');
    if (tg) tg.addEventListener('click', function () { setTimeout(aplicarAnimacoes, 30); });
    /* Listas redesenhadas ganham os componentes de novo, sem loop:
       aprimorarTelas é idempotente e tem trava de reentrada. */
    if (window.MutationObserver) {
      var pendente = null;
      new MutationObserver(function () {
        clearTimeout(pendente);
        pendente = setTimeout(aprimorarTelas, 180);
      }).observe(document.body, { childList: true, subtree: true });
    }
    /* Menu muda por perfil/instância depois do login: ressincroniza. */
    if (window.addEventListener) {
      window.addEventListener('resize', function () { sincronizarTelaArdena(false); });
    }
    setInterval(function () {
      montarSidebar(); montarTopo(); aprimorarTelas(); sincronizarBottomNav();
    }, 1200);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else { iniciar(); }
  window.ArtemisDesign = {
    aplicarPaleta: aplicarPaleta, paletaAtual: paletaAtual,
    iconesMenu: ICONES_MENU, garantirIconesMenu: garantirIconesMenu,
    formatarTelefone: formatarTelefone, telefoneValido: telefoneValido,
    avaliarSenha: avaliarSenha, dataRecife: dataRecife, mesRecife: mesRecife,
    indicesPagina: indicesPagina, aprimorarTelas: aprimorarTelas,
    gruposMenu: GRUPOS_MENU, grupoDoMenu: grupoDoMenu, setoresPedi: SETORES_PEDI,
    setorDaTela: setorDaTela, organizarMenuArdena: organizarMenuArdena,
    aplicarSetoresPedi: aplicarSetoresPedi, iconesSetor: ICONES_SETOR,
    setorAbertoPedi: function () { return setorAbertoPedi; }, versaoSetores: 'v49',
    titulosTela: TITULOS_TELA, tomStatus: tomStatus,
    variacaoPercentual: variacaoPercentual, dadosDonut: dadosDonut,
    aplicarTemaArdena: aplicarTemaArdena,
    paletas: PALETAS, normalizarPaleta: normalizarPaleta,
    escolherPaleta: escolherPaleta, montarSeletorPaleta: montarSeletorPaleta,
    sincronizarPaletaUsuario: sincronizarPaletaUsuario,
    modosBarra: MODOS_BARRA, normalizarModoBarra: normalizarModoBarra,
    aplicarModoBarra: aplicarModoBarra, modoBarraAtual: modoBarraAtual,
    barraExpandidaAgora: barraExpandidaAgora,
    escolherModoBarra: escolherModoBarra,
    montarSeletorBarraLateral: montarSeletorBarraLateral,
    sincronizarModoBarraUsuario: sincronizarModoBarraUsuario,
    prepararInteracaoBarra: prepararInteracaoBarra,
    sincronizarTelaArdena: sincronizarTelaArdena,
    textosAtividadeRecente: textosAtividadeRecente
  };
})();
