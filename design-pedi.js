/* Ártemis PEDI — painel no desenho da imagem de referência.
   Só lê o backend (que continua mandando nas permissões) e só mostra
   número que veio dele. Na Silvestre este arquivo não faz nada. */
(function () {
  'use strict';
  if (window.ARTEMIS_INSTANCIA !== 'pedi') return;

  var NS = 'http://www.w3.org/2000/svg';
  var MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var ABAS = [['geral', 'Visão geral'], ['fauna', 'Fauna'], ['visitantes', 'Visitantes'],
    ['operacao', 'Operação'], ['manutencao', 'Manutenção']];
  var CORES = ['var(--pd-verde)', 'var(--pd-verde-claro)', '#8fa89b', '#c99a4a', '#77808a', '#6d9fc4'];
  var NOMES_CURTOS = { 'btn-tab-dna': 'Nutrição', 'btn-tab-bioterio': 'Biotério', 'btn-tab-duc': 'Botânica e viveiro', 'btn-tab-trilhas': 'Trilhas', 'btn-tab-residuos': 'Resíduos',
    'btn-tab-seguranca': 'Segurança', 'btn-tab-falcoaria': 'Busca e ajuda',
    'btn-tab-saneamento': 'Saneamento', 'btn-tab-tratadores': 'Tratadores',
    'btn-tab-cea': 'CEA Agendamentos', 'btn-tab-bilheteria': 'Bilheteria', 'btn-tab-voluntarios': 'Voluntários' };
  var estado = { aba: 'geral', ano: null, dados: null, serie: null, quando: 0, ocupado: false, dono: null };

  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto != null) n.textContent = texto;
    return n;
  }
  function ic(nome) { var i = el('i', 'fa-solid ' + nome); i.setAttribute('aria-hidden', 'true'); return i; }
  function usuario() { try { return usuarioLogado; } catch (e) { return null; } }
  function numero(n) { return Number(n || 0).toLocaleString('pt-BR'); }
  function acentuar(v) {
    return { media: 'média', critica: 'crítica', nivel0: 'Nível 0' }[v] || String(v || '');
  }
  function hojeRecife() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(new Date());
  }
  function pedir(caminho) {
    return fetch(String(window.ARTEMIS_API || '').replace(/\/+$/, '') + caminho)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && j.ok ? j : null; })
      .catch(function () { return null; });
  }
  function abrir(tab) {
    var item = document.getElementById('btn-' + tab);
    if (item && item.style.display !== 'none' && !item.classList.contains('hidden')) item.click();
    else if (window.showToast) showToast('Seu perfil não tem acesso a esse módulo.');
  }

  /* ---------- Marca, saudação e nomes curtos do menu ---------- */
  function vestirCasca() {
    var titulo = document.getElementById('sidebar-title');
    if (titulo && !titulo.querySelector('.pd-marca-nome')) {
      titulo.textContent = '';
      titulo.classList.add('pd-marca');
      titulo.append(el('span', 'pd-marca-nome', 'ÁRTEMIS'), el('span', 'pd-marca-sigla', 'PEDI'),
        el('span', 'pd-marca-lema', 'GESTÃO DE PARQUE ESTADUAL E FAUNA'));
    }
    Object.keys(NOMES_CURTOS).forEach(function (id) {
      var t = document.querySelector('#' + id + ' .menu-text');
      if (t && t.textContent !== NOMES_CURTOS[id]) t.textContent = NOMES_CURTOS[id];
    });
    var recolhida = document.body.classList.contains('sidebar-recolhida');
    document.querySelectorAll('#sidebar-menu .sidebar-link').forEach(function (l) {
      var dica = recolhida ? (l.dataset.tooltip || '') : '';
      if (l.title !== dica) l.title = dica;
    });
    var trilha = document.querySelector('.art-breadcrumb');
    var u = usuario();
    if (trilha && u) {
      var ola = trilha.querySelector('.pd-ola');
      if (!ola) { ola = el('span', 'pd-ola'); trilha.insertBefore(ola, trilha.firstChild); }
      var hora = Number(new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Recife', hour: '2-digit', hour12: false }).format(new Date()));
      var texto = (hora < 12 ? 'Bom dia, ' : hora < 18 ? 'Boa tarde, ' : 'Boa noite, ')
        + String(u.nome || '').trim().split(/\s+/)[0];
      if (ola.textContent !== texto) ola.textContent = texto;
    }
  }

  /* v49: cervo eliminado do PEDI (carregamento, barra, favicon e
     manifest) por ordem do El. Entra a marca do parque já existente;
     o ícone é recorte do emblema dela, sem logo inventado. O texto
     ÁRTEMIS PEDI permanece no login, título e manifest. Silvestre
     não passa por aqui e mantém a identidade dela. */
  function trocarLogo() {
    var icone = document.querySelector('link[rel="icon"]');
    if (icone) { icone.type = 'image/png'; icone.href = 'marca-parque-pedi-icone.png'; }
  }

  /* ---------- Dados ---------- */
  function carregar() {
    if (estado.ocupado || !usuario()) return;
    estado.ocupado = true;
    var dono = usuario().id;
    var hoje = hojeRecife();
    var ano = estado.ano || Number(hoje.slice(0, 4));
    Promise.all([pedir('/painel-parque/resumo'), pedir('/painel-parque/serie?ano=' + ano),
      pedir('/tratadores/ocorrencias'), pedir('/agendamentos-cea'),
      pedir('/bilheteria/vendas?status=registrada&data=' + hoje), pedir('/animais'),
      pedir('/manutencao/ordens'), pedir('/almoxarifado/alertas'),
      pedir('/dna/alertas'), pedir('/notificacoes')]).then(function (r) {
      estado.ocupado = false;
      if (!r[0] || !usuario() || usuario().id !== dono) {
        var espera = document.getElementById('pd-carregando');
        if (espera && usuario() && usuario().id === dono) espera.textContent = 'Não foi possível carregar o painel agora. Atualize a página para tentar de novo.';
        return;
      }
      estado.quando = Date.now(); estado.dono = dono; estado.serie = r[1];
      estado.dados = {
        resumo: r[0].resumo,
        ocorrencias: (r[2] || {}).ocorrencias || [], cea: (r[3] || {}).agendamentos || [],
        vendas: (r[4] || {}).vendas || [], animais: (r[5] || {}).animais || [],
        ordens: (r[6] || {}).ordens || [],
        almox: r[7], dnaAlertas: r[8],
        notificacoes: (r[9] || {}).notificacoes || [],
        fontesAtencao: [r[2], r[6], r[7], r[8], r[9]].filter(Boolean).length
      };
      desenhar();
    });
  }
  function atividades(d) {
    var lista = [];
    function por(quando, aba, rotulo, tom, icone, titulo, detalhe) {
      var t = Date.parse(quando);
      if (t) lista.push({ t: t, aba: aba, rotulo: rotulo, tom: tom, icone: icone, titulo: titulo, detalhe: detalhe });
    }
    d.animais.forEach(function (a) {
      por(a.data_cadastro, 'fauna', 'Fauna', 'verde', 'fa-paw', 'Animal cadastrado: ' + a.nome,
        [a.identificacao, a.especie].filter(Boolean).join(', '));
    });
    d.vendas.forEach(function (v) {
      por(v.vendido_em, 'visitantes', 'Visitantes', 'ambar', 'fa-ticket',
        'Bilheteria: ' + numero(v.quantidade_entradas) + ' entrada(s)',
        v.origem === 'agendamento' ? 'Grupo agendado' : 'Venda avulsa');
    });
    d.cea.forEach(function (a) {
      por(a.criado_em, 'visitantes', 'CEA', 'azul', 'fa-calendar-check',
        'Agendamento ' + String(a.status || '') + ': ' + (a.instituicao || 'sem instituição'),
        numero(a.quantidade_prevista) + ' pessoas, visita em '
        + new Date(a.inicio).toLocaleDateString('pt-BR', { timeZone: 'America/Recife' }));
    });
    d.ocorrencias.forEach(function (o) {
      por(o.registrado_em, 'operacao', 'Operação', 'alerta', 'fa-triangle-exclamation',
        'Ocorrência ' + String(o.status || '').replace('_', ' ') + ', gravidade ' + acentuar(o.gravidade),
        [o.recinto_nome, o.animal_nome].filter(Boolean).join(', '));
    });
    d.ordens.forEach(function (o) {
      por(o.criado_em, 'manutencao', 'Manutenção', 'ambar', 'fa-screwdriver-wrench', o.titulo, o.local);
    });
    return lista.sort(function (a, b) { return b.t - a.t; });
  }
  function haQuanto(t) {
    var min = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (min < 1) return 'agora';
    if (min < 60) return 'há ' + min + ' min';
    if (min < 1440) return 'há ' + Math.floor(min / 60) + ' h';
    var dias = Math.floor(min / 1440);
    return 'há ' + dias + (dias > 1 ? ' dias' : ' dia');
  }

  /* ---------- Peças ---------- */
  function cartao(classe, abas) {
    var c = el('section', 'pd-cartao ' + classe);
    c.dataset.abas = abas;
    return c;
  }
  function cabecalho(titulo, sub, direita) {
    var c = el('div', 'pd-cab');
    var t = el('div');
    t.append(el('h2', '', titulo), el('p', '', sub));
    c.appendChild(t);
    if (direita) c.appendChild(direita);
    return c;
  }
  function kpi(abas, icone, tom, rotulo, valor, destaque, nota, ruim) {
    var c = cartao('pd-kpi', abas);
    var caixa = el('div', 'pd-icone'); caixa.dataset.tom = tom; caixa.appendChild(ic(icone));
    var t = el('div');
    var p = el('p', 'pd-kpi-nota');
    if (destaque) { var b = el('b', '', destaque); if (ruim) b.dataset.tom = 'ruim'; p.appendChild(b); }
    p.appendChild(document.createTextNode(nota));
    t.append(el('p', 'pd-kpi-rotulo', rotulo), el('p', 'pd-kpi-valor', numero(valor)), p);
    c.append(caixa, t);
    return c;
  }
  function escalaBonita(max) {
    var passo = Math.pow(10, Math.floor(Math.log10(Math.max(max, 4) / 4)));
    while (passo * 4 < max) passo *= (String(passo)[0] === '2' ? 2.5 : 2);
    return Math.max(passo * 4, 4);
  }
  function graficoVisitas() {
    var hoje = hojeRecife();
    var anoHoje = Number(hoje.slice(0, 4)); var mesHoje = Number(hoje.slice(5, 7));
    var ano = estado.ano || anoHoje;
    var c = cartao('pd-visitas', 'geral visitantes');
    var anos = el('div', 'pd-anos');
    [anoHoje, anoHoje - 1].forEach(function (a) {
      var b = el('button', '', String(a)); b.type = 'button';
      b.setAttribute('aria-pressed', String(a === ano));
      b.addEventListener('click', function () { estado.ano = a; estado.ocupado = false; carregar(); });
      anos.appendChild(b);
    });
    c.appendChild(cabecalho('Visitantes por mês', 'Entradas registradas na bilheteria em ' + ano, anos));
    if (!estado.serie || estado.serie.ano !== ano) {
      c.appendChild(el('p', 'pd-vazio', 'Não foi possível carregar a série deste ano. Recarregue a página.'));
      return c;
    }
    var porMes = MESES.map(function (_, i) {
      var m = estado.serie.meses.filter(function (x) { return x.mes === i + 1; })[0];
      return m ? { a: m.agendados, v: m.avulsos } : { a: 0, v: 0 };
    });
    var totais = porMes.map(function (m) { return m.a + m.v; });
    var topo = escalaBonita(Math.max.apply(null, totais));
    var legenda = el('div', 'pd-legenda-barras');
    var itens = [['var(--pd-verde-claro)', 'Entradas']];
    if (ano === anoHoje) itens.push(['var(--pd-laranja)', 'Mês atual']);
    itens.forEach(function (i) {
      var s = el('span'); var p = el('span', 'pd-ponto'); p.style.background = i[0];
      s.append(p, document.createTextNode(i[1])); legenda.appendChild(s);
    });
    var plot = el('div', 'pd-plot');
    for (var g = 0; g <= 4; g++) {
      var l = el('div', 'pd-linha-y'); l.style.bottom = (g * 25) + '%';
      var v = topo * g / 4;
      l.appendChild(el('span', '', v >= 1000 ? (v / 1000).toLocaleString('pt-BR') + 'k' : numero(v)));
      plot.appendChild(l);
    }
    var barras = el('div', 'pd-barras');
    totais.forEach(function (total, i) {
      var col = el('div', 'pd-col'); col.tabIndex = 0;
      var atual = ano === anoHoje && i + 1 === mesHoje;
      if (atual) col.dataset.atual = '1';
      var frase = MESES[i] + ': ' + numero(total) + ' entradas';
      col.setAttribute('aria-label', frase);
      var h = total / topo * 100;
      var b = el('div', 'pd-barra'); b.style.height = h + '%';
      var dica = el('div', 'pd-dica'); dica.style.bottom = h + '%';
      dica.append(el('div', '', frase), el('div', '',
        numero(porMes[i].a) + ' agendadas, ' + numero(porMes[i].v) + ' avulsas'));
      if (i > 9) { dica.style.left = 'auto'; dica.style.right = '0'; dica.style.transform = 'translateY(-10px)'; }
      if (i < 2) { dica.style.left = '0'; dica.style.transform = 'translateY(-10px)'; }
      col.append(b, el('span', '', MESES[i]), dica);
      barras.appendChild(col);
    });
    plot.appendChild(barras);
    if (!totais.some(Boolean)) plot.appendChild(el('p', 'pd-vazio', 'Nenhuma entrada registrada neste ano.'));
    c.append(legenda, plot);
    return c;
  }
  function circulo(r, cor, fracao, inicio) {
    var c = document.createElementNS(NS, 'circle');
    var volta = 2 * Math.PI * r;
    [['cx', 100], ['cy', 100], ['r', r], ['fill', 'none'], ['stroke-width', 40],
      ['stroke-dasharray', Math.max(fracao * volta - 1.5, 0) + ' ' + volta],
      ['stroke-dashoffset', -inicio * volta], ['transform', 'rotate(-90 100 100)']]
      .forEach(function (a) { c.setAttribute(a[0], a[1]); });
    c.style.stroke = cor;
    return c;
  }
  function composicao(resumo) {
    var c = cartao('pd-compo', 'geral fauna');
    c.appendChild(cabecalho('Composição do plantel', 'Por grupo faunístico'));
    var total = resumo.plantel_total;
    if (!total) { c.appendChild(el('p', 'pd-vazio', 'Nenhum animal no plantel ainda.')); return c; }
    var grupos = resumo.plantel_por_grupo.slice().sort(function (a, b) { return b.n - a.n; });
    if (grupos.length > 6) {
      grupos = grupos.slice(0, 5).concat([{ grupo: 'outros grupos',
        n: grupos.slice(5).reduce(function (s, g) { return s + g.n; }, 0) }]);
    }
    var caixa = el('div', 'pd-rosca');
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 200 200'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', total + ' animais no plantel');
    var legenda = el('ul'); var acumulado = 0;
    grupos.forEach(function (g, i) {
      var f = g.n / total;
      svg.appendChild(circulo(78, CORES[i], f, acumulado)); acumulado += f;
      var nome = g.grupo === 'sem_grupo' ? 'Sem grupo' : g.grupo.charAt(0).toUpperCase() + g.grupo.slice(1);
      var li = el('li'); var p = el('span', 'pd-ponto'); p.style.background = CORES[i];
      li.title = g.n + ' de ' + total;
      li.append(p, document.createTextNode(nome), el('strong', '', Math.round(f * 100) + '%'));
      legenda.appendChild(li);
    });
    [[numero(total), 100, 32, 700], ['animais', 122, 14, 400]].forEach(function (t) {
      var x = document.createElementNS(NS, 'text');
      [['x', 100], ['y', t[1]], ['text-anchor', 'middle'], ['font-size', t[2]], ['font-weight', t[3]],
        ['fill', 'currentColor']].forEach(function (a) { x.setAttribute(a[0], a[1]); });
      x.textContent = t[0]; svg.appendChild(x);
    });
    caixa.append(svg, legenda);
    var link = el('button', 'pd-link', 'Ver plantel completo'); link.type = 'button';
    link.addEventListener('click', function () { abrir('tab-plantel'); });
    c.append(caixa, link);
    return c;
  }
  function lista(itens, vazio) {
    if (!itens.length) { var p = el('p', 'pd-vazio', vazio); p.style.padding = '0 22px 12px'; return p; }
    var ul = el('ul', 'pd-itens');
    itens.forEach(function (i) {
      var li = el('li');
      var icone = el('span', 'pd-icone'); icone.dataset.tom = i.tom; icone.appendChild(ic(i.icone));
      var t = el('div'); t.append(el('strong', '', i.titulo), el('small', '', i.detalhe || ''));
      li.append(icone, t);
      if (i.t) li.appendChild(el('time', '', haQuanto(i.t)));
      var et = el('span', 'pd-etiqueta', i.rotulo); et.dataset.tom = i.tom; li.appendChild(et);
      ul.appendChild(li);
    });
    return ul;
  }

  /* ---------- Torre de Controle enxuta: Atenção Agora ----------
     Só pendência real que já existe no sistema, das fontes que o
     painel já lê mais os alertas de almoxarifado e DNA e as
     notificações de vacina/revisão. Nada inventado: sem fonte,
     o bloco diz que não conferiu, não finge "tudo em ordem".
     Item de tela que o perfil não vê não aparece. */
  function podeVer(tab) {
    var item = document.getElementById('btn-' + tab);
    return Boolean(item && item.style.display !== 'none' && !item.classList.contains('hidden'));
  }
  function pendencias(d) {
    var hoje = hojeRecife();
    var lista = [];
    function por(peso, setor, tom, icone, titulo, detalhe, destino, quando) {
      if (podeVer(destino)) lista.push({ peso: peso, setor: setor, tom: tom, icone: icone,
        titulo: titulo, detalhe: detalhe, destino: destino, t: Date.parse(quando) || 0 });
    }
    var gravidade = { critica: 0, alta: 1, media: 2, baixa: 3 };
    d.ocorrencias.filter(function (o) { return o.status === 'aberta' || o.status === 'em_atendimento'; })
      .forEach(function (o) {
        por(gravidade[o.gravidade] != null ? gravidade[o.gravidade] : 2, 'DVB', 'alerta',
          'fa-triangle-exclamation',
          'Ocorrência ' + String(o.tipo || '').replace(/_/g, ' ') + ', gravidade ' + acentuar(o.gravidade),
          [o.animal_nome, o.recinto_nome, o.status === 'em_atendimento' ? 'em atendimento' : 'aberta']
            .filter(Boolean).join(', '), 'tab-tratadores', o.registrado_em);
      });
    var prioridade = { nivel0: 0, alta: 1, media: 2, baixa: 3 };
    d.ordens.filter(function (o) { return o.status !== 'concluida' && o.status !== 'cancelada'; })
      .forEach(function (o) {
        var atrasada = o.prazo && String(o.prazo).slice(0, 10) < hoje;
        por(atrasada ? 0 : (prioridade[o.prioridade] != null ? prioridade[o.prioridade] : 2),
          'ADM', 'ambar', 'fa-screwdriver-wrench', o.titulo,
          [o.local, 'prioridade ' + acentuar(o.prioridade),
            atrasada ? 'atrasada, prazo ' + String(o.prazo).slice(0, 10).split('-').reverse().join('/') : '']
            .filter(Boolean).join(', '), 'tab-manutencao', o.criado_em);
      });
    if (d.almox) {
      (d.almox.estoque_minimo || []).forEach(function (i) {
        por(2, 'ADM', 'ambar', 'fa-boxes-stacked', 'Estoque crítico: ' + i.nome,
          'saldo ' + numero(i.saldo_valido) + ', mínimo ' + numero(i.estoque_minimo),
          'tab-almoxarifado', null);
      });
      (d.almox.lotes_validade || []).forEach(function (l) {
        por(l.vencido ? 1 : 3, 'ADM', 'ambar', 'fa-boxes-stacked',
          (l.vencido ? 'Lote vencido: ' : 'Lote vencendo: ') + (l.item_nome || ''),
          'validade ' + String(l.validade).slice(0, 10).split('-').reverse().join('/'),
          'tab-almoxarifado', null);
      });
      (d.almox.cautelas_vencidas || []).forEach(function (c) {
        por(2, 'ADM', 'ambar', 'fa-boxes-stacked', 'Cautela vencida: ' + (c.patrimonio_nome || c.codigo || ''),
          'devolução era ' + String(c.prazo_devolucao).slice(0, 10).split('-').reverse().join('/'),
          'tab-almoxarifado', null);
      });
    }
    if (d.dnaAlertas) {
      (d.dnaAlertas.temperaturas_fora_faixa || []).forEach(function (t) {
        por(1, 'DNA', 'alerta', 'fa-temperature-half', 'Câmara fora da faixa: ' + (t.camara_nome || ''),
          numero(t.temperatura) + ' °C, faixa ' + numero(t.temp_min) + ' a ' + numero(t.temp_max) + ' °C',
          'tab-dna', t.registrado_em);
      });
      (d.dnaAlertas.sobras_altas || []).forEach(function (s) {
        por(3, 'DNA', 'ambar', 'fa-bowl-food', 'Sobra alta: ' + (s.animal_nome || s.recinto_nome || 'dieta'),
          'aceitação ' + numero(s.aceitacao_pct) + '%', 'tab-dna', s.registrado_em);
      });
      (d.dnaAlertas.jejum_medicacao || []).forEach(function (a) {
        /* Sem detalhe clínico nem orientação: só o aviso operacional. */
        por(2, 'DNA', 'ambar', 'fa-bowl-food',
          (a.tipo === 'jejum' ? 'Jejum ativo' : 'Medicação na dieta') + (a.animal_nome ? ': ' + a.animal_nome : ''),
          'alerta de alimentação vigente', 'tab-dna', a.inicio);
      });
    }
    d.notificacoes.filter(function (n) { return n.tipo === 'vacina' || n.tipo === 'revisao'; })
      .forEach(function (n) {
        por(/vencida/.test(n.texto) ? 1 : 3, 'DVB', 'ambar', 'fa-syringe', n.texto,
          'protocolo de saúde do plantel', 'tab-plantel', null);
      });
    return lista.sort(function (a, b) { return a.peso - b.peso || b.t - a.t; });
  }
  function blocoAtencao(d) {
    var c = cartao('pd-atencao', 'geral');
    c.appendChild(cabecalho('Atenção Agora', 'Pendências reais do parque, mais urgentes primeiro'));
    var itens = pendencias(d);
    if (!itens.length) {
      c.appendChild(el('p', 'pd-vazio', d.fontesAtencao
        ? 'Tudo em ordem. Nenhuma pendência aberta nas fontes conferidas.'
        : 'Não foi possível conferir as pendências agora. Atualize a página para tentar de novo.'));
      return c;
    }
    var ul = el('ul', 'pd-atencao-itens');
    itens.forEach(function (i, idx) {
      var li = el('li');
      if (idx >= 5) li.hidden = true;
      var b = el('button', 'pd-atencao-item'); b.type = 'button';
      b.dataset.destino = i.destino;
      var icone = el('span', 'pd-icone'); icone.dataset.tom = i.tom; icone.appendChild(ic(i.icone));
      var t = el('span', 'pd-atencao-texto');
      t.append(el('strong', '', i.titulo), el('small', '', i.detalhe || ''));
      var selo = el('span', 'pd-selo-setor', i.setor); selo.dataset.setor = i.setor;
      b.append(icone, t, selo);
      b.addEventListener('click', function () { abrir(i.destino); });
      li.appendChild(b);
      ul.appendChild(li);
    });
    c.appendChild(ul);
    if (itens.length > 5) {
      var todos = el('button', 'pd-link pd-ver-todos', 'Ver todos (' + itens.length + ')');
      todos.type = 'button';
      todos.addEventListener('click', function () {
        var aberto = todos.dataset.aberto === '1';
        ul.querySelectorAll('li').forEach(function (li, idx) { if (idx >= 5) li.hidden = aberto; });
        todos.dataset.aberto = aberto ? '' : '1';
        todos.textContent = aberto ? 'Ver todos (' + itens.length + ')' : 'Mostrar menos';
      });
      c.appendChild(todos);
    }
    return c;
  }

  /* ---------- Montagem ---------- */
  function filtrar() {
    var painel = document.getElementById('pd-painel');
    if (!painel) return;
    painel.querySelectorAll('[data-abas]').forEach(function (n) {
      n.hidden = n.dataset.abas.split(' ').indexOf(estado.aba) < 0;
    });
    painel.querySelectorAll('[role="tab"]').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.dataset.aba === estado.aba));
    });
  }
  function exportar() {
    var r = estado.dados.resumo;
    var linhas = [['Indicador', 'Valor'], ['Data', r.data], ['Animais no plantel', r.plantel_total],
      ['Entradas hoje', r.bilheteria_hoje.entradas], ['Agendamentos CEA hoje', r.cea_hoje.agendamentos],
      ['Ocorrências abertas', r.ocorrencias.abertas], ['Rotina pendente', r.rotina_hoje.pendencias],
      ['Passagens de plantão pendentes', r.passagens_pendentes], ['Marketing vencendo', r.marketing_vencendo]];
    if (estado.serie) estado.serie.meses.forEach(function (m) {
      linhas.push(['Entradas ' + MESES[m.mes - 1] + '/' + estado.serie.ano, m.agendados + m.avulsos]);
    });
    var url = URL.createObjectURL(new Blob(['\ufeff' + linhas.map(function (l) { return l.join(';'); }).join('\r\n')],
      { type: 'text/csv;charset=utf-8' }));
    var a = el('a'); a.href = url; a.download = 'painel-pedi-' + r.data + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function desenhar() {
    var dash = document.getElementById('tab-dashboard');
    if (!dash || !estado.dados) return;
    var d = estado.dados; var r = d.resumo;
    var painel = el('div'); painel.id = 'pd-painel';

    var topo = el('div', 'pd-topo');
    var t = el('div');
    t.append(el('h1', '', 'Painel de Controle'), el('p', '', 'Visão geral da operação do parque estadual, fauna e visitantes.'));
    var exp = el('button', 'pd-exportar'); exp.type = 'button';
    exp.append(ic('fa-download'), document.createTextNode('Exportar relatório'));
    exp.addEventListener('click', exportar);
    topo.append(t, exp);

    var abas = el('div', 'pd-abas'); abas.setAttribute('role', 'tablist');
    ABAS.forEach(function (a) {
      var b = el('button', '', a[1]); b.type = 'button'; b.dataset.aba = a[0];
      b.setAttribute('role', 'tab');
      b.addEventListener('click', function () { estado.aba = a[0]; filtrar(); });
      abas.appendChild(b);
    });

    var grade = el('div', 'pd-grade');
    var ontem = estado.serie ? estado.serie.entradas_ontem : null;
    var entradas = r.bilheteria_hoje.entradas;
    var varia = null; var notaVis = numero(r.bilheteria_hoje.vendas) + ' venda(s) registradas'; var caiu = false;
    if (ontem) {
      var pct = (entradas - ontem) / ontem * 100;
      caiu = pct < 0;
      varia = (caiu ? '▼ ' : '▲ ') + Math.abs(pct).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
      notaVis = 'vs. ontem';
    }
    var ativas = d.ordens.filter(function (o) { return o.status !== 'concluida' && o.status !== 'cancelada'; });
    var graves = r.ocorrencias.graves_abertas;
    var gruposN = r.plantel_por_grupo.length;
    grade.append(
      kpi('geral fauna', 'fa-paw', 'verde', 'Animais no plantel', r.plantel_total, null,
        gruposN + (gruposN === 1 ? ' grupo faunístico' : ' grupos faunísticos')),
      kpi('geral visitantes', 'fa-users', 'verde', 'Visitantes hoje', entradas, varia, notaVis, caiu),
      kpi('geral visitantes', 'fa-calendar-days', 'ambar', 'Agendamentos CEA hoje', r.cea_hoje.agendamentos, null,
        numero(r.cea_hoje.quantidade_prevista) + ' pessoas previstas'),
      kpi('geral fauna operacao', 'fa-triangle-exclamation', 'alerta', 'Ocorrências abertas', r.ocorrencias.abertas,
        graves ? graves + ' grave(s)' : null, graves ? 'a tratar' : graves === 0 ? 'nenhuma grave' : 'no parque', true),
      kpi('fauna operacao', 'fa-list-check', 'ambar', 'Rotina pendente', r.rotina_hoje.pendencias, null,
        r.rotina_hoje.feitas + ' de ' + r.rotina_hoje.esperadas + ' marcações feitas'),
      kpi('operacao', 'fa-clipboard-check', 'verde', 'Passagens de plantão', r.passagens_pendentes, null, 'aguardando recebimento'),
      kpi('operacao', 'fa-bullhorn', 'ambar', 'Marketing vencendo', r.marketing_vencendo, null, 'demandas no prazo limite'),
      kpi('manutencao', 'fa-screwdriver-wrench', 'ambar', 'Ordens abertas', ativas.length, null, 'em aberto ou em execução'));
    grade.appendChild(blocoAtencao(d));
    grade.append(graficoVisitas(), composicao(r));

    var ordens = cartao('pd-lista-cartao', 'manutencao');
    ordens.appendChild(cabecalho('Ordens de serviço', 'Abertas, por prioridade'));
    ordens.appendChild(lista(ativas.slice(0, 8).map(function (o) {
      return { titulo: o.titulo, detalhe: o.local, tom: 'ambar', icone: 'fa-screwdriver-wrench',
        rotulo: acentuar(o.prioridade) };
    }), 'Nenhuma ordem aberta.'));
    grade.appendChild(ordens);

    var todas = atividades(d);
    ABAS.forEach(function (a) {
      var itens = (a[0] === 'geral' ? todas : todas.filter(function (i) { return i.aba === a[0]; })).slice(0, 6);
      var c = cartao('pd-atividade', a[0]);
      c.appendChild(cabecalho('Atividade recente', 'Últimas movimentações do parque'));
      c.appendChild(lista(itens, 'Nada registrado nesta área ainda.'));
      grade.appendChild(c);
    });

    var espera = document.getElementById('pd-carregando'); if (espera) espera.remove();
    painel.append(topo, abas, grade);
    var antigo = document.getElementById('pd-painel');
    if (antigo) antigo.replaceWith(painel); else dash.appendChild(painel);
    dash.classList.add('pd-pronto');
    filtrar();
  }

  function ciclo() {
    trocarLogo();
    vestirCasca();
    var dash = document.getElementById('tab-dashboard');
    var u = usuario();
    if (!u) {
      if (estado.dados) {
        estado.dados = estado.serie = estado.dono = null; estado.quando = 0;
        var p = document.getElementById('pd-painel'); if (p) p.remove();
        if (dash) dash.classList.remove('pd-pronto');
      }
      return;
    }
    var visivel = dash && dash.classList.contains('active') && !document.hidden;
    if (visivel && !estado.dados && !document.getElementById('pd-carregando')) {
      var espera = el('p', '', 'Carregando o painel…'); espera.id = 'pd-carregando';
      espera.setAttribute('role', 'status'); dash.appendChild(espera);
    }
    if (visivel && (estado.dono !== u.id || Date.now() - estado.quando > 60000)) carregar();
  }
  /* Voltar ao painel busca de novo na hora. */
  document.addEventListener('click', function (ev) {
    if (ev.target.closest && ev.target.closest('#btn-tab-dashboard')) { estado.quando = 0; setTimeout(ciclo, 60); }
  });
  trocarLogo();
  setInterval(ciclo, 800);
})();

