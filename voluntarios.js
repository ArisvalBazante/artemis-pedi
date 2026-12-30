// Voluntários e estagiários (Ártemis PEDI): vínculo, demandas, documentos,
// presenças e horas. O ponto com localização ainda não existe.
(function () {
  'use strict';
  if (window.ARTEMIS_INSTANCIA !== 'pedi') return;

  var BASE = window.ARTEMIS_API || '';
  var TIPOS = { voluntario: 'Voluntário', eso: 'ESO', extracurricular: 'Extracurricular', estagiario: 'Estagiário' };
  var GRUPOS = [['Voluntários', ['voluntario']], ['ESO e Extracurriculares', ['eso', 'extracurricular']], ['Estagiários', ['estagiario']]];
  var DOCS = { termo: 'Termo de compromisso', plano: 'Plano de atividades', seguro: 'Seguro', identificacao: 'Documento pessoal', relatorio: 'Relatório', certificado: 'Certificado de curso', outro: 'Outro' };
  var STATUS_DEMANDA = { a_fazer: 'A fazer', fazendo: 'Fazendo', feita: 'Feita, aguardando revisão', revisada: 'Revisada' };
  var SUBABAS = [['pessoas', 'Pessoas'], ['ponto', 'Ponto e frequência'], ['demandas', 'Demandas'], ['documentos', 'Documentos e horas']];
  var estado = { resumo: null, id: null, ficha: null, sub: 'pessoas', pedido: 0, grupo: 0 };
  window.volAbrirGrupo = function (g) { estado.grupo = g; estado.id = null; estado.resumo = null; carregar(); };

  function $(id) { return document.getElementById(id); }
  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto !== undefined && texto !== null) n.textContent = texto;
    return n;
  }
  function botao(texto, aoClicar, classe) {
    var b = el('button', classe || 'reg-botao', texto);
    b.type = 'button';
    b.addEventListener('click', function () { aoClicar(b); });
    return b;
  }
  function aviso(msg, tipo) { if (window.showToast) window.showToast(msg, tipo); }
  function br(d) { return d ? String(d).slice(0, 10).split('-').reverse().join('/') : ''; }
  function horas(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return h + ' h' + (m ? ' ' + String(m).padStart(2, '0') + ' min' : '');
  }
  function hoje() { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' }); }
  function pedir(rota, corpo) {
    var o = corpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : {};
    return fetch(BASE + rota, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok && j.ok !== false; return j; });
    }).catch(function () { return { ok: false, msg: 'Sem conexão com o servidor.' }; });
  }
  function gravar(rota, corpo, b, feito) {
    b.disabled = true;
    pedir(rota, corpo).then(function (j) {
      b.disabled = false;
      if (!j.ok) return aviso(j.msg || 'Não foi possível salvar.', 'erro');
      aviso(feito);
      carregar();
    });
  }
  function campo(form, rotulo, tipo, opcoes) {
    var caixa = el('label', 'fc-campo');
    caixa.appendChild(el('span', null, rotulo));
    var c = el(tipo === 'select' ? 'select' : tipo === 'area' ? 'textarea' : 'input', 'input-modern');
    if (tipo === 'select') (opcoes || []).forEach(function (o) { c.appendChild(new Option(o[1], o[0])); });
    else if (tipo === 'area') c.rows = 2;
    else c.type = tipo;
    caixa.appendChild(c);
    form.appendChild(caixa);
    return c;
  }
  function novoForm(alvo, titulo) {
    var d = el('details', 'fc-novo');
    d.appendChild(el('summary', null, titulo));
    var f = el('div', 'reg-form');
    d.appendChild(f);
    alvo.appendChild(d);
    return f;
  }
  function cartao(alvo, titulo, linhas, atencao) {
    var c = el('div', 'fc-item' + (atencao ? ' fc-atencao' : ''));
    c.appendChild(el('strong', null, titulo));
    linhas.filter(Boolean).forEach(function (t) { c.appendChild(el('span', null, t)); });
    alvo.appendChild(c);
    return c;
  }
  function entrada(rotulo) { var i = el('input', 'input-modern'); i.placeholder = rotulo; i.setAttribute('aria-label', rotulo); return i; }

  function carregar() {
    var n = ++estado.pedido, raiz = $('vol-raiz');
    if (!raiz) return;
    if (!estado.resumo) raiz.replaceChildren(el('p', 'reg-vazio', 'Carregando…'));
    pedir('/vol/resumo').then(function (r) {
      if (n !== estado.pedido) return;
      if (!r.ok) { raiz.replaceChildren(el('p', 'reg-vazio', r.msg || 'Não foi possível carregar.')); return; }
      estado.resumo = r;
      var todos = r.meus.concat(r.equipe).filter(function (v) { return GRUPOS[estado.grupo][1].indexOf(v.tipo) !== -1; });
      if (!todos.some(function (v) { return v.id === estado.id; })) estado.id = todos.length ? todos[0].id : null;
      if (!estado.id) { estado.ficha = null; return desenhar(); }
      pedir('/vol/vinculos/' + estado.id).then(function (f) {
        if (n !== estado.pedido) return;
        estado.ficha = f.ok ? f : null;
        if (!f.ok) aviso(f.msg || 'Não foi possível abrir o vínculo.', 'erro');
        desenhar();
      });
    });
  }

  function desenhar() {
    var raiz = $('vol-raiz'), r = estado.resumo;
    if (!raiz || !r) return;
    var caixa = el('div', 'vol');
    var todos = r.meus.concat(r.equipe).filter(function (v) { return GRUPOS[estado.grupo][1].indexOf(v.tipo) !== -1; });
    var cab = el('div', 'vol-cab');
    var tit = el('div'); tit.append(el('h2', 'vol-titulo', GRUPOS[estado.grupo][0]), el('p', 'reg-nota', todos.length + (todos.length === 1 ? ' pessoa neste grupo' : ' pessoas neste grupo')));
    cab.appendChild(tit);
    if (r.chefia) { var nb = botao('+ Novo vínculo', function () { var d = caixa.querySelector('.vol-cadastro details'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth' }); } }, 'reg-botao reg-principal'); cab.appendChild(nb); }
    caixa.appendChild(cab);
    var abas = el('div', 'fc-abas vol-abas');
    SUBABAS.forEach(function (a) {
      var b = botao(a[1], function () { estado.sub = a[0]; desenhar(); }, 'fc-aba');
      b.setAttribute('aria-pressed', estado.sub === a[0] ? 'true' : 'false');
      abas.appendChild(b);
    });
    caixa.appendChild(abas);
    if (estado.sub === 'pessoas') pessoas(caixa, todos, r);
    else if (!estado.ficha) caixa.appendChild(el('p', 'reg-vazio vol-vazio', 'Ninguém neste grupo ainda. Cadastre o primeiro vínculo.'));
    else ({ ponto: ponto, demandas: demandas, documentos: documentos })[estado.sub](caixa, estado.ficha);
    if (r.chefia) { var cad = el('div', 'vol-cadastro'); cadastro(cad, r); caixa.appendChild(cad); }
    raiz.replaceChildren(caixa);
  }

  function pessoas(alvo, todos, r) {
    if (!todos.length) { alvo.appendChild(el('p', 'reg-vazio vol-vazio', r.chefia ? 'Ninguém neste grupo ainda. Use + Novo vínculo para cadastrar.' : 'Você não tem vínculo neste grupo.')); return; }
    var grade = el('div', 'vol-grade');
    todos.forEach(function (v) {
      var b = botao('', function () { estado.id = v.id; estado.sub = 'ponto'; carregar(); }, 'vol-cartao');
      b.setAttribute('aria-pressed', v.id === estado.id ? 'true' : 'false');
      var foto = el('span', 'vol-foto');
      if (v.pessoa_foto) { var img = el('img'); img.src = v.pessoa_foto; img.alt = ''; foto.appendChild(img); }
      else foto.textContent = (v.pessoa_nome || '?').trim().charAt(0).toUpperCase();
      var info = el('span', 'vol-info');
      info.append(el('strong', null, v.pessoa_nome), el('span', null, TIPOS[v.tipo] + (v.ativo ? ' · ativo' : ' · encerrado')),
        el('span', null, [v.setor_nome, v.supervisor_nome ? 'Supervisor: ' + v.supervisor_nome : ''].filter(Boolean).join(' · ') || 'Setor não informado'),
        el('span', null, br(v.inicio) + (v.fim ? ' a ' + br(v.fim) : ' em diante') + (v.pendencias ? ' · ' + v.pendencias + ' para avaliar' : '')));
      b.append(foto, info); grade.appendChild(b);
    });
    alvo.appendChild(grade);
    if (estado.ficha) fichaResumo(alvo, estado.ficha);
  }
  function fichaResumo(alvo, f) {
    var v = f.vinculo;
    cartao(alvo, v.pessoa_nome + ' · ' + TIPOS[v.tipo], [[v.setor_nome, v.instituicao].filter(Boolean).join(' · '), 'Supervisor: ' + (v.supervisor_nome || 'não indicado')]);
    if (f.chefia && v.ativo) {
      var acoes = el('div', 'fc-acoes');
      acoes.appendChild(botao('Encerrar vínculo', function (b) {
        if (b.dataset.confirma) return gravar('/vol/vinculos/' + v.id + '/encerrar', {}, b, 'Vínculo encerrado.');
        b.dataset.confirma = '1'; b.textContent = 'Clique de novo para encerrar';
      }));
      alvo.appendChild(acoes);
    }
  }

  function ficha(alvo, f) {
    var v = f.vinculo, h = f.horas;
    cartao(alvo, v.pessoa_nome + ' · ' + TIPOS[v.tipo], [
      [v.setor_nome, v.instituicao].filter(Boolean).join(' · '),
      'Supervisor: ' + (v.supervisor_nome || 'não indicado'),
      'Vínculo: ' + br(v.inicio) + (v.fim ? ' a ' + br(v.fim) : ' em diante') + (v.ativo ? '' : ' (encerrado)'),
    ]);
    var numeros = el('div', 'vol-numeros');
    [['Horas aprovadas', horas(h.aprovadas)], ['Aguardando aprovação', horas(h.pendentes)],
      ['Previstas até hoje', h.previstas === null ? 'sem carga semanal' : horas(h.previstas)],
      ['Faltam para concluir', h.faltam === null ? 'sem carga total' : horas(h.faltam)],
      ['Cursos validados', String(h.cursos).replace('.', ',') + ' h']].forEach(function (x) {
      var d = el('div', 'fc-item'); d.append(el('span', 'fc-menor', x[0]), el('strong', null, x[1])); numeros.appendChild(d);
    });
    alvo.appendChild(numeros);
    var acoes = el('div', 'fc-acoes');
    acoes.appendChild(botao('Ficha de frequência em PDF', function () { pdf(f); }));
    if (f.chefia && v.ativo) {
      var encerrar = botao('Encerrar vínculo', function (b) {
        if (b.dataset.confirma) return gravar('/vol/vinculos/' + v.id + '/encerrar', {}, b, 'Vínculo encerrado.');
        b.dataset.confirma = '1'; b.textContent = 'Clique de novo para encerrar';
      });
      acoes.appendChild(encerrar);
    }
    alvo.appendChild(acoes);
    var abas = el('div', 'fc-abas');
    SUBABAS.forEach(function (a) {
      var b = botao(a[1], function () { estado.sub = a[0]; desenhar(); }, 'fc-aba');
      b.setAttribute('aria-pressed', estado.sub === a[0] ? 'true' : 'false');
      abas.appendChild(b);
    });
    alvo.appendChild(abas);
    ({ demandas: demandas, presencas: presencas, documentos: documentos })[estado.sub](alvo, f);
  }

  function ponto(alvo, f) {
    var v = f.vinculo, h = f.horas;
    var relogio = el('div', 'vol-relogio');
    var hora = el('strong', 'vol-hora', new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/Fortaleza', hour: '2-digit', minute: '2-digit' }));
    relogio.append(hora, el('span', 'reg-nota', 'Horário do Recife · ' + v.pessoa_nome));
    if (f.proprio && v.ativo) relogio.appendChild(botao('Bater ponto', function (b) { gravar('/vol/vinculos/' + v.id + '/ponto', {}, b, 'Ponto batido.'); }, 'reg-botao reg-principal vol-bater'));
    alvo.appendChild(relogio);
    alvo.appendChild(el('p', 'reg-nota', 'Perímetro do parque, foto e quem aprova ajuste são decisões do El ainda pendentes: a marcação entra sem localização e fica aguardando aprovação.'));
    var numeros = el('div', 'vol-numeros');
    [['Saldo aprovado', horas(h.aprovadas)], ['Aguardando aprovação', horas(h.pendentes)], ['Previstas até hoje', h.previstas === null ? 'sem carga semanal' : horas(h.previstas)], ['Faltam', h.faltam === null ? 'sem carga total' : horas(h.faltam)]].forEach(function (x) {
      var d = el('div', 'fc-item'); d.append(el('span', 'fc-menor', x[0]), el('strong', null, x[1])); numeros.appendChild(d);
    });
    alvo.appendChild(numeros);
    var hojeStr = hoje(), mes = hojeStr.slice(0, 7);
    alvo.appendChild(el('h3', 'vol-subtitulo', 'Marcações de hoje'));
    var deHoje = (f.marcacoes || []).filter(function (m) { return new Date(m.marcada_em).toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' }) === hojeStr; });
    if (!deHoje.length) alvo.appendChild(el('p', 'reg-vazio', 'Nenhuma marcação hoje.'));
    deHoje.slice().reverse().forEach(function (m) { cartao(alvo, (m.tipo === 'entrada' ? 'Entrada' : 'Saída') + ' · ' + new Date(m.marcada_em).toLocaleTimeString('pt-BR', { timeZone: 'America/Fortaleza', hour: '2-digit', minute: '2-digit' }), []); });
    alvo.appendChild(el('h3', 'vol-subtitulo', 'Espelho do mês'));
    var doMes = f.presencas.filter(function (p) { return p.data.slice(0, 7) === mes; });
    if (!doMes.length) alvo.appendChild(el('p', 'reg-vazio', 'Nenhuma presença neste mês.'));
    doMes.forEach(function (p) {
      var c = cartao(alvo, br(p.data) + ' · ' + p.entrada + ' às ' + p.saida + ' · ' + horas(p.minutos), [p.status, p.atividade, p.motivo ? 'Motivo: ' + p.motivo : ''], p.status === 'recusada');
      if (f.avalia && p.status === 'pendente') {
        var linha = el('div', 'fc-acoes'), motivo = entrada('Motivo da recusa'); linha.appendChild(motivo);
        linha.append(botao('Aprovar', function (b) { gravar('/vol/presencas/' + p.id + '/avaliar', { status: 'aprovada' }, b, 'Horas aprovadas.'); }),
          botao('Recusar', function (b) { gravar('/vol/presencas/' + p.id + '/avaliar', { status: 'recusada', motivo: motivo.value }, b, 'Presença recusada.'); }));
        c.appendChild(linha);
      }
    });
    alvo.appendChild(el('h3', 'vol-subtitulo', 'Ocorrências'));
    (f.ocorrencias || []).forEach(function (o) {
      var c = cartao(alvo, o.tipo + ' · ' + br(o.data) + ' · ' + o.status, [o.justificativa, (o.entrada || '') + (o.saida ? ' às ' + o.saida : ''), o.motivo ? 'Motivo: ' + o.motivo : ''], o.status === 'recusada');
      if (f.avalia && o.status === 'pendente') {
        var linha = el('div', 'fc-acoes'), motivo = entrada('Motivo da recusa'); linha.appendChild(motivo);
        linha.append(botao('Aprovar ocorrência', function (b) { gravar('/vol/ocorrencias/' + o.id + '/avaliar', { status: 'aprovada' }, b, 'Ocorrência aprovada.'); }),
          botao('Recusar', function (b) { gravar('/vol/ocorrencias/' + o.id + '/avaliar', { status: 'recusada', motivo: motivo.value }, b, 'Ocorrência recusada.'); }));
        c.appendChild(linha);
      }
    });
    if (f.proprio || f.avalia) {
      var form = novoForm(alvo, 'Registrar ocorrência ou ajuste');
      var tipo = campo(form, 'Tipo', 'select', [['esquecimento', 'Esquecimento'], ['atraso', 'Atraso'], ['ajuste', 'Ajuste']]);
      var data = campo(form, 'Data', 'date'); data.value = hojeStr;
      var ent = campo(form, 'Entrada corrigida (opcional)', 'time'), sai = campo(form, 'Saída corrigida (opcional)', 'time');
      var just = campo(form, 'Justificativa', 'area');
      form.appendChild(botao('Enviar para aprovação', function (b) {
        gravar('/vol/vinculos/' + v.id + '/ocorrencias', { tipo: tipo.value, data: data.value, entrada: ent.value, saida: sai.value, justificativa: just.value }, b, 'Ocorrência enviada.');
      }, 'reg-botao reg-principal'));
      var form2 = novoForm(alvo, 'Registrar presença manual');
      var d2 = campo(form2, 'Data', 'date'); d2.value = hojeStr;
      var e2 = campo(form2, 'Entrada', 'time'), s2 = campo(form2, 'Saída', 'time'), at = campo(form2, 'O que foi feito', 'area');
      form2.appendChild(botao('Salvar presença', function (b) { gravar('/vol/vinculos/' + v.id + '/presencas', { data: d2.value, entrada: e2.value, saida: s2.value, atividade: at.value }, b, 'Presença registrada.'); }, 'reg-botao reg-principal'));
    }
  }

  function demandas(alvo, f) {
    if (!f.demandas.length) alvo.appendChild(el('p', 'reg-vazio', 'Nenhuma demanda.'));
    f.demandas.forEach(function (d) {
      var atrasada = d.prazo && d.prazo < hoje() && (d.status === 'a_fazer' || d.status === 'fazendo');
      var c = cartao(alvo, d.titulo, [
        STATUS_DEMANDA[d.status] + ' · prioridade ' + d.prioridade.replace('media', 'média') + (d.prazo ? ' · prazo ' + br(d.prazo) : ''),
        d.descricao,
        d.observacao_conclusao ? 'Conclusão: ' + d.observacao_conclusao : '',
        d.retorno ? 'Retorno: ' + d.retorno : '',
      ], atrasada);
      var etapas = (f.etapas || []).filter(function (e) { return e.demanda_id === d.id; });
      if (etapas.length) {
        var feitas = etapas.filter(function (e) { return e.feita; }).length;
        var barra = el('div', 'vol-barra'); var fill = el('span'); fill.style.width = Math.round(feitas * 100 / etapas.length) + '%'; barra.appendChild(fill);
        c.append(barra, el('span', 'fc-menor', feitas + ' de ' + etapas.length + ' etapas'));
        etapas.forEach(function (e) {
          var lab = el('label', 'vol-etapa'); var cb = el('input'); cb.type = 'checkbox'; cb.checked = e.feita;
          cb.addEventListener('change', function () { gravar('/vol/demandas/' + d.id + '/etapas/' + e.id, { feita: cb.checked }, cb, 'Etapa atualizada.'); });
          lab.append(cb, el('span', null, e.titulo)); c.appendChild(lab);
        });
      }
      var hist = (f.historico || []).filter(function (x) { return x.demanda_id === d.id; });
      if (hist.length) { var ul = el('ul', 'vol-historico'); hist.slice(0, 8).forEach(function (x) { ul.appendChild(el('li', null, x.evento + (x.comentario ? ': ' + x.comentario : '') + (x.autor_nome ? ' · ' + x.autor_nome : ''))); }); c.appendChild(ul); }
      var linha = el('div', 'fc-acoes');
      function mudar(rotulo, status, obs, feito) {
        linha.appendChild(botao(rotulo, function (b) { gravar('/vol/demandas/' + d.id + '/status', { status: status, observacao: obs ? obs.value : '' }, b, feito); }));
      }
      if (f.proprio && d.status !== 'revisada' && d.status !== 'feita') {
        var obs = entrada('O que foi feito'); linha.appendChild(obs);
        if (d.status === 'a_fazer') mudar('Comecei', 'fazendo', obs, 'Demanda em andamento.');
        mudar('Concluí', 'feita', obs, 'Enviada para revisão.');
      }
      if (f.avalia && d.status === 'feita') {
        var ret = entrada('Retorno'); linha.appendChild(ret);
        mudar('Aprovar', 'revisada', ret, 'Demanda revisada.');
        mudar('Devolver', 'fazendo', ret, 'Demanda devolvida.');
      }
      if (linha.children.length) c.appendChild(linha);
    });
    if (!f.avalia || !f.vinculo.ativo) return;
    var form = novoForm(alvo, 'Nova demanda');
    var tit = campo(form, 'Título', 'text'), desc = campo(form, 'Descrição', 'area'), prazo = campo(form, 'Prazo (opcional)', 'date');
    var pri = campo(form, 'Prioridade', 'select', [['media', 'Média'], ['alta', 'Alta'], ['baixa', 'Baixa']]);
    var etapasTxt = campo(form, 'Etapas (uma por linha)', 'area');
    form.appendChild(botao('Salvar demanda', function (b) {
      gravar('/vol/vinculos/' + f.vinculo.id + '/demandas', { titulo: tit.value, descricao: desc.value, prazo: prazo.value, prioridade: pri.value, etapas: etapasTxt.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean) }, b, 'Demanda salva.');
    }, 'reg-botao reg-principal'));
  }

  function presencas(alvo, f) {
    if (f.proprio || f.avalia) {
      var form = novoForm(alvo, 'Registrar presença');
      var data = campo(form, 'Data', 'date'); data.value = hoje();
      var ent = campo(form, 'Entrada', 'time'), sai = campo(form, 'Saída', 'time'), ativ = campo(form, 'O que foi feito', 'area');
      if (f.proprio) form.appendChild(el('p', 'reg-nota', 'O registro fica aguardando a aprovação do supervisor.'));
      form.appendChild(botao('Salvar presença', function (b) {
        gravar('/vol/vinculos/' + f.vinculo.id + '/presencas', { data: data.value, entrada: ent.value, saida: sai.value, atividade: ativ.value }, b, 'Presença registrada.');
      }, 'reg-botao reg-principal'));
    }
    if (!f.presencas.length) alvo.appendChild(el('p', 'reg-vazio', 'Nenhuma presença registrada.'));
    f.presencas.forEach(function (p) {
      var c = cartao(alvo, br(p.data) + ' · ' + p.entrada + ' às ' + p.saida + ' · ' + horas(p.minutos), [
        p.status, p.atividade, p.motivo ? 'Motivo: ' + p.motivo : '',
      ], p.status === 'recusada');
      if (!f.avalia || p.status === 'recusada') return;
      var linha = el('div', 'fc-acoes'), motivo = entrada('Motivo da recusa');
      linha.appendChild(motivo);
      if (p.status === 'pendente') linha.appendChild(botao('Aprovar', function (b) { gravar('/vol/presencas/' + p.id + '/avaliar', { status: 'aprovada' }, b, 'Horas aprovadas.'); }));
      linha.appendChild(botao('Recusar', function (b) { gravar('/vol/presencas/' + p.id + '/avaliar', { status: 'recusada', motivo: motivo.value }, b, 'Presença recusada.'); }));
      c.appendChild(linha);
    });
  }

  function abrirArquivo(id, visualizar) {
    pedir('/anexos/' + id + '/baixar').then(function (j) {
      if (!j.ok) return aviso(j.msg || 'Não foi possível abrir o arquivo.', 'erro');
      if (visualizar && window.ArtemisPdf && window.ArtemisPdf.abrir(j.anexo)) return;
      var bin = atob(j.anexo.conteudo_base64), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([bytes], { type: j.anexo.tipo_mime }));
      var a = el('a'); a.href = url; a.download = j.anexo.nome_arquivo; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    });
  }
  function documentos(alvo, f) {
    var numeros = el('div', 'vol-numeros');
    [['Horas aprovadas', horas(f.horas.aprovadas)], ['Cursos validados', String(f.horas.cursos).replace('.', ',') + ' h'], ['Faltam', f.horas.faltam === null ? 'sem carga total' : horas(f.horas.faltam)]].forEach(function (x) {
      var d = el('div', 'fc-item'); d.append(el('span', 'fc-menor', x[0]), el('strong', null, x[1])); numeros.appendChild(d);
    });
    alvo.appendChild(numeros);
    var acoes = el('div', 'fc-acoes');
    acoes.append(botao('Ficha de frequência em PDF', function () { pdf(f); }), botao('Certificado em PDF', function () { certificado(f); }), botao('Declaração de horas em PDF', function () { declaracao(f); }));
    alvo.appendChild(acoes);
    var form = novoForm(alvo, 'Enviar documento');
    var tipo = campo(form, 'Tipo', 'select', Object.keys(DOCS).map(function (k) { return [k, DOCS[k]]; }));
    var tit = campo(form, 'Título', 'text'), val = campo(form, 'Validade (se vencer)', 'date');
    var hs = campo(form, 'Horas do curso', 'number'); hs.min = 1;
    var arq = campo(form, 'Arquivo (PDF, imagem ou texto, até 5 MB)', 'file'); arq.accept = 'image/*,application/pdf,.txt';
    function mostrar() { hs.parentNode.hidden = tipo.value !== 'certificado'; }
    tipo.addEventListener('change', mostrar); mostrar();
    form.appendChild(botao('Enviar', function (b) {
      var a = arq.files[0];
      if (!a) return aviso('Selecione o arquivo.', 'erro');
      if (a.size > 5 * 1024 * 1024) return aviso('Arquivo muito grande (máximo de 5 MB).', 'erro');
      var leitor = new FileReader();
      b.disabled = true;
      leitor.onerror = function () { b.disabled = false; aviso('Não foi possível ler o arquivo.', 'erro'); };
      leitor.onload = function () {
        gravar('/vol/vinculos/' + f.vinculo.id + '/documentos', { tipo: tipo.value, titulo: tit.value, validade: val.value, horas: hs.value, nome_arquivo: a.name, tipo_mime: a.type, conteudo_base64: String(leitor.result).split(',')[1] }, b, 'Documento enviado.');
      };
      leitor.readAsDataURL(a);
    }, 'reg-botao reg-principal'));
    if (!f.documentos.length) alvo.appendChild(el('p', 'reg-vazio', 'Nenhum documento enviado.'));
    f.documentos.forEach(function (d) {
      var vencido = d.validade && d.validade < hoje();
      var c = cartao(alvo, d.titulo, [
        DOCS[d.tipo] + ' · ' + d.status + (d.validade ? ' · validade ' + br(d.validade) + (vencido ? ' (vencido)' : '') : '') + (d.horas ? ' · ' + String(Number(d.horas)).replace('.', ',') + ' h' : ''),
        d.motivo ? 'Motivo: ' + d.motivo : '',
      ], vencido || d.status === 'recusado');
      var linha = el('div', 'fc-acoes');
      if (d.anexo_id && window.ArtemisPdf && window.ArtemisPdf.ehPdf(d)) {
        linha.appendChild(botao('Visualizar', function () { abrirArquivo(d.anexo_id, true); }));
      }
      if (d.anexo_id) linha.appendChild(botao('Baixar', function () { abrirArquivo(d.anexo_id); }));
      if (f.avalia && d.status === 'pendente') {
        var motivo = entrada('Motivo da recusa');
        linha.append(motivo,
          botao('Aceitar', function (b) { gravar('/vol/documentos/' + d.id + '/avaliar', { status: 'aceito' }, b, 'Documento aceito.'); }),
          botao('Recusar', function (b) { gravar('/vol/documentos/' + d.id + '/avaliar', { status: 'recusado', motivo: motivo.value }, b, 'Documento recusado.'); }));
      }
      c.appendChild(linha);
    });
  }

  function cadastro(alvo, r) {
    var form = novoForm(alvo, 'Novo vínculo');
    var lista = function (itens, vazio) { return [['', vazio]].concat(itens.map(function (i) { return [i.id, i.nome]; })); };
    var pessoa = campo(form, 'Pessoa (precisa ter conta no sistema)', 'select', lista(r.pessoas, 'Escolha'));
    var tipo = campo(form, 'Vínculo', 'select', [['voluntario', 'Voluntário'], ['eso', 'ESO (estágio supervisionado obrigatório, não remunerado)'], ['extracurricular', 'Extracurricular (não remunerado)'], ['estagiario', 'Estagiário (remunerado)']]);
    var setor = campo(form, 'Setor', 'select', lista(r.setores, 'Não informado'));
    var sup = campo(form, 'Supervisor', 'select', lista(r.pessoas, 'Não informado'));
    var inst = campo(form, 'Instituição de ensino (ESO, extracurricular e estagiário)', 'text');
    var ini = campo(form, 'Início', 'date'); ini.value = hoje();
    var fim = campo(form, 'Fim (opcional)', 'date');
    var sem = campo(form, 'Horas por semana', 'number'), tot = campo(form, 'Horas totais', 'number');
    form.appendChild(botao('Cadastrar vínculo', function (b) {
      gravar('/vol/vinculos', { usuario_id: pessoa.value, tipo: tipo.value, setor_id: setor.value, supervisor_id: sup.value, instituicao: inst.value, inicio: ini.value, fim: fim.value, horas_semanais: sem.value, horas_totais: tot.value }, b, 'Vínculo cadastrado.');
    }, 'reg-botao reg-principal'));
  }

  function certificado(f) {
    if (!window.jspdf) return aviso('O gerador de PDF não carregou.', 'erro');
    var v = f.vinculo, doc = new window.jspdf.jsPDF({ orientation: 'landscape' });
    doc.setFont('helvetica', 'bold'); doc.setFontSize(24); doc.text('Certificado', 148, 45, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(13);
    doc.text('Parque Estadual Dois Irmãos', 148, 60, { align: 'center' });
    doc.splitTextToSize('Certificamos que ' + v.pessoa_nome + ' cumpriu ' + horas(f.horas.aprovadas) + ' como ' + TIPOS[v.tipo] + (v.setor_nome ? ' no setor ' + v.setor_nome : '') + ', de ' + br(v.inicio) + (v.fim ? ' a ' + br(v.fim) : '') + '.', 230).forEach(function (l, i) { doc.text(l, 148, 85 + i * 8, { align: 'center' }); });
    doc.line(88, 165, 208, 165); doc.setFontSize(11); doc.text('Supervisor', 148, 172, { align: 'center' });
    abrirPdfGerado(doc, 'certificado-' + v.id + '.pdf');
  }
  function abrirPdfGerado(doc, nome) {
    var base64 = doc.output('datauristring').split(',')[1];
    if (window.ArtemisPdf && window.ArtemisPdf.abrirBase64(base64, nome)) return;
    doc.save(nome);
  }
  function declaracao(f) {
    if (!window.jspdf) return aviso('O gerador de PDF não carregou.', 'erro');
    var v = f.vinculo, doc = new window.jspdf.jsPDF();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16);
    doc.text('Declaração de horas', 14, 20);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(12);
    var texto = 'Declaramos que ' + v.pessoa_nome + ' cumpriu '
      + horas(f.horas.aprovadas) + ' aprovadas como ' + TIPOS[v.tipo]
      + (v.setor_nome ? ' no setor ' + v.setor_nome : '')
      + ' do Parque Estadual Dois Irmãos, de ' + br(v.inicio)
      + (v.fim ? ' a ' + br(v.fim) : ' até o momento') + '.'
      + (v.instituicao ? ' Instituição de ensino: ' + v.instituicao + '.' : '')
      + (v.supervisor_nome ? ' Supervisor: ' + v.supervisor_nome + '.' : '');
    doc.splitTextToSize(texto, 180).forEach(function (l, i) { doc.text(l, 14, 36 + i * 7); });
    doc.line(14, 90, 94, 90); doc.setFontSize(11);
    doc.text('Supervisor', 14, 97);
    abrirPdfGerado(doc, 'declaracao-horas-' + v.id + '.pdf');
  }
  function pdf(f) {
    if (!window.jspdf) return aviso('O gerador de PDF não carregou.', 'erro');
    var v = f.vinculo;
    var aprovadas = f.presencas.filter(function (p) { return p.status === 'aprovada'; }).reverse();
    if (!aprovadas.length) return aviso('Ainda não há horas aprovadas.', 'erro');
    var doc = new window.jspdf.jsPDF();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text('Ficha de frequência', 14, 18);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    var y = 26;
    ['Parque Estadual Dois Irmãos', v.pessoa_nome + ' · ' + TIPOS[v.tipo] + (v.instituicao ? ' · ' + v.instituicao : ''),
      'Setor: ' + (v.setor_nome || 'não informado') + '    Supervisor: ' + (v.supervisor_nome || 'não indicado')].forEach(function (t) {
      doc.splitTextToSize(t, 180).forEach(function (l) { doc.text(l, 14, y); y += 5; });
    });
    doc.autoTable({ startY: y + 2, head: [['Data', 'Entrada', 'Saída', 'Horas', 'Atividade']],
      body: aprovadas.map(function (p) { return [br(p.data), p.entrada, p.saida, horas(p.minutos), p.atividade || '']; }),
      styles: { fontSize: 9 }, headStyles: { fillColor: [31, 111, 74] }, columnStyles: { 4: { cellWidth: 90 } } });
    y = doc.lastAutoTable.finalY + 8;
    doc.text('Total de horas aprovadas: ' + horas(f.horas.aprovadas), 14, y);
    if (y > 250) { doc.addPage(); y = 20; }
    y += 24;
    doc.text('______________________________', 14, y); doc.text('______________________________', 120, y);
    doc.text('Voluntário ou estagiário', 14, y + 5); doc.text('Supervisor', 120, y + 5);
    doc.save('frequencia-' + v.id + '.pdf');
  }

  var secao = $('tab-voluntarios');
  if (secao) {
    var estava = false;
    new MutationObserver(function () {
      var ativa = secao.classList.contains('active');
      if (ativa && !estava) { estado.resumo = null; carregar(); }
      estava = ativa;
    }).observe(secao, { attributes: true, attributeFilter: ['class'] });
  }
})();