/* ============================================================
   Ártemis PEDI — telas organizadas em abas, agenda em calendário,
   caixa da bilheteria e gráfico de peso. Só reorganiza e lê: os
   formulários e as regras continuam sendo os do sistema.
   ============================================================ */
(function () {
  'use strict';
  if (window.ARTEMIS_INSTANCIA !== 'pedi') return;

  var SVG = 'http://www.w3.org/2000/svg';
  function $(id) { return document.getElementById(id); }
  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto != null) n.textContent = texto;
    return n;
  }
  function botao(texto, classe, acao) {
    var b = el('button', classe, texto);
    b.type = 'button';
    b.addEventListener('click', function () { acao(b); });
    return b;
  }
  function aviso(msg, tipo) { if (window.showToast) window.showToast(msg, tipo); }
  function api(caminho, opcoes) {
    var base = String(window.ARTEMIS_API || '').replace(/\/+$/, '');
    return fetch(base + caminho, opcoes).then(function (r) {
      return r.json().then(function (j) { j.httpStatus = r.status; return j; });
    }).catch(function () { return { ok: false, msg: 'Sem resposta do servidor.' }; });
  }
  // Leitura simples: devolve o JSON só quando ok; senão null, para a
  // tela declarar que não conferiu em vez de fingir ordem. (Sem isto,
  // o topo do CEA/ADM chamava pedir inexistente nesta camada, o erro
  // interrompia o showTab e o clique em Materiais voltava para Agenda.)
  function pedir(caminho) {
    return api(caminho).then(function (j) { return j && j.ok ? j : null; });
  }
  function hoje() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(new Date());
  }
  function diaDe(iso) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(new Date(iso));
  }
  function horaDe(iso) {
    return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Recife', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  }
  function reais(c) { return (Number(c || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }

  /* ---------- Abas ---------- */
  function escondido(n) { return n.style.display === 'none'; }
  function criarAbas(destino, lista) {
    var barra = el('div', 'pd-abas-tela');
    barra.setAttribute('role', 'tablist');
    var corpo = el('div');
    var abas = lista.filter(function (a) { return a.nos.some(Boolean); }).map(function (a) {
      var painel = el('div', 'pd-painel-aba');
      painel.setAttribute('role', 'tabpanel');
      a.nos.filter(Boolean).forEach(function (n) { painel.appendChild(n); });
      var b = botao(a.nome, 'pd-aba-tela', function () { ir(a.id); });
      b.setAttribute('role', 'tab');
      barra.appendChild(b);
      corpo.appendChild(painel);
      return { id: a.id, b: b, painel: painel, nos: a.nos.filter(Boolean), aoAbrir: a.aoAbrir };
    });
    function disponivel(a) { return !a.nos.every(escondido); }
    var atual = null;
    function ir(id) {
      var alvo = abas.filter(function (a) { return a.id === id && disponivel(a); })[0]
        || abas.filter(disponivel)[0];
      if (!alvo) return;
      atual = alvo.id;
      abas.forEach(function (a) {
        a.painel.hidden = a !== alvo;
        a.b.setAttribute('aria-selected', String(a === alvo));
        a.b.hidden = !disponivel(a);
      });
      if (alvo.aoAbrir) alvo.aoAbrir();
    }
    // Permissão muda o que o sistema esconde: a barra acompanha.
    var vigia = new MutationObserver(function () {
      abas.forEach(function (a) { a.b.hidden = !disponivel(a); });
      var a = abas.filter(function (x) { return x.id === atual; })[0];
      if (a && !disponivel(a)) ir(null);
    });
    abas.forEach(function (a) {
      a.nos.forEach(function (n) { vigia.observe(n, { attributes: true, attributeFilter: ['style'] }); });
    });
    destino.append(barra, corpo);
    ir(lista[0].id);
    return { ir: ir, atual: function () { return atual; } };
  }

  /* ---------- CEA: calendário + abas ---------- */
  var TIPOS = { visita_guiada: 'Visita guiada', visita_escolar: 'Visita escolar', zoobastidores: 'Zoobastidores',
    trilha: 'Trilha', evento: 'Evento', atividade_publico: 'Atividade com público',
    educacao_ambiental: 'Educação ambiental', parque_itinerante: 'Parque Itinerante' };
  var STATUS = { solicitado: 'A confirmar', confirmado: 'Confirmado', realizado: 'Realizado', cancelado: 'Cancelado' };
  var cal = { mes: null, dia: null, itens: [], podeEditar: false, pedido: 0 };
  var abasCea = null;

  function abrirFormulario(aberto) {
    var f = $('pd-cea-form');
    if (f) f.hidden = !aberto;
    if (aberto && f) f.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function novoAgendamento() {
    window.limparAgendamentoCea();
    if (cal.dia) {
      $('cea-inicio').value = cal.dia + 'T09:00';
      $('cea-fim').value = cal.dia + 'T11:00';
    }
    abrirFormulario(true);
  }
  function mudarMes(passo) {
    var p = cal.mes.split('-').map(Number);
    cal.mes = new Date(Date.UTC(p[0], p[1] - 1 + passo, 1)).toISOString().slice(0, 7);
    cal.dia = null;
    carregarCalendario();
  }
  function carregarCalendario() {
    if (!$('pd-cal')) return;
    cal.mes = cal.mes || hoje().slice(0, 7);
    var p = cal.mes.split('-').map(Number);
    var ultimo = new Date(Date.UTC(p[0], p[1], 0)).getUTCDate();
    var meu = ++cal.pedido;
    api('/agendamentos-cea?de=' + cal.mes + '-01&ate=' + cal.mes + '-' + ultimo).then(function (j) {
      if (meu !== cal.pedido) return;
      if (!j.ok) { $('pd-cal').textContent = j.msg || 'Não foi possível carregar a agenda.'; return; }
      cal.itens = j.agendamentos || [];
      cal.podeEditar = Boolean(j.pode_editar);
      if (!cal.dia) cal.dia = hoje().slice(0, 7) === cal.mes ? hoje() : cal.mes + '-01';
      desenharCalendario(p, ultimo);
    });
  }
  function desenharCalendario(p, ultimo) {
    var caixa = $('pd-cal');
    caixa.textContent = '';
    var cab = el('div', 'pd-cal-cab');
    var nome = new Date(Date.UTC(p[0], p[1] - 1, 15)).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    var setaA = botao('‹', 'pd-seta', function () { mudarMes(-1); });
    setaA.setAttribute('aria-label', 'Mês anterior');
    var setaD = botao('›', 'pd-seta', function () { mudarMes(1); });
    setaD.setAttribute('aria-label', 'Próximo mês');
    var pendentes = cal.itens.filter(function (a) { return a.status === 'solicitado'; }).length;
    cab.append(setaA, el('h4', 'pd-cal-mes', nome), setaD,
      el('span', 'pd-cal-resumo', cal.itens.length + ' agendamentos no mês' + (pendentes ? ', ' + pendentes + ' a confirmar' : '')));
    if (cal.podeEditar) cab.appendChild(botao('Novo agendamento', 'pd-btn pd-btn-principal', novoAgendamento));
    var grade = el('div', 'pd-cal-grade');
    ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].forEach(function (d) { grade.appendChild(el('span', 'pd-cal-semana', d)); });
    var vazios = new Date(Date.UTC(p[0], p[1] - 1, 1)).getUTCDay();
    for (var v = 0; v < vazios; v++) grade.appendChild(el('span'));
    for (var d = 1; d <= ultimo; d++) {
      (function (dia) {
        var lista = cal.itens.filter(function (a) { return diaDe(a.inicio) === dia && a.status !== 'cancelado'; });
        var b = botao('', 'pd-cal-dia' + (dia === cal.dia ? ' sel' : '') + (dia === hoje() ? ' hoje' : ''), function () {
          cal.dia = dia;
          desenharCalendario(p, ultimo);
        });
        b.appendChild(el('b', null, String(Number(dia.slice(8)))));
        if (lista.length) {
          var gente = lista.reduce(function (s, a) { return s + (a.quantidade_prevista || 0); }, 0);
          b.appendChild(el('small', lista.some(function (a) { return a.status === 'solicitado'; }) ? 'pend' : '',
            lista.length + (lista.length > 1 ? ' grupos' : ' grupo')));
          if (gente) b.appendChild(el('em', null, gente + ' pessoas'));
        }
        b.setAttribute('aria-label', dia.split('-').reverse().join('/') + ', ' + lista.length + ' agendamentos');
        grade.appendChild(b);
      })(cal.mes + '-' + String(d).padStart(2, '0'));
    }
    var lado = el('div', 'pd-cal-lado');
    lado.appendChild(el('h4', null, 'Dia ' + cal.dia.split('-').reverse().slice(0, 2).join('/')));
    var doDia = cal.itens.filter(function (a) { return diaDe(a.inicio) === cal.dia; });
    if (!doDia.length) lado.appendChild(el('p', 'pd-vazio-tela', 'Nada marcado neste dia.'));
    doDia.forEach(function (a) {
      var c = el('article', 'pd-ficha s-' + a.status);
      c.append(el('span', 'pd-selo', STATUS[a.status] || a.status),
        el('strong', null, horaDe(a.inicio) + '  ' + (a.instituicao || TIPOS[a.tipo] || a.tipo)),
        el('p', null, (TIPOS[a.tipo] || a.tipo)
          + (a.quantidade_prevista != null ? ', ' + a.quantidade_prevista + ' previstos' : '')
          + (a.quantidade_compareceu != null ? ', ' + a.quantidade_compareceu + ' compareceram' : '')
          + (a.espaco ? ', ' + a.espaco : '')));
      String(a.setores_envolvidos || '').split(',').filter(Boolean).forEach(function (s) {
        c.appendChild(el('span', 'pd-selo pd-selo-alerta', 'Aviso ' + s.toUpperCase()));
      });
      if (a.pode_editar && a.status !== 'cancelado') {
        var acoes = el('div', 'pd-acoes');
        if (a.status === 'solicitado') acoes.appendChild(botao('Confirmar', 'pd-btn pd-btn-principal', function (b) { confirmar(a, b); }));
        if (a.status === 'confirmado' && !a.checkin_em) acoes.appendChild(botao('Check-in', 'pd-btn pd-btn-principal', function () {
          if (window.checkinCea) window.checkinCea(a.id);
        }));
        acoes.appendChild(botao('Editar', 'pd-btn', function () {
          // O editor do sistema procura na lista que ele mesmo carregou.
          Promise.resolve(window.carregarCea()).then(function () { window.editarAgendamentoCea(a.id); });
        }));
        c.appendChild(acoes);
      }
      lado.appendChild(c);
    });
    var corpo = el('div', 'pd-cal-corpo');
    corpo.append(grade, lado);
    caixa.append(cab, corpo);
  }
  function confirmar(a, b) {
    b.disabled = true;
    api('/agendamentos-cea/' + a.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'confirmado' }) }).then(function (j) {
      b.disabled = false;
      if (!j.ok) { aviso(j.msg || 'Não foi possível confirmar.', 'erro'); return; }
      aviso('Agendamento confirmado.');
      window.carregarCea();
    });
  }
  function organizarCea() {
    var tab = $('tab-cea'), form = $('cea-form'), lista = $('lista-cea'), completo = $('cea-completo-forms');
    if (!tab || !form || !completo || $('pd-cal')) return;
    var cartao = form.parentElement;
    var calendario = el('div', 'pd-cartao'); calendario.id = 'pd-cal';
    var embrulho = el('div', 'pd-cartao'); embrulho.id = 'pd-cea-form'; embrulho.hidden = true;
    var topo = el('div', 'pd-cartao-topo');
    topo.append(el('h4', null, 'Agendamento'), botao('Fechar', 'pd-btn', function () { abrirFormulario(false); }));
    embrulho.append(topo, form, $('cea-salvar').parentElement);
    var filtro = $('cea-filtro-tipo').parentElement;
    var todos = el('details', 'pd-cartao');
    todos.appendChild(el('summary', null, 'Lista completa, com filtros'));
    todos.append(filtro, lista);
    // Cada título do bloco completo vira um grupo.
    var grupos = {}, chave = null;
    Array.prototype.slice.call(completo.children).forEach(function (n) {
      if (n.tagName === 'H4') { chave = n.textContent.split(/[ (]/)[0]; grupos[chave] = el('div', 'pd-cartao'); }
      if (chave) grupos[chave].appendChild(n);
    });
    var resumo = $('cea-resumo');
    cartao.textContent = '';
    cartao.className = 'pd-telas';
    var g = function (nomes) { return nomes.map(function (n) { if (grupos[n]) completo.appendChild(grupos[n]); return grupos[n]; }); };
    var equipe = g(['Equipe', 'Escala', 'Frequência']), cert = g(['Certificados']), bio = g(['Biofatos']),
      ev = g(['Eventos']), img = g(['Autorização']);
    var relatorio = el('div', 'pd-cartao'); relatorio.id = 'pd-cea-relatorio';
    relatorio.appendChild(el('h4', null, 'Relatórios de público'));
    var relCorpo = el('div'); relatorio.appendChild(relCorpo);
    var paineis = el('div');
    cartao.appendChild(paineis);
    abasCea = criarAbas(paineis, [
      { id: 'agenda', nome: 'Agenda', nos: [calendario, embrulho, todos] },
      { id: 'equipe', nome: 'Equipe e escala', nos: [resumo].concat(equipe) },
      { id: 'cert', nome: 'Certificados', nos: cert },
      { id: 'bio', nome: 'Biofatos e jogos', nos: bio },
      { id: 'eventos', nome: 'Eventos', nos: ev },
      { id: 'imagem', nome: 'Uso de imagem', nos: img },
      { id: 'relatorio', nome: 'Relatórios de público', nos: [relatorio] }
    ]);
    window.ceaAbaAtual = function () { return abasCea ? abasCea.atual() : 'agenda'; };
    window.abrirCeaAba = function (id) {
      if (abasCea) abasCea.ir(id);
      // O topo monta no showTab com a aba anterior; remontar aqui faz
      // pílulas e alertas acompanharem o grupo aberto pela barra.
      if (window.montarTopoCeaPedi) window.montarTopoCeaPedi('cea');
    };
    window.carregarRelatorioPublicoCea = function () {
      pedir('/cea/relatorio-publico').then(function (j) {
        relCorpo.textContent = '';
        if (!j || !j.ok) { relCorpo.appendChild(el('p', 'pd-vazio-tela', 'Não foi possível conferir o relatório agora.')); return; }
        if (!j.linhas.length) { relCorpo.appendChild(el('p', 'pd-vazio-tela', 'Nenhuma visita registrada ainda.')); return; }
        j.linhas.forEach(function (l) {
          var linha = el('div', 'pd-ficha');
          linha.append(el('strong', null, (TIPOS[l.tipo] || l.tipo) + ' · ' + l.publico),
            el('p', null, l.visitas + ' visita(s), ' + l.previsto + ' previstos, '
              + l.compareceu + ' compareceram em ' + l.checkins + ' check-in(s)'));
          relCorpo.appendChild(linha);
        });
        relCorpo.appendChild(el('p', null, 'Total: ' + j.totais.visitas + ' visita(s), '
          + j.totais.previsto + ' previstos, ' + j.totais.compareceu + ' compareceram.'));
      });
    };
    // Formulários do CEA completo só para quem opera: reaplica o gate
    // nos nós já movidos para os grupos.
    if (window.aplicarGateCeaCompleto) window.aplicarGateCeaCompleto();
    // O carregamento do sistema ainda procura este bloco pelo id.
    completo.hidden = true;
    cartao.appendChild(completo);

    var carregar = window.carregarCea;
    window.carregarCea = function () {
      var r = carregar.apply(this, arguments);
      carregarCalendario();
      if (window.carregarRelatorioPublicoCea) window.carregarRelatorioPublicoCea();
      return r;
    };
    carregarCalendario();
    var editar = window.editarAgendamentoCea;
    window.editarAgendamentoCea = function (id) {
      abasCea.ir('agenda');
      abrirFormulario(true);
      editar(id);
    };
    var salvar = window.salvarAgendamentoCea;
    window.salvarAgendamentoCea = function () {
      return Promise.resolve(salvar.apply(this, arguments)).then(function () {
        if (!$('cea-inicio').value) abrirFormulario(false);
      });
    };
  }

  /* ---------- Bilheteria: caixa ---------- */
  var CATEGORIAS = [['geral', 'Inteira (geral)'], ['meia_entrada', 'Meia-entrada'], ['escola', 'Escola'], ['grupo', 'Grupo'], ['faculdade', 'Faculdade']];
  var pdv = { qtd: {}, preco: {}, forma: 'pix', publico: 'grupo', recebido: '', cobranca: 'pago', motivo: '', autorizou: '', lotacaoEstourada: false };
  function precosVigentes(lista) {
    var dia = hoje(), mapa = {};
    lista.filter(function (p) {
      return p.ativo !== false && String(p.vigencia_inicio).slice(0, 10) <= dia
        && (!p.vigencia_fim || String(p.vigencia_fim).slice(0, 10) >= dia);
    }).sort(function (a, b) {
      return String(b.vigencia_inicio).localeCompare(String(a.vigencia_inicio)) || b.id - a.id;
    }).forEach(function (p) { if (mapa[p.categoria] == null) mapa[p.categoria] = p.preco_centavos; });
    return mapa;
  }
  function total() {
    return CATEGORIAS.reduce(function (s, c) { return s + (pdv.qtd[c[0]] || 0) * (pdv.preco[c[0]] || 0); }, 0);
  }
  function entradas() { return CATEGORIAS.reduce(function (s, c) { return s + (pdv.qtd[c[0]] || 0); }, 0); }
  function escolha(rotulo, opcoes, campo) {
    var g = el('div', 'pd-escolha');
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', rotulo);
    g.appendChild(el('span', null, rotulo));
    opcoes.forEach(function (o) {
      var b = botao(o[1], 'pd-btn', function () { pdv[campo] = o[0]; desenharPdv(); });
      b.setAttribute('aria-pressed', String(pdv[campo] === o[0]));
      g.appendChild(b);
    });
    return g;
  }
  function desenharPdv() {
    var caixa = $('pd-pdv');
    if (!caixa) return;
    caixa.textContent = '';
    var itens = el('div', 'pd-pdv-itens');
    itens.appendChild(el('h4', null, 'Venda sem agendamento'));
    var comPreco = pdv.cobranca === 'gratuidade' ? CATEGORIAS : CATEGORIAS.filter(function (c) { return pdv.preco[c[0]] != null; });
    if (!comPreco.length) itens.appendChild(el('p', 'pd-vazio-tela', 'Nenhum preço vigente. O administrador cadastra em “Preços e lotação”.'));
    comPreco.forEach(function (c) {
      var id = c[0], linha = el('div', 'pd-linha-item');
      var nome = el('div');
      nome.append(el('strong', null, c[1]), el('small', null, pdv.cobranca === 'gratuidade' ? 'gratuidade' : reais(pdv.preco[id])));
      var menos = botao('−', 'pd-passo', function () { pdv.qtd[id] = Math.max(0, (pdv.qtd[id] || 0) - 1); desenharPdv(); });
      menos.setAttribute('aria-label', 'Tirar ' + c[1]);
      var mais = botao('+', 'pd-passo', function () { pdv.qtd[id] = (pdv.qtd[id] || 0) + 1; desenharPdv(); });
      mais.setAttribute('aria-label', 'Somar ' + c[1]);
      var n = el('input', 'pd-qtd');
      n.type = 'number'; n.min = '0'; n.value = pdv.qtd[id] || 0;
      n.setAttribute('aria-label', 'Quantidade de ' + c[1]);
      n.addEventListener('change', function () { pdv.qtd[id] = Math.max(0, Math.floor(Number(n.value) || 0)); desenharPdv(); });
      linha.append(nome, menos, n, mais);
      itens.appendChild(linha);
    });
    var resumo = el('div', 'pd-pdv-resumo');
    resumo.append(el('span', null, entradas() === 1 ? '1 entrada' : entradas() + ' entradas'),
      el('b', 'pd-total', reais(pdv.cobranca === 'gratuidade' ? 0 : total())),
      escolha('Cobrança', [['pago', 'Pago'], ['gratuidade', 'Gratuidade']], 'cobranca'),
      escolha('Público', [['grupo', 'Grupo'], ['escola', 'Escola'], ['faculdade', 'Faculdade']], 'publico'));
    if (pdv.cobranca === 'gratuidade') {
      var campoGrat = function (rotulo, campo, dica) {
        var rot = el('label', 'pd-troco', rotulo);
        var inp = el('input'); inp.type = 'text'; inp.value = pdv[campo]; inp.placeholder = dica;
        inp.addEventListener('input', function () { pdv[campo] = inp.value; });
        rot.appendChild(inp);
        return rot;
      };
      resumo.append(campoGrat('Motivo da gratuidade', 'motivo', 'Por que não cobra'),
        campoGrat('Quem autorizou', 'autorizou', 'Nome de quem autorizou'));
    } else {
      resumo.appendChild(escolha('Pagamento', [['pix', 'Pix'], ['cartao', 'Cartão'], ['dinheiro', 'Dinheiro']], 'forma'));
    }
    if (pdv.cobranca !== 'gratuidade' && pdv.forma === 'dinheiro') {
      var rot = el('label', 'pd-troco', 'Valor recebido (R$)');
      var rec = el('input');
      rec.type = 'number'; rec.min = '0'; rec.step = '0.01'; rec.value = pdv.recebido;
      var saida = el('output');
      var calcular = function () {
        pdv.recebido = rec.value;
        var t = Math.round(Number(rec.value) * 100) - total();
        saida.textContent = !rec.value ? '' : t >= 0 ? 'Troco: ' + reais(t) : 'Faltam ' + reais(-t);
      };
      rec.addEventListener('input', calcular);
      rot.append(rec, saida);
      resumo.appendChild(rot);
      calcular();
    }
    var acoes = el('div', 'pd-acoes');
    var vender = botao(pdv.cobranca === 'gratuidade' ? 'Registrar gratuidade' : 'Concluir venda',
      'pd-btn pd-btn-principal pd-btn-grande', function (b) { registrarVenda(b, false); });
    vender.disabled = !entradas();
    acoes.appendChild(vender);
    if (pdv.lotacaoEstourada && entradas()) {
      acoes.appendChild(botao('Confirmar lotação estourada', 'pd-btn pd-btn-grande',
        function (b) { registrarVenda(b, true); }));
    }
    if (entradas()) acoes.appendChild(botao('Limpar', 'pd-btn', function () { pdv.qtd = {}; pdv.recebido = ''; desenharPdv(); }));
    resumo.appendChild(acoes);
    caixa.append(itens, resumo);
  }
  function registrarVenda(b, confirmarLotacao) {
    return window.travarBotaoDurante(b, function () {
      var itens = CATEGORIAS.filter(function (c) { return pdv.qtd[c[0]] > 0; })
        .map(function (c) { return { categoria: c[0], quantidade: pdv.qtd[c[0]] }; });
      var corpo = { publico: pdv.publico, quantidade_entradas: entradas(), itens: itens };
      if (pdv.cobranca === 'gratuidade') {
        corpo.cobranca = 'gratuidade';
        corpo.motivo_gratuidade = pdv.motivo.trim();
        corpo.gratuidade_autorizada_nome = pdv.autorizou.trim();
        if (!corpo.motivo_gratuidade || !corpo.gratuidade_autorizada_nome) {
          aviso('Gratuidade avulsa exige motivo e quem autorizou.', 'erro'); return;
        }
      } else {
        corpo.forma_pagamento = pdv.forma;
      }
      if (confirmarLotacao) corpo.confirmar_lotacao = true;
      corpo.chave_idempotencia = window.chaveTentativaIdempotente('bilheteria:venda', corpo);
      return api('/bilheteria/vendas', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo) }).then(function (j) {
        if (!j.ok) {
          aviso(j.msg || 'Não foi possível registrar a venda.', 'erro');
          var perfil = '';
          try { perfil = usuarioLogado.perfil; } catch (e) {}
          if (j.codigo === 'lotacao_excedida' && ['supervisao', 'adm'].indexOf(perfil) >= 0) {
            pdv.lotacaoEstourada = true;
            desenharPdv();
          }
          return;
        }
        window.concluirTentativaIdempotente('bilheteria:venda');
        aviso('Venda registrada: ' + reais(j.venda.total_centavos) + '.');
        pdv.qtd = {}; pdv.recebido = ''; pdv.motivo = ''; pdv.autorizou = '';
        pdv.lotacaoEstourada = false;
        window.carregarBilheteria();
      });
    });
  }
  function atualizarBilheteria() {
    Promise.all([api('/bilheteria/precos'), api('/bilheteria/lotacao?data=' + hoje())]).then(function (r) {
      if (r[0].ok) pdv.preco = precosVigentes(r[0].precos || []);
      desenharPdv();
      var l = r[1], m = $('pd-lotacao');
      if (!m || !l.ok) return;
      m.textContent = '';
      m.append(el('b', null, Number(l.entradas_registradas).toLocaleString('pt-BR')),
        el('span', null, l.capacidade_geral
          ? 'entradas hoje, de ' + Number(l.capacidade_geral).toLocaleString('pt-BR') + ' de capacidade'
          : 'entradas hoje (sem limite de lotação cadastrado)'));
      if (l.capacidade_geral) {
        var trilho = el('i'), cheio = el('u');
        var pc = Math.min(100, l.entradas_registradas / l.capacidade_geral * 100);
        cheio.style.width = pc + '%';
        if (pc >= 90) cheio.className = 'alto';
        trilho.appendChild(cheio);
        m.appendChild(trilho);
      }
    });
  }
  function organizarBilheteria() {
    var tab = $('tab-bilheteria'), form = $('bilheteria-form'), admin = $('bilheteria-admin');
    if (!tab || !form || !admin || $('pd-pdv')) return;
    var cartao = form.parentElement;
    var lotacao = el('div', 'pd-cartao pd-lotacao'); lotacao.id = 'pd-lotacao';
    var venda = el('div', 'pd-cartao pd-pdv'); venda.id = 'pd-pdv';
    var bloco = function (titulo, no) { var c = el('div', 'pd-cartao'); if (titulo) c.appendChild(titulo); c.appendChild(no); return c; };
    var listaAg = $('bilheteria-agendamentos'), listaV = $('bilheteria-vendas');
    var agendados = bloco(listaAg.previousElementSibling, listaAg);
    var vendas = bloco(listaV.previousElementSibling, listaV);
    var caixaDia = bloco(null, $('bilheteria-caixa'));
    var trilhaGrat = $('bilheteria-gratuidades-caixa');
    var precos = bloco(null, admin);
    var antigos = el('div'); antigos.hidden = true;
    antigos.append(form, $('bilheteria-lotacao'));
    cartao.textContent = '';
    cartao.className = 'pd-telas';
    cartao.appendChild(lotacao);
    var relatorio = el('div', 'pd-cartao'); relatorio.id = 'pd-cea-relatorio';
    relatorio.appendChild(el('h4', null, 'Relatórios de público'));
    var relCorpo = el('div'); relatorio.appendChild(relCorpo);
    var paineis = el('div');
    cartao.appendChild(paineis);
    criarAbas(paineis, [
      { id: 'vender', nome: 'Vender', nos: [venda] },
      { id: 'agendados', nome: 'Agendados de hoje', nos: [agendados] },
      { id: 'caixa', nome: 'Vendas e caixa', nos: trilhaGrat ? [vendas, trilhaGrat, caixaDia] : [vendas, caixaDia] },
      { id: 'precos', nome: 'Preços e lotação', nos: [precos] }
    ]);
    cartao.appendChild(antigos);
    // Quem só lê não vende; só o adm mexe em preço.
    var espelhar = function () {
      venda.style.display = form.style.display;
      caixaDia.style.display = $('bilheteria-caixa').style.display;
      precos.style.display = admin.style.display;
    };
    var vigia = new MutationObserver(espelhar);
    [form, admin, $('bilheteria-caixa')].forEach(function (n) { vigia.observe(n, { attributes: true, attributeFilter: ['style'] }); });
    var carregar = window.carregarBilheteria;
    window.carregarBilheteria = function () {
      return Promise.resolve(carregar.apply(this, arguments)).then(function (r) { espelhar(); atualizarBilheteria(); return r; });
    };
    // Quem chega direto (sem o clique no menu) também vê o caixa montado.
    espelhar();
    atualizarBilheteria();
  }

  /* ---------- Plantel: abas + gráfico de peso ---------- */
  var peso = { animal: '' };
  var abasPlantel = null;
  function listaAnimais() { try { return glob.ave || []; } catch (e) { return []; } }
  function prepararPeso() {
    var sel = $('pd-peso-animal');
    if (!sel) return;
    var lista = listaAnimais().slice().sort(function (a, b) { return String(a.nome).localeCompare(String(b.nome), 'pt-BR'); });
    sel.textContent = '';
    sel.appendChild(new Option(lista.length ? 'Escolha o animal' : 'Nenhum animal cadastrado', ''));
    lista.forEach(function (a) { sel.appendChild(new Option(a.nome + (a.especie ? ' (' + a.especie + ')' : ''), a.id)); });
    sel.value = peso.animal;
    if (peso.animal) mostrarPeso();
  }
  function mostrarPeso() {
    var caixa = $('pd-peso-corpo'), id = peso.animal;
    caixa.textContent = '';
    if (!id) return;
    api('/animais/' + id + '/historico').then(function (j) {
      if (id !== peso.animal) return;
      caixa.textContent = '';
      if (!j.ok) { caixa.appendChild(el('p', 'pd-vazio-tela', j.msg || 'Não foi possível carregar o histórico.')); return; }
      var pontos = [];
      (j.eventos || []).forEach(function (ev) {
        var r = ev.registro, g = ev.tipo === 'prontuario' ? r.peso_atual : ev.tipo === 'consulta' ? r.peso : null;
        if (g > 0 && ev.data) pontos.push({ dia: String(ev.data).length > 10 ? diaDe(ev.data) : ev.data, g: Number(g),
          origem: ev.tipo === 'consulta' ? 'Consulta' : 'Prontuário' });
      });
      pontos.sort(function (a, b) { return a.dia.localeCompare(b.dia); });
      var animal = listaAnimais().filter(function (a) { return String(a.id) === String(id); })[0] || {};
      desenharPeso(caixa, pontos, Number(animal.peso_min) || null, Number(animal.peso_max) || null);
    });
  }
  function desenharPeso(caixa, pontos, min, max) {
    if (!pontos.length) {
      caixa.appendChild(el('p', 'pd-vazio-tela', 'Ainda não há pesagem deste animal. Ela entra ao salvar uma consulta ou um prontuário com o peso.'));
      return;
    }
    var g = function (n) { return n.toLocaleString('pt-BR') + ' g'; };
    var br = function (d) { return d.split('-').reverse().join('/'); };
    var ult = pontos[pontos.length - 1], ant = pontos[pontos.length - 2];
    var fora = (min && ult.g < min) ? 'abaixo do mínimo' : (max && ult.g > max) ? 'acima do máximo' : '';
    var resumo = el('p', 'pd-peso-resumo');
    resumo.append(el('b', null, g(ult.g)), el('span', null, 'em ' + br(ult.dia)));
    if (ant) {
      var dif = (ult.g - ant.g) / ant.g * 100;
      resumo.appendChild(el('span', null, (dif >= 0 ? '+' : '') + dif.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '% desde a pesagem anterior'));
    }
    if (min || max) resumo.appendChild(el('span', fora ? 'pd-alerta' : '', fora ? 'Peso ' + fora : 'Dentro da faixa'));
    caixa.appendChild(resumo);
    var L = 720, A = 280, e = 56, d = 16, t = 16, b = 30;
    var vals = pontos.map(function (p) { return p.g; }).concat(min || [], max || []);
    var baixo = Math.min.apply(null, vals), alto = Math.max.apply(null, vals);
    var folga = Math.max((alto - baixo) * 0.15, alto * 0.03, 1);
    baixo = Math.max(0, baixo - folga); alto += folga;
    var t0 = Date.parse(pontos[0].dia), t1 = Date.parse(ult.dia);
    var x = function (p) { return t1 === t0 ? (e + L - d) / 2 : e + (Date.parse(p.dia) - t0) / (t1 - t0) * (L - e - d); };
    var y = function (v) { return t + (alto - v) / (alto - baixo) * (A - t - b); };
    var s = document.createElementNS(SVG, 'svg');
    s.setAttribute('viewBox', '0 0 ' + L + ' ' + A);
    s.setAttribute('class', 'pd-grafico-peso');
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', 'Evolução do peso, ' + pontos.length + ' pesagens, última ' + g(ult.g));
    var no = function (tag, at, texto) {
      var n = document.createElementNS(SVG, tag);
      Object.keys(at).forEach(function (k) { n.setAttribute(k, at[k]); });
      if (texto != null) n.textContent = texto;
      s.appendChild(n);
      return n;
    };
    if (min && max && max > min) no('rect', { x: e, width: L - e - d, y: y(max), height: y(min) - y(max), class: 'faixa' });
    for (var i = 0; i <= 3; i++) {
      var v = baixo + (alto - baixo) * i / 3;
      no('line', { x1: e, x2: L - d, y1: y(v), y2: y(v), class: 'grade' });
      no('text', { x: e - 8, y: y(v) + 4, 'text-anchor': 'end' }, Math.round(v).toLocaleString('pt-BR'));
    }
    no('polyline', { points: pontos.map(function (p) { return x(p) + ',' + y(p.g); }).join(' '), class: 'linha' });
    pontos.forEach(function (p) {
      var c = no('circle', { cx: x(p), cy: y(p.g), r: 4.5, class: ((min && p.g < min) || (max && p.g > max)) ? 'ponto fora' : 'ponto' });
      var dica = document.createElementNS(SVG, 'title');
      dica.textContent = br(p.dia) + ': ' + g(p.g);
      c.appendChild(dica);
    });
    no('text', { x: x(pontos[0]), y: A - 8, 'text-anchor': pontos.length > 1 ? 'start' : 'middle' }, br(pontos[0].dia));
    if (t1 !== t0) no('text', { x: L - d, y: A - 8, 'text-anchor': 'end' }, br(ult.dia));
    caixa.appendChild(s);
    if (min && max) caixa.appendChild(el('p', 'pd-legenda', 'A área sombreada é a faixa do animal: ' + g(min) + ' a ' + g(max) + '.'));
    var tabela = el('table', 'pd-tabela');
    var linha = function (tag, cols) { var tr = el('tr'); cols.forEach(function (c) { tr.appendChild(el(tag, null, c)); }); tabela.appendChild(tr); };
    linha('th', ['Data', 'Peso', 'Registro']);
    pontos.slice().reverse().forEach(function (p) { linha('td', [br(p.dia), g(p.g), p.origem]); });
    caixa.appendChild(tabela);
  }
  function organizarPlantel() {
    var tab = $('tab-plantel');
    if (!tab || $('pd-peso-corpo') || !$('secao-clinica-grupo') || !$('secao-movimentacao-plantel')) return false;
    var pai = function (id) { var n = $(id); while (n && n.parentElement !== tab) n = n.parentElement; return n; };
    var cartaoPeso = el('div', 'pd-cartao');
    var rot = el('label', 'pd-peso-rotulo', 'Animal');
    var sel = el('select', 'input-modern'); sel.id = 'pd-peso-animal';
    sel.addEventListener('change', function () { peso.animal = sel.value; mostrarPeso(); });
    rot.appendChild(sel);
    var corpo = el('div'); corpo.id = 'pd-peso-corpo';
    cartaoPeso.append(rot, corpo);
    var lista = pai('lista-aves'), admin = pai('bloco-admin-ave'), pront = pai('step-pr-content-1'),
      prontLista = pai('lista-prontuarios'), rapido = pai('historico-rapido-panel'), modo = pai('msg-vet'),
      clinica = pai('secao-clinica-grupo'), mov = pai('secao-movimentacao-plantel');
    var exportar = Array.prototype.filter.call(tab.children, function (n) { return /Exportar CSV/.test(n.textContent) && n.children.length === 1; })[0];
    var paineis = el('div', 'pd-telas');
    tab.appendChild(paineis);
    abasPlantel = criarAbas(paineis, [
      { id: 'animais', nome: 'Animais', nos: [exportar, lista] },
      { id: 'cadastro', nome: 'Cadastrar', nos: [admin] },
      { id: 'prontuario', nome: 'Prontuário', nos: [modo, rapido, pront, prontLista] },
      { id: 'clinica', nome: 'Consultas e vacinas', nos: [clinica] },
      { id: 'peso', nome: 'Peso', nos: [cartaoPeso], aoAbrir: prepararPeso },
      { id: 'mov', nome: 'Movimentação', nos: [mov] }
    ]);
    // A tela fala em ave porque nasceu na falcoaria; no parque é animal.
    [['a_nome', 'Nome do animal'], ['a_anilha', 'Anilha, microchip ou marcação']].forEach(function (p) {
      if ($(p[0])) $(p[0]).placeholder = p[1];
    });
    var trocar = function (n) {
      var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), t;
      while ((t = w.nextNode())) {
        t.nodeValue = t.nodeValue.replace('Cadastrar Nova Ave', 'Cadastrar animal').replace('histórico da ave', 'histórico do animal')
          .replace('Selecione uma ave', 'Selecione um animal');
      }
    };
    trocar(tab);
    return true;
  }

  function organizar() {
    organizarCea();
    organizarBilheteria();
    organizarPlantel();
  }
  window.PediUI = { $: $, el: el, botao: botao, aviso: aviso, api: api, pedir: pedir, hoje: hoje, criarAbas: criarAbas };
  // O "+ Novo" do cabeçalho leva ao formulário certo, mesmo de outra aba.
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#tab-cea .art-page-primary, #tab-plantel .art-page-primary');
    if (!b) return;
    var cea = b.closest('#tab-cea');
    if (cea ? !(abasCea && cal.podeEditar) : !abasPlantel) return;
    e.stopImmediatePropagation();
    if (cea) { abasCea.ir('agenda'); novoAgendamento(); }
    else if (!escondido($('bloco-admin-ave'))) { abasPlantel.ir('cadastro'); $('a_nome').focus(); }
    else abasPlantel.ir('prontuario');
  }, true);
  // As seções clínicas entram depois do login: tenta ao abrir cada tela.
  var mostrar = window.showTab;
  window.showTab = function (id) {
    var r = mostrar.apply(this, arguments);
    if (id === 'tab-cea' || id === 'tab-bilheteria' || id === 'tab-plantel') organizar();
    return r;
  };
})();

/* ============================================================
   Ártemis PEDI — DNA, biotério, tratadores e almoxarifado.
   Organiza em abas, troca "digite o ID" por escolha pelo nome e
   traz os cadastros que só existiam na API.
   ============================================================ */
(function () {
  'use strict';
  var U = window.PediUI;
  if (!U) return;
  var $ = U.$, el = U.el, botao = U.botao, aviso = U.aviso, api = U.api, pedir = U.pedir, hoje = U.hoje;
  var feitas = {};

  function enviar(caminho, corpo) {
    return api(caminho, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  }
  function cartao(titulo) {
    var c = el('div', 'pd-cartao');
    if (titulo) c.appendChild(el('h4', null, titulo));
    return c;
  }
  function br(d) { return d ? String(d).slice(0, 10).split('-').reverse().join('/') : ''; }
  function num(n) { return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 3 }); }
  function tabela(colunas, linhas, vazio) {
    if (!linhas.length) return el('p', 'pd-vazio-tela', vazio);
    var rolo = el('div', 'pd-rolagem'), t = el('table', 'pd-tabela');
    var tr = el('tr');
    colunas.forEach(function (c) { tr.appendChild(el('th', null, c)); });
    t.appendChild(tr);
    linhas.forEach(function (l) {
      var r = el('tr');
      l.forEach(function (c) {
        var td = el('td');
        if (c && c.nodeType) td.appendChild(c); else td.textContent = c == null ? '' : c;
        r.appendChild(td);
      });
      t.appendChild(r);
    });
    rolo.appendChild(t);
    return rolo;
  }
  function preencher(sel, vazio, opcoes) {
    var antes = sel.value;
    sel.textContent = '';
    sel.appendChild(new Option(vazio, ''));
    opcoes.forEach(function (o) { sel.appendChild(new Option(o[1], o[0])); });
    sel.value = antes;
    if (sel.selectedIndex < 0) sel.value = '';
  }
  // O campo numérico de ID vira uma lista com o mesmo id: quem lê .value não muda.
  function virarLista(id, rotulo) {
    var velho = $(id);
    if (!velho) return null;
    if (velho.tagName === 'SELECT') return velho;
    var sel = el('select', velho.className);
    sel.id = id;
    sel.setAttribute('aria-label', rotulo);
    sel.appendChild(new Option(rotulo, ''));
    velho.replaceWith(sel);
    return sel;
  }
  // Formulário curto: campos = [nome, rótulo, tipo, opções].
  // anexoEntidade: campo tipo 'arquivo' sobe para o registro recém-criado.
  function formulario(titulo, campos, acao, aoEnviar, anexoEntidade) {
    var d = el('details', 'pd-cartao pd-novo');
    d.appendChild(el('summary', null, titulo));
    var f = el('form', 'pd-campos'), entradas = {}, arquivo = null;
    campos.forEach(function (c) {
      var l = el('label', null, c[1]), i;
      if (c[2] === 'lista') { i = el('select', 'input-modern'); preencher(i, 'Escolha', c[3] || []); }
      else { i = el('input', 'input-modern'); i.type = c[2] || 'text'; if (i.type === 'number') { i.step = 'any'; i.min = '0'; } }
      if (c[2] === 'arquivo') { i.type = 'file'; i.accept = 'image/*,application/pdf,.txt'; i.multiple = true; arquivo = i; }
      i.name = c[0];
      entradas[c[0]] = i;
      l.appendChild(i);
      f.appendChild(l);
    });
    var ok = el('button', 'pd-btn pd-btn-principal', acao);
    ok.type = 'submit';
    f.appendChild(ok);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      ok.disabled = true;
      var v = {};
      Object.keys(entradas).forEach(function (k) { if (entradas[k] !== arquivo) v[k] = entradas[k].value.trim(); });
      Promise.resolve(aoEnviar(v)).then(function (j) {
        if (!j.ok) { ok.disabled = false; aviso(j.msg || 'Não foi possível salvar.', 'erro'); return; }
        var criado = j.ocorrencia || j.ordem || j.registro || j.planta || j.residuo || {};
        var subir = arquivo && arquivo.files.length && anexoEntidade && criado.id && window.ArtemisRegistros
          ? window.ArtemisRegistros.enviarArquivos(anexoEntidade, criado.id, arquivo.files)
          : Promise.resolve({ falhas: [] });
        return subir.then(function (r) {
          ok.disabled = false;
          aviso(r.falhas.length ? 'Salvo, mas o anexo falhou: ' + r.falhas.join(' · ') : 'Salvo.', r.falhas.length ? 'erro' : undefined);
          f.reset();
          if (['ocorrencia_duc', 'planta', 'residuo_duc'].indexOf(anexoEntidade) >= 0 && window.carregarDuc) window.carregarDuc();
        });
      }).catch(function () { ok.disabled = false; aviso('Não foi possível salvar.', 'erro'); });
    });
    d.appendChild(f);
    d.entradas = entradas;
    return d;
  }
  function animaisERecintos() {
    return Promise.all([api('/animais'), api('/recintos')]).then(function (r) {
      var lista = function (j, a, b) { return (j[a] || j[b] || []).map(function (x) { return [x.id, x.nome]; }); };
      return { animais: lista(r[0], 'animais', 'aves'), recintos: lista(r[1], 'recintos', 'dados') };
    });
  }
  // Pega os irmãos de um título até o próximo título.
  function secao(titulo) {
    var c = el('div', 'pd-cartao'), n = titulo, prox;
    do { prox = n.nextElementSibling; c.appendChild(n); n = prox; } while (n && !/^H4$/.test(n.tagName));
    return c;
  }
  function titulo(raiz, comeco) {
    return Array.prototype.filter.call(raiz.querySelectorAll('h4'), function (h) { return h.textContent.indexOf(comeco) === 0; })[0];
  }
  function telas(tab, cartaoAntigo, abas, extras) {
    cartaoAntigo.textContent = '';
    cartaoAntigo.className = 'pd-telas';
    (extras || []).forEach(function (n) { if (n) cartaoAntigo.appendChild(n); });
    var alvo = el('div');
    cartaoAntigo.appendChild(alvo);
    return U.criarAbas(alvo, abas);
  }

  /* ---------- Tratadores ---------- */
  function carregarTurno() {
    var caixa = $('pd-turno');
    if (!caixa) return;
    var data = $('tratadores-data').value || hoje(), turno = $('tratadores-turno').value;
    api('/tratadores/pendencias?data=' + data + (turno ? '&turno=' + encodeURIComponent(turno) : '')).then(function (j) {
      caixa.textContent = '';
      if (!j.ok) { caixa.appendChild(el('p', 'pd-vazio-tela', j.msg || 'Não foi possível carregar o turno.')); return; }
      var grupos = {};
      j.pendencias.forEach(function (p) {
        var k = p.turno_nome + ' · ' + p.recinto_nome;
        (grupos[k] = grupos[k] || []).push(p);
      });
      var nomes = Object.keys(grupos);
      caixa.appendChild(el('h4', null, nomes.length
        ? (j.pendencias.length === 1 ? 'Falta 1 tarefa' : 'Faltam ' + j.pendencias.length + ' tarefas')
        : 'Tudo marcado neste dia.'));
      var grade = el('div', 'pd-grade');
      nomes.forEach(function (nome) {
        var c = el('article', 'pd-ficha');
        c.appendChild(el('strong', null, nome));
        var linha = el('div', 'pd-acoes');
        grupos[nome].forEach(function (p) {
          linha.appendChild(botao(p.item_nome, 'pd-btn pd-tarefa', function (b) {
            b.disabled = true;
            var pedido = p.registro_id
              ? enviar('/tratadores/rotina/' + p.registro_id + '/corrigir', { feito: true, motivo: 'Tarefa concluída depois.' })
              : enviar('/tratadores/rotina', { data: data, turno_id: p.turno_id, recinto_id: p.recinto_id, item_id: p.item_id, feito: true });
            pedido.then(function (r) {
              if (!r.ok) { b.disabled = false; aviso(r.msg || 'Não foi possível marcar.', 'erro'); return; }
              window.carregarTratadores();
            });
          }));
        });
        c.appendChild(linha);
        grade.appendChild(c);
      });
      caixa.appendChild(grade);
    });
  }
  function organizarTratadores() {
    var tab = $('tab-tratadores'), dvb = $('dvb-completo'), pend = $('tratadores-pendencias');
    if (!tab || !dvb || !pend) return;
    var velho = dvb.parentElement;
    var filtros = $('tratadores-data').parentElement;
    var turno = cartao(); turno.appendChild(filtros);
    var lista = el('div'); lista.id = 'pd-turno'; turno.appendChild(lista);
    var manual = $('tratadores-rotina-form'), marcada = titulo(velho, 'Rotina marcada');
    var mais = el('details', 'pd-cartao');
    mais.append(el('summary', null, 'Marcar com observação e ver o que já foi feito'), manual, marcada, $('tratadores-rotina'));
    var ocForm = $('tratadores-ocorrencia-form'), ocLista = titulo(velho, 'Ocorrências');
    var oc = cartao(); oc.append(ocForm);
    var ocs = cartao(); ocs.append(ocLista, $('tratadores-ocorrencias'));
    var plantel = secao(titulo(velho, 'Plantel'));
    var caixaDvb = cartao(); caixaDvb.appendChild(dvb);
    var alertas = $('tratadores-alertas');
    var antigos = el('div'); antigos.hidden = true; antigos.appendChild(pend);
    telas(tab, velho, [
      { id: 'turno', nome: 'Meu turno', nos: [turno, mais] },
      { id: 'oc', nome: 'Ocorrências', nos: [oc, ocs] },
      { id: 'plantel', nome: 'Plantel', nos: [plantel] },
      { id: 'dvb', nome: 'Quarentena e bem-estar', nos: [caixaDvb] }
    ], [alertas]);
    velho.appendChild(antigos);
    var carregar = window.carregarTratadores;
    window.carregarTratadores = function () {
      return Promise.resolve(carregar.apply(this, arguments)).then(function (r) { carregarTurno(); return r; });
    };
    feitas.tratadores = true;
  }

  /* ---------- DNA + Biotério ---------- */
  function imprimirCozinha() {
    var data = $('dna-data').value || hoje(), turno = $('dna-turno').value;
    var janela = window.open('', '_blank');
    if (!janela) { aviso('O navegador bloqueou a janela de impressão.', 'erro'); return; }
    api('/dna/producao?data=' + data + (turno ? '&turno=' + turno : '')).then(function (j) {
      var d = janela.document;
      d.title = 'Ficha da cozinha ' + br(data);
      var estilo = d.createElement('style');
      estilo.textContent = 'body{font:13px system-ui,sans-serif;margin:24px}h1{font-size:18px}h2{font-size:14px;margin:18px 0 4px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:5px 8px;text-align:left}td.q{width:110px}td.ok{width:70px}';
      d.head.appendChild(estilo);
      var add = function (pai, tag, texto) { var n = d.createElement(tag); if (texto != null) n.textContent = texto; pai.appendChild(n); return n; };
      add(d.body, 'h1', 'Ficha da cozinha, ' + br(data));
      if (!j.ok || !j.ordens.length) { add(d.body, 'p', j.msg || 'Nenhuma produção gerada para este dia.'); return; }
      j.ordens.filter(function (o) { return o.status !== 'cancelada'; }).forEach(function (o) {
        add(d.body, 'h2', [o.turno_nome, o.recinto_nome || o.animal_nome || o.grupo, o.dieta_titulo].filter(Boolean).join(' · '));
        (o.alertas_alimentacao || []).forEach(function (a) { add(d.body, 'p', 'ATENÇÃO ' + String(a.tipo).toUpperCase() + ': ' + (a.orientacao || '')); });
        var t = add(d.body, 'table');
        o.itens.forEach(function (i) {
          var tr = add(t, 'tr');
          add(tr, 'td', i.item);
          add(tr, 'td', num(i.quantidade) + ' ' + i.unidade).className = 'q';
          add(tr, 'td', '').className = 'ok';
        });
      });
      if (j.itens_somados.length) {
        add(d.body, 'h2', 'Total para separar');
        var t = add(d.body, 'table');
        j.itens_somados.forEach(function (i) {
          var tr = add(t, 'tr'); add(tr, 'td', i.item); add(tr, 'td', num(i.quantidade) + ' ' + i.unidade).className = 'q';
        });
      }
      janela.print();
    });
  }
  function carregarListasDna() {
    animaisERecintos().then(function (o) {
      ['dna-dieta-animal', 'dna-sobra-animal'].forEach(function (id) { if ($(id)) preencher($(id), 'Animal (opcional)', o.animais); });
      if ($('dna-alerta-animal')) preencher($('dna-alerta-animal'), 'Animal', o.animais);
      ['dna-dieta-recinto', 'dna-sobra-recinto'].forEach(function (id) { if ($(id)) preencher($(id), 'Recinto (opcional)', o.recintos); });
    });
    api('/dna/camaras').then(function (j) {
      if (!j.ok) return;
      preencher($('dna-temp-camara'), 'Câmara', j.camaras.map(function (c) { return [c.id, c.nome + ' (' + num(c.temp_min) + ' a ' + num(c.temp_max) + ' °C)']; }));
      $('pd-dna-adm').hidden = !j.pode_editar;
    });
  }
  var ROTULO_MOV = { nascimento: 'Nascimento', entrada: 'Entrada', fornecimento: 'Fornecimento', obito: 'Óbito', descarte: 'Descarte', contagem: 'Contagem' };
  var bioAba = 'colonias';
  var bioParenteId = null;
  // Envia com chave de repetição e redesenha o biotério.
  function gravarBio(rota, corpo) {
    var escopo = 'dna:bioterio:' + rota;
    var c = Object.assign({}, corpo);
    c.chave_idempotencia = window.chaveTentativaIdempotente(escopo, corpo);
    return enviar('/dna/bioterio/' + rota, c).then(function (r) {
      if (r.ok) { window.concluirTentativaIdempotente(escopo); carregarBioterio(); }
      return r;
    });
  }
  function acaoBio(rotulo, rota, corpo, pergunta) {
    return botao(rotulo, 'pd-btn', function (b) {
      if (pergunta && !window.confirm(pergunta)) return;
      b.disabled = true;
      gravarBio(rota, corpo).then(function (r) { if (!r.ok) { b.disabled = false; aviso(r.msg, 'erro'); } });
    });
  }
  function desenharMatrizes(caixa, j) {
    var nomeUniao = {};
    j.cruzamentos.forEach(function (x) { nomeUniao[x.id] = x.macho_codigo + ' × ' + x.femea_codigo; });
    var novo = formulario('Nova matriz', [
      ['colonia_id', 'Colônia', 'lista', j.colonias.map(function (c) { return [c.id, c.nome]; })],
      ['codigo', 'Identificação (brinco, marca ou caixa)'],
      ['sexo', 'Sexo', 'lista', [['femea', 'Fêmea'], ['macho', 'Macho']]],
      ['nascimento', 'Nascimento (se souber)', 'date'],
      ['origem_cruzamento_id', 'Nasceu do cruzamento (se souber)', 'lista', j.cruzamentos.map(function (x) { return [x.id, x.colonia_nome + ': ' + nomeUniao[x.id]]; })],
      ['gaiola_id', 'Gaiola (se houver)', 'lista', (j.gaiolas || []).map(function (g) { return [g.id, g.codigo + ' (' + g.colonia_nome + ')']; })],
      ['observacao', 'Observação']
    ], 'Cadastrar matriz', function (v) { return gravarBio('matrizes', v); });
    novo.open = !j.matrizes.length;
    var filhotes = {};
    j.ninhadas.filter(function (n) { return !n.anulada; }).forEach(function (n) {
      var x = j.cruzamentos.filter(function (c) { return c.id === n.cruzamento_id; })[0];
      if (!x) return;
      [x.macho_id, x.femea_id].forEach(function (id) {
        var t = filhotes[id] = filhotes[id] || { ninhadas: 0, vivos: 0 };
        t.ninhadas += 1; t.vivos += n.vivos;
      });
    });
    var lista = cartao('Matrizes');
    lista.appendChild(tabela(['Colônia', 'Identificação', 'Sexo', 'Gaiola', 'Nascimento', 'Ninhadas', 'Média de vivos', 'Situação', ''],
      j.matrizes.map(function (m) {
        var t = filhotes[m.id], acoes = el('div', 'pd-acoes');
        var rota = 'matrizes/' + m.id + '/status';
        if (m.status === 'ativa') acoes.appendChild(acaoBio('Aposentar', rota, { status: 'aposentada' }, 'Aposentar ' + m.codigo + '? A união dela é encerrada.'));
        if (m.status !== 'morta') acoes.appendChild(acaoBio('Morreu', rota, { status: 'morta' }, 'Registrar a morte de ' + m.codigo + '? A colônia perde 1 animal.'));
        var gaiola = (j.gaiolas || []).filter(function (g) { return g.id === m.gaiola_id; })[0];
        return [m.colonia_nome, m.codigo, m.sexo === 'femea' ? 'Fêmea' : 'Macho', gaiola ? gaiola.codigo : '', br(m.nascimento),
          t ? t.ninhadas : 0, t ? num(Math.round(t.vivos / t.ninhadas * 10) / 10) : '', m.status, acoes];
      }), 'Nenhuma matriz cadastrada.'));
    caixa.append(novo, lista);
  }
  function desenharCruzamentos(caixa, j) {
    var ativas = function (sexo) {
      return j.matrizes.filter(function (m) { return m.sexo === sexo && m.status === 'ativa'; })
        .map(function (m) { return [m.id, m.codigo + ' (' + m.colonia_nome + ')']; });
    };
    var novo = formulario('Novo cruzamento', [
      ['macho_id', 'Macho', 'lista', ativas('macho')], ['femea_id', 'Fêmea', 'lista', ativas('femea')],
      ['inicio', 'Data da união', 'date'], ['observacao', 'Observação']
    ], 'Registrar união', function (v) {
      return gravarBio('cruzamentos', v).then(function (r) {
        if (r.parentesco && window.confirm(r.msg + ' Unir mesmo assim?')) {
          return gravarBio('cruzamentos', Object.assign({ confirmar_parentesco: true }, v));
        }
        return r;
      });
    });
    var unidas = j.cruzamentos.filter(function (x) { return !x.fim; });
    var nome = function (x) { return x.femea_codigo + ' com ' + x.macho_codigo + ' (' + x.colonia_nome + ')'; };
    var ninhada = formulario('Registrar ninhada', [
      ['cruzamento', 'Casal', 'lista', j.cruzamentos.map(function (x) { return [x.id, nome(x) + (x.fim ? ', separados' : '')]; })],
      ['data', 'Data do parto', 'date'], ['vivos', 'Nascidos vivos', 'number'], ['mortos', 'Nascidos mortos', 'number'], ['observacao', 'Observação']
    ], 'Registrar', function (v) {
      var id = v.cruzamento; delete v.cruzamento;
      if (!id) return { ok: false, msg: 'Escolha o casal.' };
      return gravarBio('cruzamentos/' + id + '/ninhadas', v);
    });
    ninhada.open = unidas.length > 0;
    novo.open = !j.cruzamentos.length;
    var lista = cartao('Uniões');
    lista.appendChild(tabela(['Fêmea', 'Macho', 'Colônia', 'Desde', 'Até', ''], j.cruzamentos.map(function (x) {
      return [x.femea_codigo, x.macho_codigo, x.colonia_nome, br(x.inicio), x.fim ? br(x.fim) : 'unidos',
        x.fim ? '' : acaoBio('Separar', 'cruzamentos/' + x.id + '/encerrar', {})];
    }), 'Nenhum cruzamento registrado. Cadastre antes as matrizes.'));
    var partos = cartao('Ninhadas');
    partos.appendChild(tabela(['Parto', 'Casal', 'Vivos', 'Mortos', 'Observação', ''], j.ninhadas.map(function (n) {
      var x = j.cruzamentos.filter(function (c) { return c.id === n.cruzamento_id; })[0];
      return [br(n.data), x ? nome(x) : '', n.vivos, n.mortos, n.observacao,
        n.anulada ? 'Anulada' : acaoBio('Anular', 'ninhadas/' + n.id + '/anular', {}, 'Anular esta ninhada? Os vivos saem do saldo.')];
    }), 'Nenhuma ninhada registrada.'));
    caixa.append(ninhada, novo, lista, partos);
  }
  // Parto e desmame previstos pelos prazos que a equipe informa por colônia.
  function previsoesBio(j) {
    var c = cartao('Parto e desmame previstos');
    var data = function (d) { return d.split('-').reverse().join('/'); };
    var quando = function (n) { return window.ArtemisRegistros ? window.ArtemisRegistros.quando(n) : n + ' dias'; };
    if (!(j.previsoes || []).length) c.appendChild(el('p', 'pd-vazio-tela', 'Nenhuma previsão. Informe os dias de gestação e de desmame da colônia e registre os cruzamentos.'));
    (j.previsoes || []).forEach(function (p) {
      var l = el('div', 'reg-prazo' + (p.dias < 0 ? ' vencido' : ''));
      var t = el('span');
      t.append(el('b', null, (p.tipo === 'parto' ? 'Parto' : 'Desmame de ' + p.vivos) + ' · fêmea ' + p.femea_codigo), el('small', null, p.colonia_nome));
      l.append(t, el('strong', null, data(p.data) + ' · ' + quando(p.dias)));
      if (p.tipo === 'desmame') l.appendChild(acaoBio('Desmamada', 'ninhadas/' + p.ninhada_id + '/desmamar', {}, 'Marcar esta ninhada como desmamada hoje?'));
      c.appendChild(l);
    });
    if (j.colonias.length) {
      c.appendChild(formulario('Prazos da colônia', [
        ['colonia_id', 'Colônia', 'lista', j.colonias.map(function (x) {
          return [x.id, x.nome + ' (gestação ' + (x.dias_gestacao || '—') + ', desmame ' + (x.dias_desmame || '—') + ')'];
        })],
        ['dias_gestacao', 'Dias de gestação', 'number'], ['dias_desmame', 'Dias até o desmame', 'number']
      ], 'Salvar prazos', function (v) { return gravarBio('colonias/' + v.colonia_id + '/prazos', v); }));
    }
    return c;
  }

  var DESTINO_ROTULO = { ficar_colonia: 'Ficaram na colônia', outra_gaiola: 'Outra gaiola',
    outra_colonia: 'Outra colônia', plantel: 'Plantel', obito: 'Óbito', outro: 'Outro destino' };
  function desenharGaiolas(caixa, j) {
    var novo = formulario('Nova gaiola', [
      ['colonia_id', 'Colônia', 'lista', j.colonias.map(function (c) { return [c.id, c.nome]; })],
      ['codigo', 'Código da gaiola'], ['capacidade', 'Capacidade (se houver limite)', 'number'],
      ['local', 'Local'], ['observacao', 'Observação']
    ], 'Cadastrar gaiola', function (v) { return gravarBio('gaiolas', v); });
    novo.open = !(j.gaiolas || []).length;
    var lista = cartao('Gaiolas');
    lista.appendChild(tabela(['Código', 'Colônia', 'Local', 'Ocupação', 'Matrizes', 'Filhotes', ''],
      (j.gaiolas || []).map(function (g) {
        var acoes = el('div', 'pd-acoes');
        var qr = el('button', 'reg-botao', 'QR');
        qr.type = 'button';
        qr.dataset.reg = 'qr'; qr.dataset.codigo = 'gaiola-' + g.id;
        qr.dataset.titulo = 'Gaiola ' + g.codigo; qr.dataset.sub = g.colonia_nome;
        acoes.appendChild(qr);
        acoes.appendChild(acaoBio('Inativar', 'gaiolas/' + g.id + '/inativar', {}, 'Inativar a gaiola ' + g.codigo + '? As matrizes dela ficam sem gaiola.'));
        return [g.codigo, g.colonia_nome, g.local || '',
          g.ocupacao + (g.capacidade ? ' de ' + g.capacidade : '') + (g.acima_capacidade ? ' — acima da capacidade' : ''),
          g.matrizes, g.filhotes, acoes];
      }), 'Nenhuma gaiola cadastrada.'));
    caixa.append(novo, lista);
  }
  function desenharNinhadas(caixa, j) {
    caixa.appendChild(previsoesBio(j));
    var nome = function (x) { return x.femea_codigo + ' com ' + x.macho_codigo + ' (' + x.colonia_nome + ')'; };
    var lista = cartao('Ninhadas e desmame');
    lista.appendChild(tabela(['Parto', 'Casal', 'Vivos', 'Mortos', 'Desmame', 'Destino dos filhotes', ''],
      j.ninhadas.map(function (n) {
        var x = j.cruzamentos.filter(function (c) { return c.id === n.cruzamento_id; })[0];
        var destino = '';
        if (n.desmamada_em) {
          destino = DESTINO_ROTULO[n.destino_desmame] || n.destino_desmame || '';
          if (n.destino_colonia_nome) destino += ' ' + n.destino_colonia_nome;
          var g = (j.gaiolas || []).filter(function (y) { return y.id === n.destino_gaiola_id; })[0];
          if (g) destino += ' · gaiola ' + g.codigo;
          if (n.destino_observacao) destino += ' · ' + n.destino_observacao;
        }
        var acoes = el('div', 'pd-acoes');
        if (!n.anulada && !n.desmamada_em) {
          var erroDesmame = el('p', 'pd-erro-campo');
          erroDesmame.setAttribute('role', 'alert');
          erroDesmame.hidden = true;
          var formDesmame = formulario('Desmamar', [
            ['destino_desmame', 'Destino dos filhotes', 'lista', Object.keys(DESTINO_ROTULO).map(function (k) { return [k, DESTINO_ROTULO[k]]; })],
            ['destino_colonia_id', 'Colônia de destino (se outra colônia)', 'lista', j.colonias.map(function (c) { return [c.id, c.nome]; })],
            ['destino_gaiola_id', 'Gaiola de destino (se outra gaiola ou outra colônia)', 'lista', (j.gaiolas || []).map(function (g) { return [g.id, g.codigo + ' (' + g.colonia_nome + ')']; })],
            ['destino_observacao', 'Observação do destino']
          ], 'Registrar desmame', function (v) {
            var problema = '';
            var gaiola = (j.gaiolas || []).filter(function (g) { return String(g.id) === v.destino_gaiola_id; })[0];
            if (v.destino_desmame === 'outra_colonia' && !v.destino_colonia_id) problema = 'Colônia de destino: escolha a colônia que receberá os filhotes.';
            else if (v.destino_desmame === 'outra_colonia' && x && String(x.colonia_id) === v.destino_colonia_id) problema = 'Colônia de destino: escolha uma colônia diferente da origem.';
            else if (v.destino_desmame === 'outra_gaiola' && !v.destino_gaiola_id) problema = 'Gaiola de destino: escolha a gaiola.';
            else if (v.destino_desmame === 'outra_gaiola' && gaiola && x && gaiola.colonia_id !== x.colonia_id) problema = 'Gaiola de destino: para gaiola de outra colônia, escolha o destino Outra colônia.';
            else if (v.destino_desmame === 'outra_colonia' && gaiola && String(gaiola.colonia_id) !== v.destino_colonia_id) problema = 'Gaiola de destino: a gaiola escolhida não é da colônia de destino.';
            erroDesmame.textContent = problema;
            erroDesmame.hidden = !problema;
            if (problema) return { ok: false, msg: problema };
            if (v.destino_desmame !== 'outra_colonia') v.destino_colonia_id = '';
            if (['outra_gaiola', 'outra_colonia'].indexOf(v.destino_desmame) < 0) v.destino_gaiola_id = '';
            return gravarBio('ninhadas/' + n.id + '/desmamar', v);
          });
          formDesmame.querySelector('form').appendChild(erroDesmame);
          acoes.appendChild(formDesmame);
        }
        if (!n.anulada) acoes.appendChild(acaoBio('Anular', 'ninhadas/' + n.id + '/anular', {}, 'Anular esta ninhada? Os vivos saem do saldo.'));
        return [br(n.data), x ? nome(x) : '', n.vivos, n.mortos,
          n.anulada ? 'Anulada' : (n.desmamada_em ? br(n.desmamada_em) : 'aguardando'), destino, acoes];
      }), 'Nenhuma ninhada registrada.'));
    caixa.appendChild(lista);
  }
  function desenharParentesco(caixa, j) {
    var matriz = function (id) { return j.matrizes.filter(function (m) { return m.id === id; })[0]; };
    var cruz = function (id) { return j.cruzamentos.filter(function (x) { return x.id === id; })[0]; };
    var parentesDe = function (m) {
      var origem = cruz(m.origem_cruzamento_id);
      var filhos = j.matrizes.filter(function (f) {
        var o = cruz(f.origem_cruzamento_id);
        return o && (o.macho_id === m.id || o.femea_id === m.id);
      });
      return { origem: origem, pai: origem && matriz(origem.macho_id),
        mae: origem && matriz(origem.femea_id), filhos: filhos };
    };
    if (!matriz(bioParenteId)) {
      var comParentes = j.matrizes.filter(function (m) {
        var p = parentesDe(m); return p.pai || p.mae || p.filhos.length;
      })[0];
      bioParenteId = comParentes ? comParentes.id : (j.matrizes[0] && j.matrizes[0].id);
    }
    var lista = cartao('Parentesco');
    var corpo = el('div', 'pd-parentesco');
    lista.appendChild(corpo);
    caixa.appendChild(lista);
    function botaoParente(parente, relacao) {
      var b = botao(relacao + ': ' + parente.codigo, 'pd-btn', function () {
        bioParenteId = parente.id;
        desenhar(true);
      });
      b.setAttribute('aria-pressed', String(bioParenteId === parente.id));
      b.setAttribute('aria-label', 'Ver parentesco de ' + parente.codigo + ' (' + relacao.toLowerCase() + ')');
      return b;
    }
    function desenhar(moverFoco) {
      corpo.textContent = '';
      var atual = matriz(bioParenteId);
      if (!atual) {
        corpo.appendChild(el('p', 'pd-vazio-tela', 'Nenhuma matriz cadastrada. O parentesco aparece quando a origem é informada no cadastro.'));
        return;
      }
      var p = parentesDe(atual);
      var detalhe = el('section', 'pd-parentesco-detalhe');
      detalhe.setAttribute('aria-live', 'polite');
      var tituloDetalhe = el('h5', null, 'Parentesco de ' + atual.codigo);
      tituloDetalhe.tabIndex = -1;
      detalhe.append(tituloDetalhe,
        el('p', null, atual.colonia_nome + ' · ' + (atual.sexo === 'femea' ? 'fêmea' : 'macho') + ' · '
          + (atual.status === 'ativa' && atual.sexo === 'macho' ? 'ativo' : atual.status)));
      var relacoes = el('div', 'pd-parentesco-relacoes');
      if (p.pai) relacoes.appendChild(botaoParente(p.pai, 'Pai'));
      if (p.mae) relacoes.appendChild(botaoParente(p.mae, 'Mãe'));
      p.filhos.forEach(function (filho) { relacoes.appendChild(botaoParente(filho, 'Filho(a)')); });
      if (!relacoes.children.length) relacoes.appendChild(el('span', null, 'Sem pai, mãe ou filhos registrados.'));
      detalhe.appendChild(relacoes);
      corpo.appendChild(detalhe);
      corpo.appendChild(tabela(['Matriz', 'Colônia', 'Pai', 'Mãe', 'Filhos registrados', 'Navegar'],
        j.matrizes.map(function (m) {
          var pp = parentesDe(m), botoes = el('div', 'pd-acoes');
          if (pp.pai) botoes.appendChild(botaoParente(pp.pai, 'Pai'));
          if (pp.mae) botoes.appendChild(botaoParente(pp.mae, 'Mãe'));
          pp.filhos.forEach(function (filho) { botoes.appendChild(botaoParente(filho, 'Filho(a)')); });
          var nome = el('span');
          nome.append(el('strong', null, m.codigo + ' (' + (m.sexo === 'femea' ? 'fêmea' : 'macho') + ')'));
          if (m.id === bioParenteId) nome.append(' ', el('span', 'pd-selo pd-selo-selecionado', 'Selecionada'));
          return [nome, m.colonia_nome, pp.origem ? pp.origem.macho_codigo : '',
            pp.origem ? pp.origem.femea_codigo : '',
            pp.filhos.map(function (f) { return f.codigo; }).join(', '), botoes];
        }), 'Nenhuma matriz cadastrada. O parentesco aparece quando a origem é informada no cadastro.'));
      if (moverFoco) tituloDetalhe.focus();
    }
    desenhar(false);
  }
  function desenharAlertasBio(caixa, j) {
    var lista = cartao('Alertas do biotério');
    if (!(j.alertas || []).length) lista.appendChild(el('p', 'pd-vazio-tela', 'Tudo em ordem no biotério.'));
    (j.alertas || []).forEach(function (a) {
      var l = el('div', 'reg-prazo' + (a.urgencia === 1 ? ' vencido' : ''));
      l.append(el('span', 'pd-selo pd-selo-alerta', 'DNA'), el('span', null, a.texto));
      lista.appendChild(l);
    });
    caixa.appendChild(lista);
  }
  function carregarBioterio() {
    var caixa = $('pd-bio');
    if (!caixa) return;
    api('/dna/bioterio').then(function (j) {
      caixa.textContent = '';
      if (!j.ok) { caixa.appendChild(el('p', 'pd-vazio-tela', j.msg || 'Não foi possível carregar o biotério.')); return; }
      var sub = el('div', 'pd-escolha pd-sub');
      sub.setAttribute('role', 'tablist');
      [['colonias', 'Colônias'], ['gaiolas', 'Gaiolas'], ['cruz', 'Cruzamentos'],
       ['ninhadas', 'Ninhadas e desmame'], ['parentesco', 'Parentesco'], ['alertas', 'Alertas']]
        .forEach(function (o) {
          var b = botao(o[1], 'pd-btn', function () { bioAba = o[0]; carregarBioterio(); });
          b.setAttribute('role', 'tab');
          b.setAttribute('aria-pressed', String(bioAba === o[0]));
          b.setAttribute('aria-selected', String(bioAba === o[0]));
          sub.appendChild(b);
        });
      caixa.appendChild(sub);
      if (!j.pode_editar && bioAba !== 'colonias' && bioAba !== 'gaiolas') bioAba = 'colonias';
      if (bioAba === 'gaiolas') { if (j.pode_editar) desenharGaiolas(caixa, j); else desenharGaiolasLeitura(caixa, j); return; }
      if (bioAba === 'cruz') { desenharCruzamentos(caixa, j); desenharMatrizes(caixa, j); return; }
      if (bioAba === 'ninhadas') { desenharNinhadas(caixa, j); return; }
      if (bioAba === 'parentesco') { desenharParentesco(caixa, j); return; }
      if (bioAba === 'alertas') { desenharAlertasBio(caixa, j); return; }
      var grade = el('div', 'pd-grade');
      j.colonias.forEach(function (c) {
        var f = el('article', 'pd-ficha' + (c.abaixo_minimo ? ' baixo' : ''));
        f.append(el('strong', null, c.nome), el('b', 'pd-saldo', num(c.saldo)),
          el('p', null, (c.especie ? c.especie + ' · ' : '') + 'mínimo ' + num(c.minimo)));
        if (c.abaixo_minimo) f.appendChild(el('span', 'pd-selo pd-selo-alerta', 'Abaixo do mínimo'));
        grade.appendChild(f);
      });
      var topo = cartao('Colônias');
      if (j.colonias.length) topo.appendChild(grade);
      else topo.appendChild(el('p', 'pd-vazio-tela', 'Nenhuma colônia cadastrada. Comece por “Nova colônia”.'));
      caixa.appendChild(topo);
      if (!j.pode_editar) return;
      var mov = formulario('Registrar movimento', [
        ['colonia_id', 'Colônia', 'lista', j.colonias.map(function (c) { return [c.id, c.nome]; })],
        ['tipo', 'O que aconteceu', 'lista', Object.keys(ROTULO_MOV).map(function (k) { return [k, k === 'contagem' ? 'Contagem (total encontrado)' : ROTULO_MOV[k]]; })],
        ['quantidade', 'Quantidade', 'number'], ['data', 'Data', 'date'],
        ['destino', 'Destino (no fornecimento)'], ['observacao', 'Observação']
      ], 'Registrar', function (v) {
        var corpo = Object.assign({}, v);
        corpo.chave_idempotencia = window.chaveTentativaIdempotente('dna:bioterio', v);
        return enviar('/dna/bioterio/movimentos', corpo).then(function (r) {
          if (r.ok) { window.concluirTentativaIdempotente('dna:bioterio'); carregarBioterio(); }
          return r;
        });
      });
      mov.open = j.colonias.length > 0;
      var nova = formulario('Nova colônia', [['nome', 'Nome'], ['especie', 'Espécie'], ['minimo', 'Mínimo para avisar', 'number']],
        'Cadastrar colônia', function (v) {
          return enviar('/dna/bioterio/colonias', v).then(function (r) { if (r.ok) carregarBioterio(); return r; });
        });
      nova.open = !j.colonias.length;
      var hist = cartao('Histórico');
      hist.appendChild(tabela(['Data', 'Colônia', 'Movimento', 'Quantidade', 'Destino ou observação', 'Quem'],
        j.movimentos.map(function (m) {
          return [br(m.data), m.colonia_nome, ROTULO_MOV[m.tipo], (m.delta > 0 ? '+' : '') + num(m.delta),
            [m.destino, m.observacao].filter(Boolean).join(' · '), m.registrado_por_nome];
        }), 'Nenhum movimento ainda.'));
      caixa.append(mov, nova, hist);
    });
  }
  function desenharGaiolasLeitura(caixa, j) {
    var lista = cartao('Gaiolas');
    lista.appendChild(tabela(['Código', 'Colônia', 'Local', 'Ocupação'],
      (j.gaiolas || []).map(function (g) {
        return [g.codigo, g.colonia_nome, g.local || '', g.ocupacao + (g.capacidade ? ' de ' + g.capacidade : '')];
      }), 'Nenhuma gaiola cadastrada.'));
    caixa.appendChild(lista);
  }
  function organizarDna() {
    var tab = $('tab-dna'), prod = $('lista-producao-dna'), sobras = $('lista-sobras-dna');
    if (!tab || !prod || !sobras) return;
    var velho = $('dna-alertas').parentElement;
    virarLista('dna-dieta-animal', 'Animal (opcional)'); virarLista('dna-dieta-recinto', 'Recinto (opcional)');
    virarLista('dna-alerta-animal', 'Animal');
    virarLista('dna-sobra-animal', 'Animal (opcional)'); virarLista('dna-sobra-recinto', 'Recinto (opcional)');
    virarLista('dna-temp-camara', 'Câmara');
    var h = function (t) { return titulo(velho, t); };
    var alertas = $('dna-alertas');
    var cozinha = secao(h('Produção'));
    cozinha.querySelector('#dna-data').parentElement.appendChild(botao('Imprimir ficha', 'pd-btn', imprimirCozinha));
    var sobra = cartao(); sobra.appendChild(sobras.parentElement);
    var temp = cartao(); temp.appendChild($('lista-camaras-dna').parentElement);
    var dietas = secao(h('Dietas'));
    var adm = el('div'); adm.id = 'pd-dna-adm'; adm.hidden = true;
    adm.append(formulario('Nova câmara fria', [['nome', 'Nome'], ['temp_min', 'Mínima (°C)', 'text'], ['temp_max', 'Máxima (°C)', 'text']],
      'Cadastrar câmara', function (v) {
        return enviar('/dna/camaras', v).then(function (r) { if (r.ok) { carregarListasDna(); window.carregarDna(); } return r; });
      }),
    formulario('Novo item de boas práticas', [['nome', 'Nome']], 'Cadastrar item', function (v) {
      return enviar('/dna/bpf/itens', v).then(function (r) { if (r.ok) window.carregarDna(); return r; });
    }));
    var bio = el('div'); bio.id = 'pd-bio';
    var nutricao = el('div');
    U.criarAbas(nutricao, [
      { id: 'cozinha', nome: 'Cozinha do dia', nos: [cozinha] },
      { id: 'dietas', nome: 'Dietas', nos: [dietas] },
      { id: 'sobras', nome: 'Sobras', nos: [sobra] },
      { id: 'temp', nome: 'Câmaras e higiene', nos: [temp, adm] }
    ]);
    var abasDna = telas(tab, velho, [
      { id: 'nutricao', nome: 'Nutrição', nos: [nutricao] },
      { id: 'bio', nome: 'Biotério', nos: [bio], aoAbrir: carregarBioterio }
    ], [alertas, $('dna-alerta-form')]);
    /* Entradas separadas na barra abrem direto na sua aba. */
    window.abrirDnaAba = function (id) { abasDna.ir(id); };
    window.dnaAbaAtual = function () { return abasDna.atual(); };
    var carregar = window.carregarDna;
    window.carregarDna = function () {
      return Promise.resolve(carregar.apply(this, arguments)).then(function (r) { carregarListasDna(); return r; });
    };
    feitas.dna = true;
  }

  /* ---------- Almoxarifado ---------- */
  var alm = { opera: false, dados: {}, editando: {}, historicoReq: {},
    historicoBem: {}, filtros: { itemQ: '', itemCategoria: '', itemSituacao: '',
      itemInativos: false, loteQ: '', loteValidade: '', loteSaldo: false,
      loteInativos: false, reqQ: '', reqStatus: '', reqDestino: '', reqMinhas: false,
      compraQ: '', compraStatus: '', bemQ: '', bemStatus: '', bemVencidas: false,
      bemInativos: false, movQ: '', movTipo: '', movDe: '', movAte: '' } };
  var CAT = [['alimento', 'Alimento'], ['medicamento', 'Medicamento'], ['limpeza', 'Limpeza'], ['ferramenta', 'Ferramenta'], ['epi', 'EPI'], ['geral', 'Geral']];
  var REQ_STATUS = [['pendente', 'Pendente'], ['aprovada', 'Aprovada'], ['recusada', 'Recusada'],
    ['atendida', 'Atendida'], ['devolvida', 'Devolvida'], ['cancelada', 'Cancelada']];
  var COMPRA_STATUS = [['pendente', 'Pendente'], ['recebida', 'Recebida'], ['cancelada', 'Cancelada']];
  var BEM_STATUS = [['disponivel', 'Disponível'], ['emprestado', 'Emprestado'],
    ['manutencao', 'Em manutenção'], ['baixado', 'Baixado']];
  var MOV_TIPO = [['entrada', 'Entrada'], ['saida_requisicao', 'Saída por requisição'],
    ['devolucao', 'Devolução'], ['baixa_dna', 'Baixa DNA'], ['ajuste', 'Ajuste']];
  var DESTINOS = [['CEA', 'CEA'], ['DVB', 'DVB'], ['DNA', 'DNA'], ['DUC', 'DUC'], ['ADM', 'ADM']];
  var ATIVO_ALM = [['true', 'Ativo'], ['false', 'Inativo']];
  function recarregarAlmox() { window.carregarAlmoxarifado(); }
  function depois(r) { if (r.ok) recarregarAlmox(); return r; }
  function rotuloAlm(lista, valor) {
    var par = lista.filter(function (x) { return x[0] === valor; })[0];
    return par ? par[1] : String(valor || '');
  }
  function dataAlm(v) { return v ? br(v) : ''; }
  function quandoAlm(v) {
    return v ? new Date(v).toLocaleString('pt-BR', { timeZone: 'America/Recife',
      dateStyle: 'short', timeStyle: 'short' }) : '';
  }
  function dinheiroAlm(centavos) {
    return centavos == null ? '' : (Number(centavos) / 100)
      .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
  function enviarIdemAlm(caminho, corpo, escopo) {
    var dados = Object.assign({}, corpo || {});
    dados.chave_idempotencia = window.chaveTentativaIdempotente(escopo, dados);
    return enviar(caminho, dados).then(function (r) {
      if (r.ok) window.concluirTentativaIdempotente(escopo);
      return depois(r);
    });
  }
  function alterarAlm(caminho, corpo) {
    return api(caminho, { method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo || {}) }).then(depois);
  }
  function responderAlm(r) {
    if (!r.ok) aviso(r.msg || 'Não foi possível salvar.', 'erro');
    return r;
  }
  function detalheAlm(partes) {
    var texto = partes.filter(Boolean).join(' · ');
    return texto ? el('small', 'pd-detalhe-duc', texto) : el('span', null, '');
  }
  function seloAlm(texto, alerta) {
    return el('span', 'pd-selo' + (alerta ? ' pd-selo-alerta' : ''), texto);
  }
  function fichaAlm(titulo, meta, detalhes, acoes, extra) {
    var f = el('article', 'pd-ficha');
    f.append(el('strong', null, titulo));
    if (meta) f.appendChild(el('p', null, meta));
    if (detalhes) f.appendChild(detalheAlm(detalhes));
    if (acoes && acoes.childNodes.length) f.appendChild(acoes);
    if (extra) f.appendChild(extra);
    return f;
  }
  function acoesAlm() { return el('div', 'pd-acoes'); }
  function botaoAlm(texto, acao, principal) {
    return botao(texto, 'pd-btn' + (principal ? ' pd-btn-principal' : ''), function (b) {
      b.disabled = true;
      Promise.resolve(acao(b)).then(function (r) {
        if (r && !r.ok) { b.disabled = false; responderAlm(r); }
      }).catch(function () { b.disabled = false; aviso('Não foi possível salvar.', 'erro'); });
    });
  }
  function campoFiltroAlm(rotulo, controle) {
    var l = el('label', 'pd-filtro-duc', rotulo);
    l.appendChild(controle);
    return l;
  }
  function filtroTextoAlm(chave, rotulo, redesenhar) {
    var i = el('input', 'input-modern pd-busca');
    i.type = 'search'; i.placeholder = rotulo; i.setAttribute('aria-label', rotulo);
    i.addEventListener('input', function () { alm.filtros[chave] = i.value; redesenhar(); });
    alm['filtro_' + chave] = i;
    return campoFiltroAlm(rotulo, i);
  }
  function filtroListaAlm(chave, rotulo, opcoes, redesenhar) {
    var s = el('select', 'input-modern');
    s.setAttribute('aria-label', rotulo);
    s.appendChild(new Option('Todos', ''));
    opcoes.forEach(function (o) { s.appendChild(new Option(o[1], o[0])); });
    s.addEventListener('change', function () { alm.filtros[chave] = s.value; redesenhar(); });
    alm['filtro_' + chave] = s;
    return campoFiltroAlm(rotulo, s);
  }
  function filtroCheckAlm(chave, rotulo, redesenhar, soOperador) {
    var l = el('label', 'pd-inativos-duc');
    var i = el('input'); i.type = 'checkbox'; i.setAttribute('aria-label', rotulo);
    i.addEventListener('change', function () { alm.filtros[chave] = i.checked; redesenhar(); });
    l.append(i, document.createTextNode(rotulo));
    alm['filtro_' + chave] = i;
    if (soOperador) { l.hidden = true; (alm.soOperador = alm.soOperador || []).push(l); }
    return l;
  }
  function filtroDataAlm(chave, rotulo) {
    var i = el('input', 'input-modern'); i.type = 'date';
    i.setAttribute('aria-label', rotulo);
    i.addEventListener('change', function () {
      alm.filtros[chave] = i.value; carregarMovimentacoesAlm();
    });
    alm['filtro_' + chave] = i;
    return campoFiltroAlm(rotulo, i);
  }
  function abrirEdicaoAlm(form, chave, id, valores, titulo) {
    alm.editando[chave] = id;
    Object.keys(valores).forEach(function (k) {
      if (!form.entradas[k]) return;
      var v = valores[k];
      form.entradas[k].value = v == null ? ''
        : (/^\d{4}-\d{2}-\d{2}/.test(String(v)) ? String(v).slice(0, 10) : String(v));
    });
    var resumo = form.querySelector('summary');
    if (resumo && titulo) resumo.textContent = titulo;
    form.hidden = false; form.open = true;
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    var primeiro = form.querySelector('input, select');
    if (primeiro) primeiro.focus();
  }
  function fecharEdicaoAlm(form, chave) {
    return function (r) {
      if (r.ok) { form.hidden = true; form.open = false; delete alm.editando[chave]; }
      return r;
    };
  }
  function formAcaoAlm(titulo, campos, acaoTexto, aoEnviar) {
    var d = el('details', 'pd-acao-detalhe');
    d.appendChild(el('summary', null, titulo));
    var f = el('form', 'pd-campos'), entradas = {};
    campos.forEach(function (c) {
      var l = el('label', null, c[1]), i;
      if (c[2] === 'lista') { i = el('select', 'input-modern'); preencher(i, 'Escolha', c[3] || []); }
      else {
        i = el('input', 'input-modern'); i.type = c[2] || 'text';
        if (i.type === 'number') { i.step = 'any'; i.min = '0'; }
      }
      if (c[4]) Object.keys(c[4]).forEach(function (k) { i[k] = c[4][k]; });
      i.name = c[0]; entradas[c[0]] = i; l.appendChild(i); f.appendChild(l);
    });
    var erro = el('p', 'reg-erro-campo'); erro.setAttribute('role', 'alert'); erro.hidden = true;
    var ok = el('button', 'pd-btn pd-btn-principal', acaoTexto); ok.type = 'submit';
    f.append(erro, ok);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); ok.disabled = true; erro.hidden = true;
      var v = {};
      Object.keys(entradas).forEach(function (k) { v[k] = entradas[k].value.trim(); });
      Promise.resolve(aoEnviar(v)).then(function (r) {
        ok.disabled = false;
        if (r && !r.ok) { erro.textContent = r.msg || 'Não foi possível salvar.'; erro.hidden = false; }
      }).catch(function () {
        ok.disabled = false; erro.textContent = 'Não foi possível salvar.'; erro.hidden = false;
      });
    });
    d.appendChild(f); d.entradas = entradas;
    return d;
  }
  function contemAlm(texto, q) {
    return !q || String(texto || '').toLowerCase().indexOf(q.trim().toLowerCase()) >= 0;
  }
  function desenharAlertasAlm() {
    var caixa = $('almox-alertas'); if (!caixa) return;
    caixa.textContent = '';
    var a = alm.dados.alertas;
    if (!a || !a.ok) {
      var falha = el('p', 'pd-vazio-tela',
        'Alertas não conferidos: não foi possível consultar estoque mínimo, validade e cautelas vencidas.');
      falha.setAttribute('role', 'alert'); caixa.appendChild(falha); return;
    }
    function cartaoAlerta(rotulo, lista, detalhe, aoClicar) {
      var b = el('button', 'p-4 rounded-2xl pd-alerta-botao');
      b.type = 'button';
      b.setAttribute('aria-label', rotulo + ': ' + lista.length + '. ' + detalhe);
      b.append(el('b', null, String(lista.length)),
        document.createTextNode(' ' + rotulo));
      if (lista.length) b.appendChild(detalheAlm([detalhe]));
      b.addEventListener('click', aoClicar);
      return b;
    }
    caixa.append(
      cartaoAlerta('item(ns) no mínimo', a.estoque_minimo || [],
        (a.estoque_minimo || []).slice(0, 3).map(function (i) { return i.nome; }).join(', '),
        function () {
          alm.filtros.itemSituacao = 'repor';
          if (alm.filtro_itemSituacao) alm.filtro_itemSituacao.value = 'repor';
          if (alm.abas) alm.abas.ir('estoque'); desenharItensAlm();
        }),
      cartaoAlerta('lote(s) vencendo/vencido(s)', a.lotes_validade || [],
        (a.lotes_validade || []).slice(0, 3).map(function (l) {
          return l.item_nome + ' · ' + l.lote + ' · ' + dataAlm(l.validade);
        }).join(', '),
        function () {
          alm.filtros.loteValidade = 'alerta'; alm.filtros.loteSaldo = true;
          if (alm.filtro_loteValidade) alm.filtro_loteValidade.value = 'alerta';
          if (alm.filtro_loteSaldo) alm.filtro_loteSaldo.checked = true;
          if (alm.abas) alm.abas.ir('estoque');
          if (alm.lotesDetalhe) alm.lotesDetalhe.open = true;
          desenharLotesAlm();
        }),
      cartaoAlerta('cautela(s) vencida(s)', a.cautelas_vencidas || [],
        (a.cautelas_vencidas || []).slice(0, 3).map(function (c) {
          return c.codigo + ' · ' + c.patrimonio_nome + ' · ' + dataAlm(c.prazo_devolucao);
        }).join(', '),
        function () {
          alm.filtros.bemVencidas = true;
          if (alm.filtro_bemVencidas) alm.filtro_bemVencidas.checked = true;
          if (alm.abas) alm.abas.ir('bens'); desenharBensAlm();
        }));
  }
  function desenharItensAlm() {
    var alvo = $('pd-almox-saldos'); if (!alvo) return;
    alvo.textContent = '';
    var j = alm.dados.itens;
    if (!j || !j.ok) {
      alvo.appendChild(el('p', 'pd-vazio-tela', 'Saldos não conferidos: não foi possível carregar os itens.'));
      return;
    }
    var f = alm.filtros;
    var itens = (j.itens || []).filter(function (i) {
      if (!alm.opera && !i.ativo) return false;
      if (alm.opera && !f.itemInativos && !i.ativo) return false;
      if (f.itemCategoria && i.categoria !== f.itemCategoria) return false;
      if (f.itemSituacao === 'repor' && !i.alerta_minimo) return false;
      if (f.itemSituacao === 'vencido' && !(i.saldo_vencido > 0)) return false;
      if (f.itemSituacao === 'em_dia' && (i.alerta_minimo || i.saldo_vencido > 0 || !i.ativo)) return false;
      if (f.itemSituacao === 'inativo' && i.ativo) return false;
      return contemAlm([i.nome, i.categoria, i.descricao].join(' '), f.itemQ);
    });
    alvo.appendChild(tabela(['Item', 'Categoria', 'Saldo válido', 'Mínimo', 'Situação', 'Ações'],
      itens.map(function (i) {
        var situacao = !i.ativo ? ['Inativo', 'alerta']
          : i.saldo_vencido > 0 ? ['Tem lote vencido', 'alerta']
            : i.alerta_minimo ? ['Repor', 'alerta'] : ['Em dia', ''];
        var nome = el('span');
        nome.append(el('strong', null, i.nome));
        nome.appendChild(detalheAlm([i.descricao,
          'saldo total ' + num(i.saldo) + ' ' + i.unidade,
          i.saldo_vencido > 0 ? 'vencido ' + num(i.saldo_vencido) + ' ' + i.unidade : '']));
        var acoes = acoesAlm();
        if (alm.opera) {
          acoes.appendChild(botaoAlm('Editar', function () {
            abrirEdicaoAlm(alm.itemEditar, 'item', i.id, {
              nome: i.nome, categoria: i.categoria, unidade: i.unidade,
              estoque_minimo: i.estoque_minimo, descricao: i.descricao,
              ativo: String(Boolean(i.ativo)) }, 'Editar item: ' + i.nome);
            return { ok: true };
          }));
          acoes.appendChild(botaoAlm(i.ativo ? 'Inativar' : 'Reativar', function () {
            if (i.ativo && !window.confirm('Inativar o item ' + i.nome + '? Ele sai das listas comuns, sem apagar histórico.')) return { ok: true };
            return alterarAlm('/almoxarifado/itens/' + i.id, { ativo: !i.ativo });
          }));
        }
        return [nome, rotuloAlm(CAT, i.categoria),
          num(i.saldo_valido) + ' ' + i.unidade, num(i.estoque_minimo),
          seloAlm(situacao[0], situacao[1]), acoes];
      }), 'Nenhum item encontrado com esses filtros.'));
  }
  function desenharLotesAlm() {
    var alvo = $('lista-lotes-almox'); if (!alvo) return;
    alvo.textContent = '';
    var j = alm.dados.lotes;
    if (!j || !j.ok) {
      alvo.appendChild(el('p', 'pd-vazio-tela', 'Lotes não conferidos: não foi possível carregar os lotes.'));
      return;
    }
    var f = alm.filtros;
    var lotes = (j.lotes || []).filter(function (l) {
      if (!alm.opera && !l.ativo) return false;
      if (alm.opera && !f.loteInativos && !l.ativo) return false;
      if (f.loteSaldo && !(Number(l.saldo) > 0)) return false;
      if (f.loteValidade === 'vencido' && !l.vencido) return false;
      if (f.loteValidade === 'vencendo' && !l.vence_em_30_dias) return false;
      if (f.loteValidade === 'alerta' && !(l.vencido || l.vence_em_30_dias)) return false;
      if (f.loteValidade === 'sem_validade' && l.validade) return false;
      return contemAlm([l.item_nome, l.lote, l.fornecedor].join(' '), f.loteQ);
    });
    if (!lotes.length) {
      alvo.appendChild(el('p', 'pd-vazio-tela', 'Nenhum lote encontrado com esses filtros.'));
      return;
    }
    lotes.forEach(function (l) {
      var acoes = acoesAlm();
      if (alm.opera) {
        acoes.appendChild(botaoAlm('Editar lote', function () {
          abrirEdicaoAlm(alm.loteEditar, 'lote', l.id, {
            lote: l.lote, validade: l.validade, fornecedor: l.fornecedor,
            ativo: String(Boolean(l.ativo)) }, 'Editar lote: ' + l.item_nome + ' · ' + l.lote);
          return { ok: true };
        }));
        acoes.appendChild(botaoAlm('Ajustar saldo', function () {
          abrirEdicaoAlm(alm.loteAjuste, 'ajuste', l.id, { delta: '', motivo: '' },
            'Ajustar saldo: ' + l.item_nome + ' · ' + l.lote + ' (atual ' + num(l.saldo) + ' ' + l.unidade + ')');
          return { ok: true };
        }));
        acoes.appendChild(botaoAlm(l.ativo ? 'Inativar' : 'Reativar', function () {
          if (l.ativo && !window.confirm('Inativar o lote ' + l.lote + '? Só é aceito com saldo zero.')) return { ok: true };
          return alterarAlm('/almoxarifado/lotes/' + l.id, { ativo: !l.ativo });
        }));
      }
      alvo.appendChild(fichaAlm(l.item_nome + ' · lote ' + l.lote + (l.ativo ? '' : ' (inativo)'),
        'saldo ' + num(l.saldo) + ' ' + l.unidade
          + ' · validade ' + (dataAlm(l.validade) || 'sem validade')
          + (l.vencido ? ' · vencido, não baixa' : l.vence_em_30_dias ? ' · vence em até 30 dias' : ''),
        alm.opera ? ['inicial ' + num(l.quantidade_inicial) + ' ' + l.unidade,
          l.fornecedor ? 'fornecedor ' + l.fornecedor : '',
          l.origem ? 'origem ' + String(l.origem).replace(/_/g, ' ') : ''] : [],
        acoes));
    });
  }
  function desenharRequisicoesAlm() {
    var alvo = $('lista-requisicoes-almox'); if (!alvo) return;
    alvo.textContent = '';
    var j = alm.dados.requisicoes;
    if (!j || !j.ok) {
      alvo.appendChild(el('p', 'pd-vazio-tela', 'Requisições não conferidas: não foi possível carregar a lista.'));
      return;
    }
    var f = alm.filtros; var meuId = null; try { meuId = usuarioLogado ? usuarioLogado.id : null; } catch (e) { meuId = null; }
    var lista = (j.requisicoes || []).filter(function (x) {
      if (f.reqStatus && x.status !== f.reqStatus) return false;
      if (f.reqDestino && x.setor_destino !== f.reqDestino) return false;
      if (f.reqMinhas && x.solicitante_id !== meuId) return false;
      return contemAlm([x.item_nome, x.motivo, x.solicitante_nome, x.setor_nome].join(' '), f.reqQ);
    });
    if (!lista.length) {
      alvo.appendChild(el('p', 'pd-vazio-tela', 'Nenhuma requisição encontrada com esses filtros.'));
      return;
    }
    lista.forEach(function (x) {
      var minha = x.solicitante_id === meuId;
      var podeMexer = alm.opera || minha;
      var acoes = acoesAlm(); var extras = el('div');
      if (podeMexer && x.status === 'pendente') {
        acoes.appendChild(botaoAlm('Editar', function () {
          abrirEdicaoAlm(alm.reqEditar, 'requisicao', x.id, {
            item_id: x.item_id, quantidade: x.quantidade,
            setor_destino: x.setor_destino || '', motivo: x.motivo },
          'Editar requisição #' + x.id + ': ' + x.item_nome);
          return { ok: true };
        }));
      }
      if (podeMexer && ['pendente', 'aprovada'].indexOf(x.status) >= 0) {
        extras.appendChild(formAcaoAlm('Cancelar requisição',
          [['motivo', 'Motivo do cancelamento (opcional)']], 'Cancelar requisição',
          function (v) {
            return enviarIdemAlm('/almoxarifado/requisicoes/' + x.id + '/cancelar', v,
              'almox:requisicao:cancelar:' + x.id);
          }));
      }
      if (alm.opera && x.status === 'pendente') {
        acoes.appendChild(botaoAlm('Aprovar', function () {
          return enviarIdemAlm('/almoxarifado/requisicoes/' + x.id + '/decidir',
            { aprovar: true }, 'almox:requisicao:decidir:' + x.id);
        }, true));
        extras.appendChild(formAcaoAlm('Recusar requisição',
          [['motivo', 'Motivo da recusa (obrigatório)']], 'Recusar',
          function (v) {
            if (!v.motivo) return { ok: false, msg: 'Informe o motivo da recusa.' };
            return enviarIdemAlm('/almoxarifado/requisicoes/' + x.id + '/decidir',
              { aprovar: false, motivo: v.motivo }, 'almox:requisicao:decidir:' + x.id);
          }));
      }
      if (alm.opera && x.status === 'aprovada') {
        acoes.appendChild(botaoAlm('Atender (FEFO)', function () {
          return enviarIdemAlm('/almoxarifado/requisicoes/' + x.id + '/atender', {},
            'almox:requisicao:atender:' + x.id);
        }, true));
      }
      var atendida = Number(x.quantidade_atendida || 0);
      var devolvida = Number(x.quantidade_devolvida || 0);
      var restante = Math.round((atendida - devolvida) * 1000) / 1000;
      if (podeMexer && x.status === 'atendida' && restante > 0) {
        extras.appendChild(formAcaoAlm('Devolver material',
          [['quantidade', 'Quantidade a devolver (restante ' + num(restante) + ' ' + x.unidade + ')', 'number'],
            ['observacao', 'Observação (opcional)']], 'Devolver',
          function (v) {
            var qtd = Number(v.quantidade);
            if (!(qtd > 0) || qtd > restante) {
              return { ok: false, msg: 'Quantidade inválida: informe maior que zero e no máximo ' + num(restante) + '.' };
            }
            return enviarIdemAlm('/almoxarifado/requisicoes/' + x.id + '/devolver',
              { quantidade: qtd, observacao: v.observacao || undefined },
              'almox:requisicao:devolver:' + x.id);
          }));
      }
      if (podeMexer) {
        var historico = el('div', 'pd-historico-oc');
        if (alm.historicoReq[x.id]) historico.appendChild(alm.historicoReq[x.id]);
        acoes.appendChild(botaoAlm('Histórico', function () {
          return api('/almoxarifado/requisicoes/' + x.id + '/historico').then(function (r) {
            if (!r.ok) return r;
            var caixa = el('div');
            caixa.appendChild(el('h5', null, 'Histórico da requisição #' + x.id));
            var rq = r.requisicao || {};
            caixa.appendChild(detalheAlm([
              rq.solicitante_nome ? 'solicitante ' + rq.solicitante_nome : '',
              rq.decidido_por_nome ? 'decisão por ' + rq.decidido_por_nome + ' em ' + quandoAlm(rq.decidido_em) : '',
              rq.decisao_motivo ? 'motivo da decisão: ' + rq.decisao_motivo : '',
              rq.atendido_por_nome ? 'atendida por ' + rq.atendido_por_nome + ' em ' + quandoAlm(rq.atendido_em) : '']));
            caixa.appendChild(tabela(['Quando', 'Tipo', 'Quantidade', 'Lote', 'Detalhe'],
              (r.movimentos || []).map(function (m) {
                return [quandoAlm(m.registrado_em), rotuloAlm(MOV_TIPO, m.tipo),
                  num(m.quantidade) + ' ' + m.unidade, m.lote || '',
                  [m.observacao, m.registrado_por_nome].filter(Boolean).join(' · ')];
              }), 'Nenhuma movimentação registrada ainda.'));
            alm.historicoReq[x.id] = caixa;
            historico.textContent = ''; historico.appendChild(caixa);
            return { ok: true };
          });
        }));
        extras.appendChild(historico);
      }
      alvo.appendChild(fichaAlm('#' + x.id + ' ' + x.item_nome + ' · '
          + num(x.quantidade) + ' ' + x.unidade + ' · ' + rotuloAlm(REQ_STATUS, x.status),
        [x.setor_destino ? 'destino ' + x.setor_destino : '',
          x.criado_em ? 'pedida em ' + quandoAlm(x.criado_em) : ''].filter(Boolean).join(' · '),
        podeMexer ? [x.motivo ? 'motivo: ' + x.motivo : '',
          x.solicitante_nome ? 'solicitante ' + x.solicitante_nome : '',
          x.setor_nome ? 'setor ' + x.setor_nome : '',
          x.decisao_motivo ? 'decisão: ' + x.decisao_motivo : '',
          atendida ? 'atendida ' + num(atendida) + ' · devolvida ' + num(devolvida)
            + ' · restante ' + num(restante) + ' ' + x.unidade : ''] : [],
        acoes, extras.childNodes.length ? extras : null));
    });
  }
  function desenharComprasAlm() {
    var alvo = $('lista-compras-almox'); if (!alvo) return;
    alvo.textContent = '';
    var j = alm.dados.compras;
    if (!j || !j.ok) {
      alvo.appendChild(el('p', 'pd-vazio-tela', 'Compras não conferidas: não foi possível carregar a lista.'));
      return;
    }
    var f = alm.filtros;
    var lista = (j.compras || []).filter(function (c) {
      if (f.compraStatus && c.status !== f.compraStatus) return false;
      return contemAlm([c.item_nome, c.fornecedor, c.observacao].join(' '), f.compraQ);
    });
    if (!lista.length) {
      alvo.appendChild(el('p', 'pd-vazio-tela', 'Nenhuma compra encontrada com esses filtros.'));
      return;
    }
    lista.forEach(function (c) {
      var acoes = acoesAlm(); var extras = el('div');
      if (alm.opera && c.status === 'pendente') {
        acoes.appendChild(botaoAlm('Editar compra', function () {
          abrirEdicaoAlm(alm.compraEditar, 'compra', c.id, {
            item_id: c.item_id, fornecedor: c.fornecedor, quantidade: c.quantidade,
            previsao_chegada: c.previsao_chegada,
            valor: c.valor_centavos == null ? '' : Number(c.valor_centavos) / 100,
            observacao: c.observacao }, 'Editar compra: ' + c.item_nome);
          return { ok: true };
        }));
        extras.appendChild(formAcaoAlm('Receber compra',
          [['lote', 'Lote recebido (obrigatório)'], ['validade', 'Validade (opcional)', 'date']],
          'Receber compra', function (v) {
            if (!v.lote) return { ok: false, msg: 'Informe o lote recebido.' };
            return enviarIdemAlm('/almoxarifado/compras/' + c.id + '/receber',
              { lote: v.lote, validade: v.validade || undefined },
              'almox:compra:receber:' + c.id);
          }));
        extras.appendChild(formAcaoAlm('Cancelar compra',
          [['motivo', 'Motivo do cancelamento (opcional)']], 'Cancelar compra',
          function (v) {
            return enviarIdemAlm('/almoxarifado/compras/' + c.id + '/cancelar', v,
              'almox:compra:cancelar:' + c.id);
          }));
      }
      alvo.appendChild(fichaAlm(c.item_nome + ' · ' + num(c.quantidade) + ' ' + c.unidade
          + ' · ' + rotuloAlm(COMPRA_STATUS, c.status),
        c.previsao_chegada ? 'previsão ' + dataAlm(c.previsao_chegada) : '',
        alm.opera ? [c.fornecedor ? 'fornecedor ' + c.fornecedor : '',
          c.valor_centavos != null ? 'valor ' + dinheiroAlm(c.valor_centavos) : '',
          c.observacao, c.lote_recebido ? 'lote recebido ' + c.lote_recebido : '',
          c.recebido_em ? 'recebida em ' + quandoAlm(c.recebido_em)
            + (c.recebido_por_nome ? ' por ' + c.recebido_por_nome : '') : '',
          c.criado_por_nome ? 'lançada por ' + c.criado_por_nome : ''] : [],
        acoes, extras.childNodes.length ? extras : null));
    });
  }
  function desenharBensAlm() {
    var alvo = $('lista-patrimonio-almox'); if (!alvo) return;
    alvo.textContent = '';
    var j = alm.dados.patrimonio;
    if (!j || !j.ok) {
      alvo.appendChild(el('p', 'pd-vazio-tela', 'Patrimônio não conferido: não foi possível carregar a lista.'));
      return;
    }
    var f = alm.filtros;
    var lista = (j.patrimonio || []).filter(function (p) {
      if (!alm.opera && !p.ativo) return false;
      if (alm.opera && !f.bemInativos && !p.ativo) return false;
      if (f.bemStatus && p.status !== f.bemStatus) return false;
      if (f.bemVencidas && !p.cautela_vencida) return false;
      return contemAlm([p.codigo, p.nome, p.categoria, p.localizacao, p.observacao].join(' '), f.bemQ);
    });
    if (!lista.length) {
      alvo.appendChild(el('p', 'pd-vazio-tela', 'Nenhum patrimônio encontrado com esses filtros.'));
      return;
    }
    lista.forEach(function (p) {
      var acoes = acoesAlm(); var extras = el('div');
      if (alm.opera) {
        acoes.appendChild(botaoAlm('Editar', function () {
          abrirEdicaoAlm(alm.bemEditar, 'bem', p.id, {
            codigo: p.codigo, nome: p.nome, categoria: p.categoria,
            localizacao: p.localizacao, status: p.status, observacao: p.observacao,
            ativo: String(Boolean(p.ativo)) }, 'Editar patrimônio: ' + p.codigo + ' · ' + p.nome);
          return { ok: true };
        }));
        if (!p.cautela_id && p.ativo && p.status === 'disponivel') {
          acoes.appendChild(botaoAlm('Enviar para manutenção', function () {
            return alterarAlm('/almoxarifado/patrimonio/' + p.id, { status: 'manutencao' });
          }));
        }
        if (!p.cautela_id && p.ativo && p.status === 'manutencao') {
          acoes.appendChild(botaoAlm('Voltar a disponível', function () {
            return alterarAlm('/almoxarifado/patrimonio/' + p.id, { status: 'disponivel' });
          }));
        }
        if (!p.cautela_id && p.ativo) {
          acoes.appendChild(botaoAlm('Baixar', function () {
            if (!window.confirm('Baixar o patrimônio ' + p.codigo + '? Ele sai das listas comuns, sem apagar cautelas.')) return { ok: true };
            return alterarAlm('/almoxarifado/patrimonio/' + p.id, { status: 'baixado', ativo: false });
          }));
        }
        if (!p.ativo) {
          acoes.appendChild(botaoAlm('Reativar', function () {
            return alterarAlm('/almoxarifado/patrimonio/' + p.id, { status: 'disponivel', ativo: true });
          }));
        }
        if (p.cautela_id) {
          extras.appendChild(formAcaoAlm('Devolver cautela',
            [['observacao', 'Observação da devolução (opcional)']], 'Registrar devolução',
            function (v) {
              return enviarIdemAlm('/almoxarifado/cautelas/' + p.cautela_id + '/devolver', v,
                'almox:cautela:devolver:' + p.cautela_id);
            }));
        }
        var historico = el('div', 'pd-historico-oc');
        if (alm.historicoBem[p.id]) historico.appendChild(alm.historicoBem[p.id]);
        acoes.appendChild(botaoAlm('Histórico de cautelas', function () {
          return api('/almoxarifado/patrimonio/' + p.id + '/cautelas').then(function (r) {
            if (!r.ok) return r;
            var caixa = el('div');
            caixa.appendChild(el('h5', null, 'Cautelas de ' + p.codigo + ' · ' + p.nome));
            caixa.appendChild(tabela(['Retirada', 'Quem levou', 'Setor', 'Devolver até', 'Situação', 'Detalhe'],
              (r.cautelas || []).map(function (c) {
                return [quandoAlm(c.retirado_em),
                  c.responsavel_nome || c.responsavel_usuario_nome || '',
                  c.setor_sigla || c.setor_nome || '', dataAlm(c.prazo_devolucao),
                  c.status === 'aberta' ? 'Aberta' : 'Devolvida em ' + quandoAlm(c.devolvido_em),
                  [c.observacao, c.registrado_por_nome ? 'registrada por ' + c.registrado_por_nome : '',
                    c.devolucao_registrada_por_nome ? 'devolução por ' + c.devolucao_registrada_por_nome : '']
                    .filter(Boolean).join(' · ')];
              }), 'Nenhuma cautela registrada ainda.'));
            alm.historicoBem[p.id] = caixa;
            historico.textContent = ''; historico.appendChild(caixa);
            return { ok: true };
          });
        }));
        extras.appendChild(historico);
      }
      alvo.appendChild(fichaAlm(p.codigo + ' · ' + p.nome + (p.ativo ? '' : ' (baixado)'),
        rotuloAlm(BEM_STATUS, p.status)
          + (p.cautela_vencida ? ' · cautela vencida' : ''),
        alm.opera ? [p.categoria, p.localizacao ? 'fica em ' + p.localizacao : '',
          p.responsavel_nome ? 'com ' + p.responsavel_nome : '',
          p.prazo_devolucao ? 'devolver até ' + dataAlm(p.prazo_devolucao) : '',
          p.observacao] : [p.categoria],
        acoes, extras.childNodes.length ? extras : null));
    });
  }
  function desenharMovimentacoesAlm(j) {
    if (!alm.mov) return;
    alm.mov.textContent = '';
    if (!alm.opera) {
      alm.mov.appendChild(el('p', 'pd-vazio-tela',
        'Só almoxarifado, supervisão ou adm veem as movimentações.'));
      return;
    }
    if (!j || !j.ok) {
      alm.mov.appendChild(el('p', 'pd-vazio-tela',
        'Movimentações não conferidas: não foi possível carregar a lista.'));
      return;
    }
    alm.mov.appendChild(tabela(['Quando', 'Item', 'Tipo', 'Quantidade', 'Lote', 'Detalhe'],
      (j.movimentacoes || []).map(function (m) {
        return [quandoAlm(m.registrado_em), m.item_nome, rotuloAlm(MOV_TIPO, m.tipo),
          num(m.quantidade) + ' ' + m.unidade, m.lote || '',
          [m.observacao, m.registrado_por_nome ? 'por ' + m.registrado_por_nome : '',
            m.requisicao_id ? 'requisição #' + m.requisicao_id : '',
            m.compra_id ? 'compra #' + m.compra_id : '',
            m.producao_dna_id ? 'produção DNA #' + m.producao_dna_id : '']
            .filter(Boolean).join(' · ')];
      }), 'Nenhuma movimentação encontrada com esses filtros.'));
  }
  function carregarMovimentacoesAlm() {
    if (!alm.opera) { desenharMovimentacoesAlm(null); return Promise.resolve(); }
    var f = alm.filtros; var params = [];
    if (f.movQ) params.push('q=' + encodeURIComponent(f.movQ));
    if (f.movTipo) params.push('tipo=' + encodeURIComponent(f.movTipo));
    if (f.movDe) params.push('de=' + encodeURIComponent(f.movDe));
    if (f.movAte) params.push('ate=' + encodeURIComponent(f.movAte));
    return api('/almoxarifado/movimentacoes' + (params.length ? '?' + params.join('&') : ''))
      .then(function (j) { alm.dados.movimentacoes = j; desenharMovimentacoesAlm(j); });
  }
  function carregarCadastrosAlmox() {
    return Promise.all([
      api('/almoxarifado/itens?todos=1'), api('/almoxarifado/lotes?todos=1'),
      api('/almoxarifado/alertas'), api('/almoxarifado/requisicoes'),
      api('/almoxarifado/patrimonio?todos=1'), api('/almoxarifado/compras'),
      api('/setores')
    ]).then(function (r) {
      alm.dados = { itens: r[0], lotes: r[1], alertas: r[2], requisicoes: r[3],
        patrimonio: r[4], compras: r[5] };
      alm.opera = Boolean((r[0] && r[0].pode_operar) || (r[4] && r[4].pode_operar));
      var itensAtivos = ((r[0] && r[0].itens) || []).filter(function (i) { return i.ativo; });
      var opcoes = itensAtivos.map(function (i) { return [i.id, i.nome + ' (' + i.unidade + ')']; });
      preencher($('almox-req-item'), 'Item', opcoes);
      preencher(alm.lote.entradas.item_id, 'Escolha', opcoes);
      preencher(alm.compra.entradas.item_id, 'Escolha', opcoes);
      preencher(alm.compraEditar.entradas.item_id, 'Escolha', opcoes);
      preencher(alm.reqEditar.entradas.item_id, 'Escolha', opcoes);
      var bens = ((r[4] && r[4].patrimonio) || [])
        .filter(function (p) { return p.ativo && p.status === 'disponivel'; });
      preencher(alm.cautela.entradas.patrimonio, 'Escolha',
        bens.map(function (p) { return [p.id, p.codigo + ' · ' + p.nome]; }));
      var setores = ((r[6] && r[6].setores) || [])
        .map(function (s) { return [s.id, s.sigla ? s.sigla + ' · ' + s.nome : s.nome]; });
      preencher(alm.cautela.entradas.setor_id, 'Setor de quem leva (opcional)', setores);
      [alm.item, alm.itemEditar, alm.lote, alm.loteEditar, alm.loteAjuste,
        alm.compra, alm.compraEditar, alm.bem, alm.bemEditar, alm.cautela]
        .forEach(function (form) {
          if (!alm.opera) form.hidden = true;
          else if ([alm.item, alm.lote, alm.compra, alm.bem, alm.cautela].indexOf(form) >= 0) form.hidden = false;
        });
      (alm.soOperador || []).forEach(function (n) { n.hidden = !alm.opera; });
      desenharAlertasAlm(); desenharItensAlm(); desenharLotesAlm();
      desenharRequisicoesAlm(); desenharComprasAlm(); desenharBensAlm();
      return carregarMovimentacoesAlm();
    });
  }
  function organizarAlmox() {
    var tab = $('tab-almoxarifado'), lotes = $('lista-lotes-almox'), req = $('lista-requisicoes-almox');
    if (!tab || !lotes || !req) return;
    var velho = $('almox-alertas').parentElement;
    virarLista('almox-req-item', 'Item');
    var alertas = $('almox-alertas');
    alm.soOperador = [];
    alm.item = formulario('Novo item',
      [['nome', 'Nome'], ['categoria', 'Categoria', 'lista', CAT],
        ['unidade', 'Unidade (kg, un, l)'], ['estoque_minimo', 'Estoque mínimo', 'number'],
        ['descricao', 'Descrição (opcional)']],
      'Cadastrar item', function (v) {
        return enviarIdemAlm('/almoxarifado/itens', v, 'almox:item:criar');
      });
    alm.itemEditar = formulario('Editar item',
      [['nome', 'Nome'], ['categoria', 'Categoria', 'lista', CAT],
        ['unidade', 'Unidade (kg, un, l)'], ['estoque_minimo', 'Estoque mínimo', 'number'],
        ['descricao', 'Descrição (opcional)'], ['ativo', 'Situação', 'lista', ATIVO_ALM]],
      'Salvar item', function (v) {
        v.ativo = v.ativo === 'true';
        return alterarAlm('/almoxarifado/itens/' + alm.editando.item, v)
          .then(fecharEdicaoAlm(alm.itemEditar, 'item'));
      });
    alm.lote = formulario('Entrada de lote',
      [['item_id', 'Item', 'lista'], ['lote', 'Número do lote'],
        ['quantidade', 'Quantidade', 'number'], ['validade', 'Validade', 'date'],
        ['fornecedor', 'Fornecedor'], ['observacao', 'Observação (opcional)']],
      'Dar entrada', function (v) {
        return enviarIdemAlm('/almoxarifado/lotes', v, 'almox:lote:criar');
      });
    alm.loteEditar = formulario('Editar lote',
      [['lote', 'Número do lote'], ['validade', 'Validade', 'date'],
        ['fornecedor', 'Fornecedor'], ['ativo', 'Situação', 'lista', ATIVO_ALM]],
      'Salvar lote', function (v) {
        v.ativo = v.ativo === 'true';
        return alterarAlm('/almoxarifado/lotes/' + alm.editando.lote, v)
          .then(fecharEdicaoAlm(alm.loteEditar, 'lote'));
      });
    alm.loteAjuste = formulario('Ajustar saldo do lote',
      [['delta', 'Ajuste (+ entra, − sai)', 'number'],
        ['motivo', 'Motivo do ajuste (obrigatório)']],
      'Registrar ajuste', function (v) {
        return enviarIdemAlm('/almoxarifado/lotes/' + alm.editando.ajuste + '/ajustar',
          { delta: Number(v.delta), motivo: v.motivo },
          'almox:lote:ajustar:' + alm.editando.ajuste)
          .then(fecharEdicaoAlm(alm.loteAjuste, 'ajuste'));
      });
    alm.loteAjuste.entradas.delta.min = '-999999999';
    alm.compra = formulario('Nova compra',
      [['item_id', 'Item', 'lista'], ['fornecedor', 'Fornecedor'],
        ['quantidade', 'Quantidade', 'number'], ['previsao_chegada', 'Previsão de chegada', 'date'],
        ['valor', 'Valor total (R$)', 'number'], ['observacao', 'Observação (opcional)']],
      'Lançar compra', function (v) {
        if (v.valor) v.valor_centavos = Math.round(Number(v.valor) * 100);
        delete v.valor;
        return enviarIdemAlm('/almoxarifado/compras', v, 'almox:compra:criar');
      });
    alm.compraEditar = formulario('Editar compra',
      [['item_id', 'Item', 'lista'], ['fornecedor', 'Fornecedor'],
        ['quantidade', 'Quantidade', 'number'], ['previsao_chegada', 'Previsão de chegada', 'date'],
        ['valor', 'Valor total (R$)', 'number'], ['observacao', 'Observação (opcional)']],
      'Salvar compra', function (v) {
        v.valor_centavos = v.valor ? Math.round(Number(v.valor) * 100) : null;
        delete v.valor;
        return alterarAlm('/almoxarifado/compras/' + alm.editando.compra, v)
          .then(fecharEdicaoAlm(alm.compraEditar, 'compra'));
      });
    alm.bem = formulario('Novo patrimônio',
      [['codigo', 'Código ou plaqueta'], ['nome', 'Nome'],
        ['categoria', 'Categoria'], ['localizacao', 'Onde fica'],
        ['observacao', 'Observação (opcional)']],
      'Cadastrar', function (v) {
        return enviarIdemAlm('/almoxarifado/patrimonio', v, 'almox:patrimonio:criar');
      });
    alm.bemEditar = formulario('Editar patrimônio',
      [['codigo', 'Código ou plaqueta'], ['nome', 'Nome'], ['categoria', 'Categoria'],
        ['localizacao', 'Onde fica'], ['status', 'Situação', 'lista', BEM_STATUS],
        ['observacao', 'Observação (opcional)'], ['ativo', 'Cadastro', 'lista', ATIVO_ALM]],
      'Salvar patrimônio', function (v) {
        v.ativo = v.ativo === 'true';
        return alterarAlm('/almoxarifado/patrimonio/' + alm.editando.bem, v)
          .then(fecharEdicaoAlm(alm.bemEditar, 'bem'));
      });
    alm.cautela = formulario('Emprestar (cautela)',
      [['patrimonio', 'Patrimônio', 'lista'], ['responsavel_nome', 'Quem leva'],
        ['setor_id', 'Setor de quem leva', 'lista'],
        ['prazo_devolucao', 'Devolver até', 'date'],
        ['observacao', 'Observação (opcional)']],
      'Registrar cautela', function (v) {
        var id = v.patrimonio; delete v.patrimonio;
        if (!id) return { ok: false, msg: 'Escolha o patrimônio.' };
        return enviarIdemAlm('/almoxarifado/patrimonio/' + id + '/cautela', v,
          'almox:cautela:' + id);
      });
    alm.reqEditar = formulario('Editar requisição pendente',
      [['item_id', 'Item', 'lista'], ['quantidade', 'Quantidade', 'number'],
        ['setor_destino', 'Setor de destino', 'lista', DESTINOS],
        ['motivo', 'Motivo']],
      'Salvar requisição', function (v) {
        return alterarAlm('/almoxarifado/requisicoes/' + alm.editando.requisicao, v)
          .then(fecharEdicaoAlm(alm.reqEditar, 'requisicao'));
      });
    [alm.item, alm.itemEditar, alm.lote, alm.loteEditar, alm.loteAjuste,
      alm.compra, alm.compraEditar, alm.bem, alm.bemEditar, alm.cautela, alm.reqEditar]
      .forEach(function (form) { form.hidden = true; });

    var saldos = cartao('Saldos');
    var filtrosItens = el('div', 'pd-filtros-duc');
    filtrosItens.append(
      filtroTextoAlm('itemQ', 'Buscar item', desenharItensAlm),
      filtroListaAlm('itemCategoria', 'Categoria', CAT, desenharItensAlm),
      filtroListaAlm('itemSituacao', 'Situação',
        [['repor', 'Repor'], ['vencido', 'Tem lote vencido'],
          ['em_dia', 'Em dia'], ['inativo', 'Inativo']], desenharItensAlm),
      filtroCheckAlm('itemInativos', 'Mostrar inativos', desenharItensAlm, true));
    var alvoSaldos = el('div'); alvoSaldos.id = 'pd-almox-saldos';
    saldos.append(filtrosItens, alvoSaldos);

    var porLote = el('details', 'pd-cartao');
    var filtrosLotes = el('div', 'pd-filtros-duc');
    filtrosLotes.append(
      filtroTextoAlm('loteQ', 'Buscar lote', desenharLotesAlm),
      filtroListaAlm('loteValidade', 'Validade',
        [['alerta', 'Vencido ou vencendo'], ['vencido', 'Vencido'],
          ['vencendo', 'Vence em até 30 dias'], ['sem_validade', 'Sem validade']],
        desenharLotesAlm),
      filtroCheckAlm('loteSaldo', 'Só com saldo', desenharLotesAlm),
      filtroCheckAlm('loteInativos', 'Mostrar inativos', desenharLotesAlm, true));
    porLote.append(el('summary', null, 'Lotes e validades'), filtrosLotes, lotes);
    alm.lotesDetalhe = porLote;

    var reqs = cartao(); reqs.appendChild(req.parentElement);
    var filtrosReq = el('div', 'pd-filtros-duc');
    filtrosReq.append(
      filtroTextoAlm('reqQ', 'Buscar requisição', desenharRequisicoesAlm),
      filtroListaAlm('reqStatus', 'Situação', REQ_STATUS, desenharRequisicoesAlm),
      filtroListaAlm('reqDestino', 'Setor de destino', DESTINOS, desenharRequisicoesAlm),
      filtroCheckAlm('reqMinhas', 'Só as minhas', desenharRequisicoesAlm));
    req.parentElement.insertBefore(filtrosReq, req);

    var bens = cartao('Patrimônio e cautelas');
    var filtrosBens = el('div', 'pd-filtros-duc');
    filtrosBens.append(
      filtroTextoAlm('bemQ', 'Buscar patrimônio', desenharBensAlm),
      filtroListaAlm('bemStatus', 'Situação', BEM_STATUS, desenharBensAlm),
      filtroCheckAlm('bemVencidas', 'Só cautelas vencidas', desenharBensAlm),
      filtroCheckAlm('bemInativos', 'Mostrar baixados', desenharBensAlm, true));
    bens.append(filtrosBens, $('lista-patrimonio-almox'));

    var compras = cartao('Compras');
    var filtrosCompras = el('div', 'pd-filtros-duc');
    filtrosCompras.append(
      filtroTextoAlm('compraQ', 'Buscar compra', desenharComprasAlm),
      filtroListaAlm('compraStatus', 'Situação', COMPRA_STATUS, desenharComprasAlm));
    compras.append(filtrosCompras, $('lista-compras-almox'));

    var mov = cartao('Movimentações');
    var filtrosMov = el('div', 'pd-filtros-duc');
    var buscaMov = filtroTextoAlm('movQ', 'Buscar movimentação', function () {
      window.clearTimeout(alm.movTimer);
      alm.movTimer = window.setTimeout(carregarMovimentacoesAlm, 250);
    });
    filtrosMov.append(buscaMov,
      filtroListaAlm('movTipo', 'Tipo', MOV_TIPO, carregarMovimentacoesAlm),
      filtroDataAlm('movDe', 'De'), filtroDataAlm('movAte', 'Até'));
    alm.mov = el('div'); mov.append(filtrosMov, alm.mov);

    var antigos = el('div'); antigos.hidden = true; antigos.appendChild($('lista-itens-almox'));
    alm.abas = telas(tab, velho, [
      { id: 'estoque', nome: 'Estoque',
        nos: [saldos, alm.lote, alm.loteEditar, alm.loteAjuste, alm.item, alm.itemEditar, porLote] },
      { id: 'req', nome: 'Requisições', nos: [reqs, alm.reqEditar] },
      { id: 'compras', nome: 'Compras', nos: [alm.compra, alm.compraEditar, compras] },
      { id: 'bens', nome: 'Patrimônio', nos: [bens, alm.bem, alm.bemEditar, alm.cautela] },
      { id: 'mov', nome: 'Movimentações', nos: [mov] }
    ], [alertas]);
    velho.appendChild(antigos);
    var carregar = window.carregarAlmoxarifado;
    window.carregarAlmoxarifado = function () {
      return Promise.resolve(carregar.apply(this, arguments))
        .then(function (r) { return carregarCadastrosAlmox().then(function () { return r; }); });
    };
    feitas.almoxarifado = true;
  }

  /* ---------- DUC ---------- */
  var duc = { plantas: [], trilhas: [], ocorrencias: [], opera: false,
    mostrarInativos: false, filtroEstado: '', filtroOcStatus: '',
    filtroOcTrilha: '', filtroResiduo: {} };
  var OC_TIPO = [['arvore_caida', 'Árvore caída'], ['erosao', 'Erosão'], ['lixo', 'Lixo'], ['animal', 'Animal'], ['visitante', 'Visitante'], ['sinalizacao', 'Sinalização'], ['outro', 'Outro']];
  var OC_GRAV = [['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta'], ['critica', 'Crítica']];
  var OC_STATUS = [['aberta', 'Aberta'], ['em_atendimento', 'Em atendimento'], ['resolvida', 'Resolvida']];
  var TRILHA = [['aberta', 'Aberta'], ['restrita', 'Restrita'], ['fechada', 'Fechada'], ['manutencao', 'Em manutenção']];
  var ESTADO = [['saudavel', 'Saudável'], ['observacao', 'Em observação'], ['doente', 'Doente'], ['morta', 'Morta'], ['removida', 'Removida']];
  var VIVEIRO = [['plantio', 'Plantio'], ['entrada', 'Entrada'], ['perda', 'Perda'], ['transferencia', 'Transferência'], ['devolucao', 'Devolução']];
  var CONSERVACAO = [['', 'Não informado'], ['nativa', 'Nativa'], ['exotica', 'Exótica'], ['ameacada', 'Ameaçada']];
  var ATIVO = [['true', 'Ativo'], ['false', 'Inativo']];
  function rotulo(lista, valor) {
    var par = lista.filter(function (x) { return x[0] === valor; })[0];
    return par ? par[1] : valor;
  }
  function alterarDuc(caminho, corpo) {
    return api(caminho, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  }
  function depoisDuc(r) { if (r.ok) window.carregarDuc(); return r; }
  function respostaDuc(r) { if (!r.ok) aviso(r.msg || 'Não foi possível salvar.', 'erro'); window.carregarDuc(); }
  function trocaDuc(opcoes, atual, nome, aoMudar) {
    var s = el('select', 'input-modern pd-troca');
    s.setAttribute('aria-label', nome);
    opcoes.forEach(function (o) { s.appendChild(new Option(o[1], o[0])); });
    s.value = atual;
    s.addEventListener('change', function () { s.disabled = true; aoMudar(s.value).then(respostaDuc); });
    return s;
  }
  function selo(texto, alerta) { return el('span', 'pd-selo' + (alerta ? ' pd-selo-alerta' : ''), texto); }
  function detalheDuc(partes) {
    var texto = partes.filter(Boolean).join(' · ');
    return texto ? el('small', 'pd-detalhe-duc', texto) : el('span', null, '');
  }
  function abrirEdicaoDuc(form, valores) {
    Object.keys(valores).forEach(function (k) {
      if (form.entradas[k]) form.entradas[k].value = valores[k] == null ? '' : String(valores[k]).slice(0, 10) === String(valores[k]).slice(0, 10) && /^\d{4}-\d{2}-\d{2}/.test(String(valores[k])) ? String(valores[k]).slice(0, 10) : valores[k];
    });
    form.hidden = false; form.open = true;
    form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    var primeiro = form.querySelector('input, select');
    if (primeiro) primeiro.focus();
  }
  function comFotos(acoes, entidade, id, pode, rotulo) {
    var R = window.ArtemisRegistros;
    if (R && pode) acoes.appendChild(botao('Fotos', 'reg-botao', function () { R.fotos(entidade, id, rotulo); }));
    return acoes;
  }
  function desenharTrilhas(trilhas, ocorrencias, opera) {
    var grade = el('div', 'pd-grade');
    trilhas.forEach(function (t) {
      var pend = ocorrencias.filter(function (o) { return o.trilha_id === t.id && o.status !== 'resolvida'; }).length;
      var f = el('article', 'pd-ficha' + (t.status !== 'aberta' || !t.ativo ? ' baixo' : ''));
      f.append(el('strong', null, t.nome + (t.ativo ? '' : ' (inativa)')),
        el('p', null, [t.extensao_km ? num(t.extensao_km) + ' km' : '', t.localizacao || '',
          pend ? pend + ' ocorrência(s) em aberto' : 'Sem ocorrência em aberto'].filter(Boolean).join(' · ')));
      if (opera) f.appendChild(detalheDuc([t.descricao, t.coordenadas ? 'Coordenadas: ' + t.coordenadas : '']));
      var acoesTrilha = el('div', 'pd-acoes'), R = window.ArtemisRegistros;
      if (R) acoesTrilha.appendChild(botao('QR', 'reg-botao', function () {
        R.etiqueta('trilha-' + t.id, t.nome, 'Trilha · ' + rotulo(TRILHA, t.status));
      }));
      if (t.link_mapa && /^https?:/i.test(t.link_mapa)) {
        var linkMapa = el('a', 'pd-mapa', 'ver no mapa');
        linkMapa.href = t.link_mapa; linkMapa.target = '_blank'; linkMapa.rel = 'noopener';
        acoesTrilha.appendChild(linkMapa);
      }
      if (opera) acoesTrilha.appendChild(botao('Editar', 'pd-btn', function () {
        duc.editandoTrilha = t.id;
        abrirEdicaoDuc(duc.editarTrilha, { nome: t.nome, extensao_km: t.extensao_km,
          status: t.status, localizacao: t.localizacao, descricao: t.descricao,
          coordenadas: t.coordenadas, link_mapa: t.link_mapa, ativo: String(t.ativo) });
      }));
      f.appendChild(acoesTrilha);
      f.appendChild(opera
        ? trocaDuc(TRILHA, t.status, 'Situação de ' + t.nome, function (v) { return alterarDuc('/duc/trilhas/' + t.id, { status: v }); })
        : selo(rotulo(TRILHA, t.status), t.status !== 'aberta'));
      grade.appendChild(f);
    });
    duc.trilhas.textContent = '';
    duc.trilhas.appendChild(trilhas.length ? grade : el('p', 'pd-vazio-tela', 'Nenhuma trilha cadastrada.'));
  }
  function desenharOcorrencias(lista, opera) {
    var filtrada = lista.filter(function (o) {
      return (!duc.filtroOcStatus || o.status === duc.filtroOcStatus)
        && (!duc.filtroOcTrilha || String(o.trilha_id || '') === duc.filtroOcTrilha);
    });
    duc.ocorrencias.textContent = '';
    duc.ocorrencias.appendChild(tabela(['Aberta em', 'Onde', 'Tipo', 'Gravidade', 'Relato', 'Prazo', 'Situação', ''],
      filtrada.map(function (o) {
        var acoes = el('div', 'pd-acoes'), mover = '/duc/ocorrencias/' + o.id + '/mover';
        if (opera && o.status === 'aberta') acoes.appendChild(botao('Assumir', 'pd-btn', function (b) {
          b.disabled = true; enviar(mover, { status: 'em_atendimento' }).then(respostaDuc);
        }));
        if (opera && o.status !== 'resolvida') acoes.appendChild(botao('Resolver', 'pd-btn', function () {
          duc.editandoOcorrencia = o.id;
          abrirEdicaoDuc(duc.gerirOcorrencia, { status: 'resolvida', prazo: o.prazo, observacao: '', desfecho: '' });
          duc.gerirOcorrencia.entradas.desfecho.focus();
        }));
        if (opera && o.status !== 'resolvida') acoes.appendChild(botao('Prazo e andamento', 'pd-btn', function () {
          duc.editandoOcorrencia = o.id;
          abrirEdicaoDuc(duc.gerirOcorrencia, { status: o.status, prazo: o.prazo, observacao: '', desfecho: '' });
        }));
        if (o.pode_ver_fotos) acoes.appendChild(botao('Histórico', 'pd-btn', function () {
          api('/duc/ocorrencias/' + o.id + '/historico').then(function (j) {
            duc.historicoOc.textContent = '';
            duc.historicoOc.appendChild(el('h4', null, 'Histórico da ocorrência'));
            if (!j.ok) { duc.historicoOc.appendChild(el('p', 'pd-vazio-tela', j.msg || 'Não foi possível consultar o histórico.')); return; }
            duc.historicoOc.appendChild(tabela(['Quando', 'De', 'Para', 'Observação', 'Quem'],
              j.historico.map(function (h) {
                return [br(h.registrado_em), h.de_status ? rotulo(OC_STATUS, h.de_status) : '—',
                  rotulo(OC_STATUS, h.para_status), h.observacao || '—', h.registrado_por_nome || '—'];
              }), 'Sem histórico.'));
            duc.historicoOc.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          });
        }));
        var vencida = o.prazo && o.status !== 'resolvida' && String(o.prazo).slice(0, 10) < hoje();
        var onde = el('span');
        onde.append(el('span', null, [o.trilha_nome, o.local].filter(Boolean).join(', ')));
        if (o.pode_ver_fotos) onde.appendChild(detalheDuc([
          o.coordenadas ? 'Coordenadas: ' + o.coordenadas : '',
          o.aberto_por_nome ? 'Aberta por ' + o.aberto_por_nome : '',
          o.responsavel_nome ? 'Responsável: ' + o.responsavel_nome : '']));
        if (o.link_mapa && /^https?:/i.test(o.link_mapa)) {
          var link = el('a', 'pd-mapa', 'ver no mapa');
          link.href = o.link_mapa; link.target = '_blank'; link.rel = 'noopener';
          onde.append(' ', link);
        }
        return [br(o.criado_em), onde, rotulo(OC_TIPO, o.tipo),
          selo(rotulo(OC_GRAV, o.gravidade), o.status !== 'resolvida' && (o.gravidade === 'alta' || o.gravidade === 'critica')),
          [o.relato, o.desfecho ? 'Desfecho: ' + o.desfecho : ''].filter(Boolean).join(' · ') || '—',
          o.prazo ? selo(br(o.prazo) + (vencida ? ' · vencida' : ''), vencida) : '—',
          rotulo(OC_STATUS, o.status), comFotos(acoes, 'ocorrencia_duc', o.id, o.pode_ver_fotos)];
      }), 'Nenhuma ocorrência registrada neste filtro.'));
  }
  function acoesPlanta(a) {
    var caixa = comFotos(el('div', 'pd-acoes'), 'planta', a.id, true, a.codigo), R = window.ArtemisRegistros;
    if (R) caixa.appendChild(botao('QR', 'reg-botao', function () { R.etiqueta('planta-' + a.id, a.nome_popular || a.especie, a.codigo + ' · ' + a.especie); }));
    if (duc.opera) caixa.appendChild(botao('Editar', 'pd-btn', function () {
      duc.editandoPlanta = a.id;
      abrirEdicaoDuc(duc.editarPlanta, { codigo: a.codigo, nome_popular: a.nome_popular,
        especie: a.especie, familia: a.familia, procedencia: a.procedencia, origem: a.origem,
        status_conservacao: a.status_conservacao || '', localizacao: a.localizacao,
        coordenadas: a.coordenadas, link_mapa: a.link_mapa, estado: a.estado,
        observacao: a.observacao, ativo: String(a.ativo) });
    }));
    return caixa;
  }
  function desenharAcervo() {
    var q = duc.busca.value.trim().toLowerCase();
    duc.acervo.textContent = '';
    duc.acervo.appendChild(tabela(['Nº de acesso', 'Nome popular', 'Espécie', 'Procedência · origem', 'Status', 'Onde fica', 'Estado', ''],
      duc.plantas.filter(function (a) {
        var texto = [a.codigo, a.especie, a.nome_popular, a.localizacao, a.familia,
          a.procedencia, a.origem, a.status_conservacao, a.coordenadas, a.observacao]
          .filter(Boolean).join(' ').toLowerCase();
        return (!q || texto.indexOf(q) >= 0)
          && (!duc.filtroEstado || a.estado === duc.filtroEstado);
      }).map(function (a) {
        var onde = el('span');
        onde.append(el('span', null, a.localizacao || ''));
        if (duc.opera) onde.appendChild(detalheDuc([
          a.coordenadas ? 'Coordenadas: ' + a.coordenadas : '', a.observacao]));
        if (a.link_mapa && /^https?:/i.test(a.link_mapa)) {
          var link = el('a', 'pd-mapa', 'ver no mapa');
          link.href = a.link_mapa; link.target = '_blank'; link.rel = 'noopener';
          onde.append(' ', link);
        }
        var especie = el('span');
        especie.append(el('i', null, a.especie));
        if (a.familia) especie.appendChild(detalheDuc([a.familia]));
        if (!a.ativo) especie.appendChild(selo('Inativa', true));
        return [a.codigo, a.nome_popular, especie,
          [a.procedencia, a.origem].filter(Boolean).join(' · ') || '—',
          a.status_conservacao ? selo(rotulo(CONSERVACAO, a.status_conservacao),
            a.status_conservacao === 'ameacada') : '—', onde, duc.opera
          ? trocaDuc(ESTADO, a.estado, 'Estado da planta ' + a.codigo, function (v) { return alterarDuc('/duc/acervo/' + a.id, { estado: v }); })
          : selo(rotulo(ESTADO, a.estado), a.estado === 'doente' || a.estado === 'observacao'), acoesPlanta(a)];
      }), 'Nenhuma planta encontrada neste filtro.'));
  }
  function desenharViveiro(j) {
    var grade = el('div', 'pd-grade');
    j.lotes.forEach(function (l) {
      var f = el('article', 'pd-ficha' + (!l.ativo ? ' baixo' : ''));
      f.append(el('strong', null, (l.nome_popular || l.especie) + (l.ativo ? '' : ' (inativo)')),
        el('b', 'pd-saldo', num(l.saldo)),
        el('p', null, [l.codigo, l.especie, l.saldo ? 'mudas' : 'esgotado',
          l.idade_dias != null ? l.idade_dias + ' dia(s) de idade' : '',
          l.destino ? 'destino: ' + l.destino : '',
          l.prazo_destino ? 'prazo do destino: ' + br(l.prazo_destino) : '']
          .filter(Boolean).join(' · ')));
      if (duc.opera) {
        f.appendChild(detalheDuc([l.origem ? 'Origem: ' + l.origem : '',
          l.localizacao ? 'Onde fica: ' + l.localizacao : '', l.observacao,
          l.data_semeadura ? 'Semeadura: ' + br(l.data_semeadura) : '',
          l.data_entrada ? 'Entrada: ' + br(l.data_entrada) : '']));
        var acoes = el('div', 'pd-acoes');
        acoes.appendChild(botao('Editar lote', 'pd-btn', function () {
          duc.editandoLote = l.id;
          abrirEdicaoDuc(duc.editarLote, { codigo: l.codigo, nome_popular: l.nome_popular,
            especie: l.especie, origem: l.origem, data_semeadura: l.data_semeadura,
            data_entrada: l.data_entrada, destino: l.destino, prazo_destino: l.prazo_destino,
            localizacao: l.localizacao, observacao: l.observacao, ativo: String(l.ativo) });
        }));
        f.appendChild(acoes);
      }
      grade.appendChild(f);
    });
    duc.lotes.textContent = '';
    duc.lotes.appendChild(j.lotes.length ? grade : el('p', 'pd-vazio-tela', 'Nenhum lote no viveiro.'));
    preencher(duc.mover.entradas.lote, 'Escolha', j.lotes.filter(function (l) { return l.ativo; })
      .map(function (l) { return [l.id, l.codigo + ' · ' + (l.nome_popular || l.especie) + ' (' + l.saldo + ')']; }));
    duc.historico.textContent = '';
    duc.historico.appendChild(tabela(['Data', 'Lote', 'Movimento', 'Mudas', 'Destino ou motivo'],
      (j.movimentacoes || []).map(function (m) {
        return [br(m.registrado_em), m.codigo, rotulo(VIVEIRO, m.tipo), num(m.quantidade), [m.destino, m.motivo].filter(Boolean).join(' · ')];
      }), j.pode_operar ? 'Nenhum movimento ainda.' : 'Só DUC, supervisão ou adm veem o histórico.'));
  }
  function desenharResiduos(j) {
    duc.totais.textContent = '';
    duc.totais.appendChild(tabela(['Tipo', 'Destino', 'Total', 'Registros'], j.relatorio.map(function (x) {
      return [String(x.tipo).replace(/_/g, ' '), x.destino, num(x.quantidade_total) + ' ' + x.unidade, x.registros];
    }), 'Nenhum resíduo registrado neste filtro.'));
    duc.residuos.textContent = '';
    duc.residuos.appendChild(tabela(['Data', 'Tipo', 'Quantidade', 'Peso · volume', 'Destino', 'Responsável', ''], j.residuos.map(function (x) {
      var acoes = comFotos(el('div', 'pd-acoes'), 'residuo_duc', x.id, true, 'Comprovante');
      if (duc.opera) acoes.appendChild(botao('Editar', 'pd-btn', function () {
        duc.editandoResiduo = x.id;
        abrirEdicaoDuc(duc.editarResiduo, { tipo: x.tipo, quantidade: x.quantidade,
          unidade: x.unidade, peso_kg: x.peso_kg, volume_l: x.volume_l,
          destino: x.destino, data: x.data, responsavel_nome: x.responsavel_nome,
          observacao: x.observacao, ativo: String(x.ativo) });
      }));
      var tipo = el('span');
      tipo.append(el('span', null, String(x.tipo).replace(/_/g, ' ')));
      if (!x.ativo) tipo.appendChild(selo('Inativo', true));
      if (duc.opera && x.observacao) tipo.appendChild(detalheDuc([x.observacao]));
      return [br(x.data), tipo, num(x.quantidade) + ' ' + x.unidade,
        [x.peso_kg != null ? num(x.peso_kg) + ' kg' : '', x.volume_l != null ? num(x.volume_l) + ' L' : '']
          .filter(Boolean).join(' · ') || '—',
        x.destino, x.responsavel_nome || '—', acoes];
    }), 'Nenhum registro neste filtro.'));
  }
  function carregarTelaDuc() {
    if (window.ARTEMIS_INSTANCIA !== 'pedi') return Promise.resolve();
    var todos = duc.mostrarInativos ? '?todos=1' : '';
    var fr = duc.filtroResiduo, partes = [];
    if (duc.mostrarInativos) partes.push('todos=1');
    ['de', 'ate', 'tipo'].forEach(function (k) {
      if (fr[k]) partes.push(k + '=' + encodeURIComponent(fr[k]));
    });
    return Promise.all([api('/duc/trilhas' + todos), api('/duc/ocorrencias'),
      api('/duc/acervo' + todos), api('/duc/viveiro' + todos),
      api('/duc/residuos' + (partes.length ? '?' + partes.join('&') : ''))]).then(function (r) {
      var falha = r.filter(function (j) { return !j.ok; })[0];
      if (falha) { aviso(falha.msg || 'Não foi possível carregar o DUC.', 'erro'); return; }
      var trilhas = r[0].trilhas, ocorrencias = r[1].ocorrencias, opera = Boolean(r[0].pode_operar);
      duc.opera = opera; duc.plantas = r[2].acervo; duc.trilhasLista = trilhas;
      duc.ocorrenciasLista = ocorrencias;
      [duc.trilha, duc.planta, duc.lote, duc.mover, duc.residuo,
        duc.editarPlanta, duc.editarLote, duc.editarTrilha, duc.editarResiduo,
        duc.gerirOcorrencia].forEach(function (f) { if (f) f.hidden = !opera; });
      if (duc.inativos) duc.inativos.hidden = !opera;
      preencher(duc.oc.entradas.trilha_id, 'Fora de trilha',
        trilhas.filter(function (t) { return t.ativo; }).map(function (t) { return [t.id, t.nome]; }));
      preencher(duc.filtroOcTrilhaSel, 'Todas as trilhas',
        trilhas.map(function (t) { return [t.id, t.nome]; }));
      duc.filtroOcTrilhaSel.value = duc.filtroOcTrilha;
      var abertas = ocorrencias.filter(function (o) { return o.status !== 'resolvida'; });
      var graves = abertas.filter(function (o) { return o.gravidade === 'alta' || o.gravidade === 'critica'; }).length;
      var atencao = duc.plantas.filter(function (a) { return a.ativo && (a.estado === 'doente' || a.estado === 'observacao'); }).length;
      var fechadas = trilhas.filter(function (t) { return t.ativo && t.status !== 'aberta'; }).length;
      var vencidas = abertas.filter(function (o) {
        return o.prazo && String(o.prazo).slice(0, 10) < hoje();
      }).length;
      var lotesParados = (r[3].lotes || []).filter(function (l) {
        return l.ativo && l.saldo > 0 && !l.destino && l.prazo_destino
          && String(l.prazo_destino).slice(0, 10) < hoje();
      }).length;
      function faixa(extra, naoConferido) {
        duc.alertas.textContent = '';
        [[vencidas, 'ocorrência(s) vencida(s)', 'trilhas'],
         [graves, 'ocorrência(s) grave(s) em aberto', 'trilhas'],
         [fechadas, 'trilha(s) com restrição', 'trilhas'],
         [atencao, 'planta(s) em atenção', 'botanica'],
         [lotesParados, 'lote(s) sem destino após o prazo', 'botanica']]
          .concat(extra || [])
          .filter(function (a) { return a[0] > 0; })
          .forEach(function (a) {
            var c = botao('', 'border rounded-2xl p-4 pd-alerta-faixa pd-alerta-botao', function () {
              if (a[2] === 'saneamento') {
                if (window.showTab) window.showTab('tab-saneamento');
                if (window.carregarSaneamento) window.carregarSaneamento();
              } else if (window.abrirDucAba) window.abrirDucAba(a[2]);
            });
            c.append(el('b', null, a[0]), ' ' + a[1]);
            c.setAttribute('aria-label', a[0] + ' ' + a[1] + '. Abrir a tela correspondente.');
            duc.alertas.appendChild(c);
          });
        if (naoConferido) {
          var nc = el('div', 'border rounded-2xl p-4 pd-alerta-faixa');
          nc.append(el('b', null, 'Alertas de água não conferidos'),
            ' — não foi possível consultar saneamento agora.');
          duc.alertas.appendChild(nc);
        }
        if (!duc.alertas.children.length) {
          var ok = el('div', 'border rounded-2xl p-4');
          ok.append(el('b', null, 'Tudo em ordem'), ' — nenhum alerta no DUC agora.');
          duc.alertas.appendChild(ok);
        }
      }
      faixa();
      if (opera) api('/duc/alertas').then(function (j) {
        if (!j || !j.ok) { faixa([], true); return; }
        faixa([[(j.saneamento_fora_faixa || []).length, 'ponto(s) de água fora da faixa', 'saneamento'],
               [(j.coletas_atrasadas || []).length, 'coleta(s) de água atrasada(s)', 'saneamento']]);
      }).catch(function () { faixa([], true); });
      desenharTrilhas(trilhas, ocorrencias, opera);
      desenharOcorrencias(ocorrencias, opera);
      desenharAcervo();
      desenharViveiro(r[3]);
      desenharResiduos(r[4]);
    });
  }
  function filtroDuc(rotuloTexto, controle) {
    var l = el('label', 'pd-filtro-duc', rotuloTexto);
    l.appendChild(controle);
    return l;
  }
  function organizarDuc() {
    var tab = $('tab-duc'), alertas = $('duc-alertas');
    if (!tab || !alertas) return;
    var velho = alertas.parentElement;
    var antigos = el('div'); antigos.hidden = true;
    while (velho.firstChild) antigos.appendChild(velho.firstChild);
    alertas.className = 'grid grid-cols-1 md:grid-cols-3 gap-3 mb-6';
    duc.alertas = alertas;
    var caixa = function (titulo) { var c = cartao(titulo), alvo = el('div'); c.appendChild(alvo); return { c: c, alvo: alvo }; };
    var trilhas = caixa('Situação das trilhas'), ocs = caixa('Ocorrências'), lotes = caixa('Mudas por lote'),
      hist = caixa('Movimentos do viveiro'), totais = caixa('Total por tipo e destino'), res = caixa('Registros');
    duc.trilhas = trilhas.alvo; duc.ocorrencias = ocs.alvo; duc.lotes = lotes.alvo;
    duc.historico = hist.alvo; duc.totais = totais.alvo; duc.residuos = res.alvo;
    duc.historicoOc = el('div', 'pd-historico-oc');
    ocs.c.appendChild(duc.historicoOc);
    duc.oc = formulario('Registrar ocorrência', [['trilha_id', 'Trilha', 'lista'], ['tipo', 'Tipo', 'lista', OC_TIPO], ['gravidade', 'Gravidade', 'lista', OC_GRAV], ['local', 'Local exato'], ['prazo', 'Prazo (opcional)', 'date'], ['coordenadas', 'Coordenadas (opcional)'], ['link_mapa', 'Link do mapa (opcional)', 'url'], ['relato', 'O que aconteceu'], ['anexo', 'Foto ou anexo (opcional, até 5 MB)', 'arquivo']],
      'Abrir ocorrência', function (v) { return enviar('/duc/ocorrencias', v).then(depoisDuc); }, 'ocorrencia_duc');
    duc.gerirOcorrencia = formulario('Prazo, andamento e desfecho', [['status', 'Situação', 'lista', OC_STATUS], ['prazo', 'Prazo (vazio limpa)', 'date'], ['observacao', 'Observação do andamento'], ['desfecho', 'Desfecho (obrigatório para resolver)']],
      'Salvar andamento', function (v) {
        if (!duc.editandoOcorrencia) return { ok: false, msg: 'Escolha uma ocorrência.' };
        if (v.status === 'resolvida' && !v.desfecho) return { ok: false, msg: 'Desfecho: informe o que foi feito para resolver.' };
        return enviar('/duc/ocorrencias/' + duc.editandoOcorrencia + '/mover', v).then(function (r) { if (r.ok) duc.gerirOcorrencia.open = false; return depoisDuc(r); });
      });
    duc.trilha = formulario('Nova trilha', [['nome', 'Nome'], ['extensao_km', 'Extensão (km)', 'number'], ['status', 'Situação inicial', 'lista', TRILHA], ['localizacao', 'Onde começa'], ['descricao', 'Descrição'], ['coordenadas', 'Coordenadas (opcional)'], ['link_mapa', 'Link do mapa (opcional)', 'url']],
      'Cadastrar trilha', function (v) { return enviar('/duc/trilhas', v).then(depoisDuc); });
    duc.editarTrilha = formulario('Editar trilha', [['nome', 'Nome'], ['extensao_km', 'Extensão (km)', 'number'], ['status', 'Situação', 'lista', TRILHA], ['localizacao', 'Onde começa'], ['descricao', 'Descrição'], ['coordenadas', 'Coordenadas'], ['link_mapa', 'Link do mapa', 'url'], ['ativo', 'Cadastro', 'lista', ATIVO]],
      'Salvar trilha', function (v) {
        if (!duc.editandoTrilha) return { ok: false, msg: 'Escolha uma trilha.' };
        v.ativo = v.ativo === 'true';
        return alterarDuc('/duc/trilhas/' + duc.editandoTrilha, v).then(function (r) { if (r.ok) duc.editarTrilha.open = false; return depoisDuc(r); });
      });
    duc.planta = formulario('Nova planta na coleção', [['codigo', 'Número de acesso'], ['nome_popular', 'Nome popular'], ['especie', 'Nome científico'], ['familia', 'Família'], ['procedencia', 'Procedência'], ['origem', 'Origem'], ['status_conservacao', 'Status', 'lista', CONSERVACAO], ['estado', 'Estado inicial', 'lista', ESTADO], ['localizacao', 'Onde fica'], ['coordenadas', 'Coordenadas (opcional)'], ['link_mapa', 'Link do mapa (opcional)', 'url'], ['observacao', 'Observação'], ['anexo', 'Foto ou anexo (opcional, até 5 MB)', 'arquivo']],
      'Cadastrar planta', function (v) { return enviar('/duc/acervo', v).then(depoisDuc); }, 'planta');
    duc.editarPlanta = formulario('Editar planta', [['codigo', 'Número de acesso'], ['nome_popular', 'Nome popular'], ['especie', 'Nome científico'], ['familia', 'Família'], ['procedencia', 'Procedência'], ['origem', 'Origem'], ['status_conservacao', 'Status', 'lista', CONSERVACAO], ['estado', 'Estado', 'lista', ESTADO], ['localizacao', 'Onde fica'], ['coordenadas', 'Coordenadas'], ['link_mapa', 'Link do mapa', 'url'], ['observacao', 'Observação'], ['ativo', 'Cadastro', 'lista', ATIVO]],
      'Salvar planta', function (v) {
        if (!duc.editandoPlanta) return { ok: false, msg: 'Escolha uma planta.' };
        v.ativo = v.ativo === 'true';
        return alterarDuc('/duc/acervo/' + duc.editandoPlanta, v).then(function (r) { if (r.ok) duc.editarPlanta.open = false; return depoisDuc(r); });
      });
    duc.lote = formulario('Novo lote', [['codigo', 'Código do lote'], ['nome_popular', 'Nome popular'], ['especie', 'Nome científico'], ['quantidade', 'Mudas', 'number'], ['origem', 'Origem'], ['data_semeadura', 'Data de semeadura', 'date'], ['data_entrada', 'Data de entrada', 'date'], ['destino', 'Destino (se já definido)'], ['prazo_destino', 'Prazo para o destino', 'date'], ['localizacao', 'Onde fica'], ['observacao', 'Observação']],
      'Cadastrar lote', function (v) { return enviar('/duc/viveiro', v).then(depoisDuc); });
    duc.editarLote = formulario('Editar lote e destino', [['codigo', 'Código do lote'], ['nome_popular', 'Nome popular'], ['especie', 'Nome científico'], ['origem', 'Origem'], ['data_semeadura', 'Data de semeadura', 'date'], ['data_entrada', 'Data de entrada', 'date'], ['destino', 'Destino'], ['prazo_destino', 'Prazo para o destino', 'date'], ['localizacao', 'Onde fica'], ['observacao', 'Observação'], ['ativo', 'Cadastro', 'lista', ATIVO]],
      'Salvar lote', function (v) {
        if (!duc.editandoLote) return { ok: false, msg: 'Escolha um lote.' };
        v.ativo = v.ativo === 'true';
        return alterarDuc('/duc/viveiro/' + duc.editandoLote, v).then(function (r) { if (r.ok) duc.editarLote.open = false; return depoisDuc(r); });
      });
    duc.mover = formulario('Movimentar mudas', [['lote', 'Lote', 'lista'], ['tipo', 'O que aconteceu', 'lista', VIVEIRO], ['quantidade', 'Mudas', 'number'], ['destino', 'Destino'], ['motivo', 'Motivo']],
      'Registrar', function (v) {
        var id = v.lote; delete v.lote;
        if (!id) return { ok: false, msg: 'Escolha o lote.' };
        return enviar('/duc/viveiro/' + id + '/movimentar', v).then(depoisDuc);
      });
    duc.residuo = formulario('Registrar resíduo', [['tipo', 'Tipo (orgânico, reciclável...)'], ['quantidade', 'Quantidade', 'number'], ['unidade', 'Unidade (kg se vazio)'], ['peso_kg', 'Peso (kg)', 'number'], ['volume_l', 'Volume (L)', 'number'], ['destino', 'Destino'], ['data', 'Data (hoje se vazia)', 'date'], ['responsavel_nome', 'Responsável'], ['observacao', 'Observação'], ['anexo', 'Comprovante (opcional, até 5 MB)', 'arquivo']],
      'Registrar', function (v) { return enviar('/duc/residuos', v).then(depoisDuc); }, 'residuo_duc');
    duc.editarResiduo = formulario('Editar resíduo', [['tipo', 'Tipo'], ['quantidade', 'Quantidade', 'number'], ['unidade', 'Unidade'], ['peso_kg', 'Peso (kg)', 'number'], ['volume_l', 'Volume (L)', 'number'], ['destino', 'Destino'], ['data', 'Data', 'date'], ['responsavel_nome', 'Responsável'], ['observacao', 'Observação'], ['ativo', 'Cadastro', 'lista', ATIVO]],
      'Salvar resíduo', function (v) {
        if (!duc.editandoResiduo) return { ok: false, msg: 'Escolha um registro.' };
        v.ativo = v.ativo === 'true';
        return alterarDuc('/duc/residuos/' + duc.editandoResiduo, v).then(function (r) { if (r.ok) duc.editarResiduo.open = false; return depoisDuc(r); });
      });
    [duc.editarPlanta, duc.editarLote, duc.editarTrilha, duc.editarResiduo,
      duc.gerirOcorrencia].forEach(function (f) { f.hidden = true; });
    var busca = el('input', 'input-modern pd-busca'); busca.type = 'search'; busca.id = 'pd-duc-busca';
    busca.placeholder = 'Código, nome, família, origem ou local';
    var estadoSel = el('select', 'input-modern pd-troca');
    estadoSel.appendChild(new Option('Todos os estados', ''));
    ESTADO.forEach(function (o) { estadoSel.appendChild(new Option(o[1], o[0])); });
    estadoSel.addEventListener('change', function () {
      duc.filtroEstado = estadoSel.value; desenharAcervo();
    });
    var filtrosAcervo = el('div', 'pd-filtros-duc');
    filtrosAcervo.append(filtroDuc('Buscar na coleção', busca),
      filtroDuc('Estado', estadoSel));
    var acervo = cartao('Coleção botânica'); duc.busca = busca; duc.acervo = el('div'); duc.plantas = [];
    busca.addEventListener('input', desenharAcervo);
    acervo.append(filtrosAcervo, duc.acervo);
    var ocStatusSel = el('select', 'input-modern pd-troca');
    ocStatusSel.appendChild(new Option('Todas as situações', ''));
    OC_STATUS.forEach(function (o) { ocStatusSel.appendChild(new Option(o[1], o[0])); });
    duc.filtroOcTrilhaSel = el('select', 'input-modern pd-troca');
    duc.filtroOcTrilhaSel.appendChild(new Option('Todas as trilhas', ''));
    ocStatusSel.addEventListener('change', function () {
      duc.filtroOcStatus = ocStatusSel.value;
      desenharOcorrencias(duc.ocorrenciasLista || [], duc.opera);
    });
    duc.filtroOcTrilhaSel.addEventListener('change', function () {
      duc.filtroOcTrilha = duc.filtroOcTrilhaSel.value;
      desenharOcorrencias(duc.ocorrenciasLista || [], duc.opera);
    });
    var filtrosOc = el('div', 'pd-filtros-duc');
    filtrosOc.append(filtroDuc('Situação', ocStatusSel),
      filtroDuc('Trilha', duc.filtroOcTrilhaSel));
    ocs.c.insertBefore(filtrosOc, duc.ocorrencias);
    var resDe = el('input', 'input-modern'); resDe.type = 'date';
    var resAte = el('input', 'input-modern'); resAte.type = 'date';
    var resTipo = el('input', 'input-modern'); resTipo.placeholder = 'Ex.: orgânico';
    var filtrosRes = el('div', 'pd-filtros-duc');
    filtrosRes.append(filtroDuc('De', resDe), filtroDuc('Até', resAte),
      filtroDuc('Tipo', resTipo),
      botao('Aplicar filtros', 'pd-btn', function () {
        duc.filtroResiduo = { de: resDe.value, ate: resAte.value, tipo: resTipo.value.trim() };
        window.carregarDuc();
      }),
      botao('Limpar filtros', 'pd-btn', function () {
        resDe.value = ''; resAte.value = ''; resTipo.value = '';
        duc.filtroResiduo = {}; window.carregarDuc();
      }));
    res.c.insertBefore(filtrosRes, duc.residuos);
    var inativos = el('label', 'pd-inativos-duc');
    var caixaInativos = el('input'); caixaInativos.type = 'checkbox';
    caixaInativos.addEventListener('change', function () {
      duc.mostrarInativos = caixaInativos.checked; window.carregarDuc();
    });
    inativos.append(caixaInativos, ' Mostrar cadastros inativos');
    inativos.hidden = true;
    duc.inativos = inativos;
    var abasDuc = telas(tab, velho, [
      { id: 'botanica', nome: 'Botânica e viveiro', nos: [acervo, duc.planta, duc.editarPlanta, lotes.c, duc.mover, duc.lote, duc.editarLote, hist.c] },
      { id: 'trilhas', nome: 'Trilhas', nos: [trilhas.c, duc.oc, duc.gerirOcorrencia, ocs.c, duc.trilha, duc.editarTrilha] },
      { id: 'residuos', nome: 'Resíduos', nos: [duc.residuo, duc.editarResiduo, totais.c, res.c] }
    ], [alertas, inativos]);
    window.abrirDucAba = function (id) { abasDuc.ir(id); };
    window.ducAbaAtual = function () { return abasDuc.atual(); };
    velho.appendChild(antigos);
    window.carregarDuc = carregarTelaDuc;
    // O "+ Novo" do topo abre o cadastro da aba atual; quem só lê
    // continua podendo registrar ocorrência, como o backend permite.
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('#tab-duc .art-page-primary');
      if (!b) return;
      e.stopImmediatePropagation();
      var atual = abasDuc.atual();
      if (atual === 'botanica' && duc.opera) {
        duc.planta.open = true; duc.planta.entradas.codigo.focus();
      } else if (atual === 'residuos' && duc.opera) {
        duc.residuo.open = true; duc.residuo.entradas.tipo.focus();
      } else {
        abasDuc.ir('trilhas');
        duc.oc.open = true;
        duc.oc.entradas.local.focus();
      }
    }, true);
    feitas.duc = true;
  }

  /* ---------- ADM: nível 1 na barra, alertas e pílulas nível 2 ----------
     Mapa sem órfãos (El, 29/12/2026). Pílula só aparece se a tela é
     visível para o perfil; alerta só com pendência real do backend. */
  var ADM_GRUPOS = [
    { id: 'gestao', nome: 'Gestão e financeiro', telas: [
      ['administracao', 'Administração'], ['usuarios', 'Acessos'],
      ['config', 'Dados do parque']] },
    { id: 'publico', nome: 'Público e receita', telas: [
      ['bilheteria', 'Bilheteria'], ['marketing', 'Marketing e ouvidoria']] },
    { id: 'infra', nome: 'Infraestrutura e apoio', telas: [
      ['almoxarifado', 'Almoxarifado'], ['manutencao', 'Manutenção'],
      ['seguranca', 'Segurança'], ['importador', 'Importador CSV']] }
  ];
  var ADM_TELAS = {};
  ADM_GRUPOS.forEach(function (g) {
    g.telas.forEach(function (tela) { ADM_TELAS[tela[0]] = g; });
  });
  window.admGruposPedi = ADM_GRUPOS;
  function telaVisivelAdm(id) {
    var b = document.getElementById('btn-tab-' + id);
    return Boolean(b) && b.style.display !== 'none'
      && !b.classList.contains('hidden');
  }
  function desenharAlertasAdm(caixa, alertas) {
    caixa.textContent = '';
    if (!alertas) {
      var falha = el('div', 'border rounded-2xl p-4');
      falha.append(el('b', null, 'Alertas não conferidos'),
        ' — não foi possível consultar agora.');
      caixa.appendChild(falha);
      return;
    }
    [[alertas.estoque_critico, 'item(ns) em estoque crítico'],
     [alertas.ordens_vencidas, 'ordem(ns) de serviço vencida(s)'],
     [alertas.contratos_vencendo, 'contrato(s) vencendo em 30 dias'],
     [alertas.ouvidoria_vencendo, 'ouvidoria(s) vencendo ou vencida(s)'],
     [alertas.caixa_divergente, 'caixa(s) divergente(s) do fechamento']]
      .filter(function (a) { return Number(a[0]) > 0; })
      .forEach(function (a) {
        var c = el('div', 'border rounded-2xl p-4 pd-alerta-faixa');
        c.append(el('b', null, a[0]), ' ' + a[1]);
        caixa.appendChild(c);
      });
    if (!caixa.children.length) {
      var ok = el('div', 'border rounded-2xl p-4');
      ok.append(el('b', null, 'Tudo em ordem'), ' — nenhum alerta no ADM agora.');
      caixa.appendChild(ok);
    }
  }
  function montarTopoAdm(nome) {
    var grupo = ADM_TELAS[nome];
    var tab = $('tab-' + nome);
    if (!grupo || !tab) return;
    var topo = tab.querySelector('.pd-adm-topo');
    if (!topo) {
      topo = el('div', 'pd-adm-topo');
      var alertas = el('div', 'pd-adm-alertas');
      alertas.setAttribute('aria-live', 'polite');
      var pilulas = el('nav', 'pd-adm-pilulas');
      pilulas.setAttribute('aria-label', grupo.nome);
      topo.append(alertas, pilulas);
      tab.insertBefore(topo, tab.firstChild);
      topo._alertas = alertas; topo._pilulas = pilulas;
    }
    topo._pilulas.textContent = '';
    grupo.telas.filter(function (tela) { return telaVisivelAdm(tela[0]); })
      .forEach(function (tela) {
        var b = el('button', 'pd-adm-pilula', tela[1]);
        b.type = 'button';
        b.dataset.telaAdm = tela[0];
        b.setAttribute('aria-current', String(tela[0] === nome));
        b.addEventListener('click', function () {
          var item = document.getElementById('btn-tab-' + tela[0]);
          if (item) item.click(); else window.showTab('tab-' + tela[0]);
        });
        topo._pilulas.appendChild(b);
      });
    desenharAlertasAdm(topo._alertas, null);
    pedir('/administracao/alertas-adm').then(function (j) {
      desenharAlertasAdm(topo._alertas, j && j.ok ? j.alertas : null);
    }).catch(function () { desenharAlertasAdm(topo._alertas, null); });
  }
  window.montarTopoAdmPedi = montarTopoAdm;


  /* ---------- CEA: nível 1 na barra, alertas e pílulas nível 2 ---------- */
  var CEA_GRUPOS = [
    { id: 'agenda', nome: 'Agenda e modalidades', pilulas: [
      ['agenda', 'Agenda'], ['eventos', 'Eventos']] },
    { id: 'pessoas', nome: 'Pessoas', pilulas: [
      ['vol-0', 'Voluntários'], ['vol-1', 'ESO e Extracurriculares'],
      ['vol-2', 'Estagiários'], ['equipe', 'Equipe e escala'],
      ['cert', 'Certificados']] },
    { id: 'materiais', nome: 'Materiais e público', pilulas: [
      ['bio', 'Biofatos, jogos e empréstimos'],
      ['relatorio', 'Relatórios de público'], ['imagem', 'Uso de imagem']] }
  ];
  window.ceaGruposPedi = CEA_GRUPOS;
  function grupoCeaDaTela(nome) {
    if (nome === 'voluntarios') return CEA_GRUPOS[1];
    var aba = window.ceaAbaAtual ? window.ceaAbaAtual() : 'agenda';
    return CEA_GRUPOS.filter(function (g) {
      return g.pilulas.some(function (p) { return p[0] === aba; });
    })[0] || CEA_GRUPOS[0];
  }
  function desenharAlertasCea(caixa, alertas) {
    caixa.textContent = '';
    if (!alertas) {
      var falha = el('div', 'border rounded-2xl p-4');
      falha.append(el('b', null, 'Alertas não conferidos'),
        ' — não foi possível consultar agora.');
      caixa.appendChild(falha);
      return;
    }
    [[alertas.confirmacao_pendente, 'visita(s) aguardando confirmação'],
     [alertas.visitas_hoje, 'visita(s) hoje'],
     [alertas.devolucoes_atrasadas, 'devolução(ões) de material atrasada(s)']]
      .filter(function (a) { return Number(a[0]) > 0; })
      .forEach(function (a) {
        var c = el('div', 'border rounded-2xl p-4 pd-alerta-faixa');
        c.append(el('b', null, a[0]), ' ' + a[1]);
        caixa.appendChild(c);
      });
    if (!caixa.children.length) {
      var ok = el('div', 'border rounded-2xl p-4');
      ok.append(el('b', null, 'Tudo em ordem'), ' — nenhum alerta no CEA agora.');
      caixa.appendChild(ok);
    }
  }
  function montarTopoCea(nome) {
    var tab = $('tab-' + nome);
    if (!tab) return;
    var grupo = grupoCeaDaTela(nome);
    var topo = tab.querySelector('.pd-cea-topo');
    if (!topo) {
      topo = el('div', 'pd-adm-topo pd-cea-topo');
      var alertas = el('div', 'pd-adm-alertas');
      alertas.setAttribute('aria-live', 'polite');
      var pilulas = el('nav', 'pd-adm-pilulas');
      topo.append(alertas, pilulas);
      tab.insertBefore(topo, tab.firstChild);
      topo._alertas = alertas; topo._pilulas = pilulas;
    }
    topo._pilulas.setAttribute('aria-label', grupo.nome);
    topo._pilulas.textContent = '';
    var abaAtual = nome === 'voluntarios' ? null
      : (window.ceaAbaAtual ? window.ceaAbaAtual() : 'agenda');
    grupo.pilulas.forEach(function (pilula) {
      var b = el('button', 'pd-adm-pilula', pilula[1]);
      b.type = 'button';
      b.dataset.pilulaCea = pilula[0];
      b.setAttribute('aria-current', String(pilula[0] === abaAtual));
      b.addEventListener('click', function () {
        if (/^vol-/.test(pilula[0])) {
          window.showTab('tab-voluntarios');
          if (window.volAbrirGrupo) window.volAbrirGrupo(Number(pilula[0].slice(4)));
          montarTopoCea('voluntarios');
        } else {
          window.showTab('tab-cea');
          if (window.abrirCeaAba) window.abrirCeaAba(pilula[0]);
          montarTopoCea('cea');
        }
      });
      topo._pilulas.appendChild(b);
    });
    desenharAlertasCea(topo._alertas, null);
    pedir('/cea/alertas').then(function (j) {
      desenharAlertasCea(topo._alertas, j && j.ok ? j.alertas : null);
    }).catch(function () { desenharAlertasCea(topo._alertas, null); });
  }
  window.montarTopoCeaPedi = montarTopoCea;

  var ORGANIZAR = { duc: organizarDuc, tratadores: organizarTratadores, dna: organizarDna, almoxarifado: organizarAlmox };
  var mostrar = window.showTab;
  window.showTab = function (id) {
    var nome = String(id).replace('tab-', '');
    // Antes de mostrar: assim o carregamento da tela já passa pelas versões novas.
    if (ORGANIZAR[nome] && !feitas[nome]) {
      ORGANIZAR[nome]();
      var r = mostrar.apply(this, arguments);
      var carregar = { tratadores: 'carregarTratadores', dna: 'carregarDna', almoxarifado: 'carregarAlmoxarifado', duc: 'carregarDuc' }[nome];
      window[carregar]();
      return r;
    }
    var r2 = mostrar.apply(this, arguments);
    if (ADM_TELAS[nome]) montarTopoAdm(nome);
    if (nome === 'cea' || nome === 'voluntarios') montarTopoCea(nome);
    return r2;
  };
})();
