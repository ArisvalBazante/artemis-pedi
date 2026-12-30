// Fotos e anexos, etiquetas com QR e avisos por data do Ártemis PEDI.
(function () {
  'use strict';
  if (window.ARTEMIS_INSTANCIA !== 'pedi') return;

  var BASE = window.ARTEMIS_API || '';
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
  function pedir(rota, corpo, metodo) {
    var o = corpo || metodo ? { method: metodo || 'POST', headers: { 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined } : {};
    return fetch(BASE + rota, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok && j.ok !== false; return j; });
    }).catch(function () { return { ok: false, msg: 'Sem conexão com o servidor.' }; });
  }
  function br(d) { return d ? String(d).slice(0, 10).split('-').reverse().join('/') : ''; }
  function quando(dias) {
    if (dias < 0) return 'atrasado há ' + (-dias) + (dias === -1 ? ' dia' : ' dias');
    if (dias === 0) return 'hoje';
    return 'em ' + dias + (dias === 1 ? ' dia' : ' dias');
  }

  /* ---------- Janela ---------- */
  var voltarFoco = null;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('reg-janela')) { e.stopPropagation(); fechar(); } }, true);
  function fechar() {
    var j = $('reg-janela');
    if (!j) return;
    j.remove();
    if (voltarFoco && voltarFoco.isConnected) voltarFoco.focus();
  }
  function janela(titulo) {
    fechar();
    voltarFoco = document.activeElement;
    var fundo = el('div'); fundo.id = 'reg-janela';
    var caixa = el('div', 'reg-caixa');
    caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-modal', 'true'); caixa.setAttribute('aria-label', titulo);
    var topo = el('div', 'reg-topo');
    var x = botao('Fechar', fechar);
    topo.append(el('h3', null, titulo), x);
    var corpo = el('div', 'reg-corpo');
    caixa.append(topo, corpo);
    fundo.appendChild(caixa);
    fundo.addEventListener('click', function (e) { if (e.target === fundo) fechar(); });
    document.body.appendChild(fundo);
    x.focus();
    return corpo;
  }

  /* ---------- Fotos e anexos ---------- */
  var NOMES = { exame: 'do exame', animal: 'do animal', planta: 'da planta', ocorrencia_trato: 'da ocorrência', ocorrencia_duc: 'da ocorrência', ocorrencia_seg: 'da ocorrência', ordem: 'da ordem de serviço' };
  var CATEGORIAS = { foto: 'Foto', comprovante_origem: 'Comprovante de origem', documento: 'Documento' };
  var LIMITE = 5 * 1024 * 1024;

  function lerBase64(arquivo) {
    return new Promise(function (ok, falha) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1]); };
      r.onerror = falha;
      r.readAsDataURL(arquivo);
    });
  }
  // Foto de celular passa de 5 MB com facilidade: reduz antes de enviar.
  function preparar(arquivo) {
    if (!/^image\/(jpeg|png|webp)$/.test(arquivo.type) || !window.createImageBitmap) return Promise.resolve(arquivo);
    return createImageBitmap(arquivo, { imageOrientation: 'from-image' }).then(function (img) {
      var escala = Math.min(1, 1600 / Math.max(img.width, img.height));
      if (escala === 1 && arquivo.size < 600 * 1024) return arquivo;
      var tela = document.createElement('canvas');
      tela.width = Math.round(img.width * escala); tela.height = Math.round(img.height * escala);
      var ctx = tela.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, tela.width, tela.height);
      ctx.drawImage(img, 0, 0, tela.width, tela.height);
      return new Promise(function (ok) {
        tela.toBlob(function (b) {
          ok(b && b.size < arquivo.size ? new File([b], arquivo.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : arquivo);
        }, 'image/jpeg', 0.82);
      });
    }).catch(function () { return arquivo; });
  }
  function baixar(id) {
    return pedir('/anexos/' + id + '/baixar').then(function (j) {
      if (!j.ok) { aviso(j.msg || 'Erro ao abrir o arquivo.', 'erro'); return null; }
      return j.anexo;
    });
  }
  function abrirFotos(entidade, id, rotulo) {
    var corpo = janela('Fotos e anexos ' + (NOMES[entidade] || '') + (rotulo ? ': ' + rotulo : ''));
    var grade = el('div', 'reg-grade'), form = el('div', 'reg-form');
    corpo.append(grade, form);
    var arquivo = el('input'); arquivo.type = 'file'; arquivo.accept = 'image/*,application/pdf,.txt'; arquivo.multiple = true; arquivo.id = 'reg-arquivo';
    var rot = el('label', null, 'Foto, PDF ou texto, até 5 MB'); rot.htmlFor = 'reg-arquivo';
    var categoria = null;
    form.appendChild(rot);
    if (entidade === 'animal') {
      categoria = el('select', 'input-modern'); categoria.setAttribute('aria-label', 'Tipo do anexo');
      Object.keys(CATEGORIAS).forEach(function (k) { categoria.appendChild(new Option(CATEGORIAS[k], k)); });
      form.appendChild(categoria);
    }
    var enviar = botao('Anexar', function (b) {
      var lista = Array.prototype.slice.call(arquivo.files);
      if (!lista.length) { aviso('Escolha um arquivo.', 'erro'); return; }
      b.disabled = true; b.textContent = 'Enviando…';
      enviarArquivos(entidade, id, lista, categoria ? categoria.value : null).then(function (r) {
        b.disabled = false; b.textContent = 'Anexar'; arquivo.value = '';
        aviso(r.falhas.length ? r.falhas.join(' · ') : 'Anexo salvo!', r.falhas.length ? 'erro' : undefined);
        listar();
      });
    }, 'reg-botao reg-principal');
    form.append(arquivo, enviar);
    function listar() {
      pedir('/anexos?entidade=' + entidade + '&entidade_id=' + id).then(function (j) {
        grade.textContent = '';
        if (!j.ok) { form.hidden = true; grade.appendChild(el('p', 'reg-vazio', j.msg || 'Não foi possível carregar os anexos.')); return; }
        form.hidden = !j.pode_anexar;
        if (!j.anexos.length) grade.appendChild(el('p', 'reg-vazio', 'Nenhum anexo ainda.'));
        j.anexos.forEach(function (a) {
          var item = el('figure', 'reg-item'), quadro = el('div', 'reg-quadro');
          var imagem = /^image\//.test(a.tipo_mime);
          if (imagem) baixar(a.id).then(function (x) {
            if (!x) return;
            var img = el('img'); img.alt = a.nome_arquivo; img.src = 'data:' + x.tipo_mime + ';base64,' + x.conteudo_base64;
            quadro.textContent = ''; quadro.appendChild(img);
          });
          else quadro.appendChild(el('span', null, /pdf/.test(a.tipo_mime) ? 'PDF' : 'Texto'));
          var legenda = el('figcaption', null, (CATEGORIAS[a.categoria] ? CATEGORIAS[a.categoria] + ' · ' : '') + a.nome_arquivo);
          var acoes = el('div', 'reg-acoes');
          if (window.ArtemisPdf && window.ArtemisPdf.ehPdf(a)) {
            acoes.appendChild(botao('Visualizar', function () {
              baixar(a.id).then(function (x) { if (x) window.ArtemisPdf.abrir(x); });
            }));
          }
          acoes.appendChild(botao('Baixar', function () {
            baixar(a.id).then(function (x) {
              if (!x) return;
              var l = document.createElement('a'); l.href = 'data:' + x.tipo_mime + ';base64,' + x.conteudo_base64; l.download = x.nome_arquivo; l.click();
            });
          }));
          acoes.appendChild(botao('Excluir', function () {
            if (!window.confirm('Excluir “' + a.nome_arquivo + '”?')) return;
            pedir('/anexos/' + a.id, null, 'DELETE').then(function (r) { aviso(r.msg || (r.ok ? 'Excluído.' : 'Não foi possível excluir.'), r.ok ? undefined : 'erro'); listar(); });
          }));
          item.append(quadro, legenda, acoes);
          grade.appendChild(item);
        });
      });
    }
    listar();
  }

  // Envia arquivos escolhidos num formulário (criação ou janela de fotos).
  function enviarArquivos(entidade, id, arquivos, categoria) {
    var falhas = [];
    return Array.prototype.slice.call(arquivos || []).reduce(function (fila, a) {
      return fila.then(function () { return preparar(a); }).then(function (f) {
        if (f.size > LIMITE) { falhas.push(a.name + ': maior que 5 MB'); return; }
        return lerBase64(f).then(function (c) {
          return pedir('/anexos', { entidade: entidade, entidade_id: id, nome_arquivo: f.name, tipo_mime: f.type, conteudo_base64: c, categoria: categoria || null });
        }).then(function (j) { if (!j.ok) falhas.push(a.name + ': ' + (j.msg || 'não enviado')); });
      }).catch(function () { falhas.push(a.name + ': não enviado'); });
    }, Promise.resolve()).then(function () { return { ok: !falhas.length, falhas: falhas }; });
  }

  /* ---------- Etiquetas com QR ---------- */
  function enderecoFicha(codigo) { return location.origin + location.pathname + '?ficha=' + encodeURIComponent(codigo); }
  function etiqueta(codigo, titulo, subtitulo) {
    var corpo = janela('Etiqueta com QR');
    if (!window.qrcode) { corpo.appendChild(el('p', 'reg-vazio', 'O gerador de QR não carregou. Recarregue a página.')); return; }
    var qr = window.qrcode(0, 'M'); qr.addData(enderecoFicha(codigo)); qr.make();
    var folha = el('div', 'reg-etiqueta');
    var img = el('img'); img.alt = 'QR de ' + titulo; img.src = qr.createDataURL(8, 16);
    var texto = el('div');
    texto.append(el('strong', null, titulo), el('span', null, subtitulo || ''), el('small', null, 'Parque Estadual Dois Irmãos'));
    folha.append(img, texto);
    corpo.append(folha, el('p', 'reg-nota', 'Quem lê o QR precisa entrar no sistema para ver a ficha. A etiqueta vale para o endereço atual do site.'),
      botao('Imprimir', function () {
        document.body.classList.add('reg-imprimindo');
        window.print();
        setTimeout(function () { document.body.classList.remove('reg-imprimindo'); }, 500);
      }, 'reg-botao reg-principal'));
  }

  /* ---------- Ficha aberta pelo QR ---------- */
  function linha(corpo, nome, valor) {
    if (valor === null || valor === undefined || valor === '') return;
    var p = el('p', 'reg-linha'); p.append(el('b', null, nome), el('span', null, String(valor))); corpo.appendChild(p);
  }
  function abrirFicha(codigo) {
    var m = /^(animal|planta|preventiva|qr|gaiola|trilha)-(.+)$/.exec(codigo || '');
    if (!m) return;
    var tipo = m[1], id = m[2], corpo = janela('Ficha');
    function falha(j) { corpo.textContent = ''; corpo.appendChild(el('p', 'reg-vazio', (j && j.msg) || 'Registro não encontrado ou sem acesso.')); }
    corpo.appendChild(el('p', 'reg-vazio', 'Carregando…'));
    if (tipo === 'animal') pedir('/animais/' + encodeURIComponent(id) + '/historico').then(function (j) {
      var a = j.animal || j.ave;
      if (!j.ok || !a) return falha(j);
      corpo.textContent = '';
      corpo.appendChild(el('h4', null, a.nome || a.especie));
      linha(corpo, 'Espécie', a.especie); linha(corpo, 'Identificação', a.identificacao || a.anilha); linha(corpo, 'Sexo', a.sexo); linha(corpo, 'Situação', a.status);
      corpo.appendChild(botao('Fotos e anexos', function () { abrirFotos('animal', a.id, a.nome); }, 'reg-botao reg-principal'));
    });
    if (tipo === 'planta') pedir('/duc/acervo').then(function (j) {
      var a = (j.acervo || []).filter(function (x) { return String(x.id) === id; })[0];
      if (!a) return falha(j.ok ? null : j);
      corpo.textContent = '';
      corpo.appendChild(el('h4', null, a.nome_popular || a.especie));
      linha(corpo, 'Nº de acesso', a.codigo); linha(corpo, 'Espécie', a.especie); linha(corpo, 'Família', a.familia);
      linha(corpo, 'Procedência', a.procedencia); linha(corpo, 'Origem', a.origem);
      linha(corpo, 'Status', { nativa: 'Nativa', exotica: 'Exótica', ameacada: 'Ameaçada' }[a.status_conservacao]);
      linha(corpo, 'Onde fica', a.localizacao); linha(corpo, 'Coordenadas', a.coordenadas);
      linha(corpo, 'Observação', a.observacao); linha(corpo, 'Estado', a.estado);
      corpo.appendChild(botao('Fotos e anexos', function () { abrirFotos('planta', a.id, a.codigo); }, 'reg-botao reg-principal'));
    });
    if (tipo === 'preventiva') pedir('/manutencao/preventivas').then(function (j) {
      var p = (j.preventivas || []).filter(function (x) { return String(x.id) === id; })[0];
      if (!p) return falha(j.ok ? null : j);
      corpo.textContent = '';
      corpo.appendChild(el('h4', null, p.equipamento || p.titulo));
      linha(corpo, 'Manutenção prevista', p.titulo); linha(corpo, 'Local', p.local); linha(corpo, 'Próxima', br(p.proxima_data));
      var rot = el('label', null, 'O que está acontecendo?'); rot.htmlFor = 'reg-relato';
      var relato = el('textarea', 'input-modern'); relato.id = 'reg-relato'; relato.rows = 3;
      var form = el('div', 'reg-form');
      form.append(rot, relato, botao('Pedir manutenção', function (b) {
        if (!relato.value.trim()) { aviso('Descreva o problema.', 'erro'); return; }
        b.disabled = true;
        pedir('/manutencao/ordens', { tipo: 'corretiva', prioridade: 'media', titulo: (p.equipamento || p.titulo).slice(0, 120), local: p.local || p.equipamento, relato: relato.value.trim() }).then(function (r) {
          if (!r.ok) { b.disabled = false; aviso(r.msg || 'Não foi possível abrir a ordem.', 'erro'); return; }
          aviso('Ordem de serviço aberta.');
          var ordem = r.ordem || {};
          form.textContent = '';
          form.appendChild(el('p', null, 'Ordem de serviço aberta.'));
          if (ordem.id) form.appendChild(botao('Juntar foto', function () { abrirFotos('ordem', ordem.id); }, 'reg-botao reg-principal'));
        });
      }, 'reg-botao reg-principal'));
      corpo.appendChild(form);
    });
    if (tipo === 'gaiola') pedir('/dna/bioterio').then(function (j) {
      var g = (j.gaiolas || []).filter(function (x) { return String(x.id) === id; })[0];
      if (!j.ok || !g) return falha(j.ok ? null : j);
      corpo.textContent = '';
      corpo.appendChild(el('h4', null, 'Gaiola ' + g.codigo));
      linha(corpo, 'Colônia', g.colonia_nome); linha(corpo, 'Local', g.local);
      linha(corpo, 'Ocupação', g.ocupacao + (g.capacidade ? ' de ' + g.capacidade : ''));
      linha(corpo, 'Matrizes', g.matrizes); linha(corpo, 'Filhotes sem desmame', g.filhotes);
      if (g.acima_capacidade) corpo.appendChild(el('p', 'reg-vazio', 'Acima da capacidade cadastrada.'));
    });
    if (tipo === 'trilha') pedir('/duc/trilhas').then(function (j) {
      var t = (j.trilhas || []).filter(function (x) { return String(x.id) === id; })[0];
      if (!t) return falha(j.ok ? null : j);
      corpo.textContent = '';
      corpo.appendChild(el('h4', null, t.nome));
      linha(corpo, 'Situação', t.status); linha(corpo, 'Extensão', t.extensao_km ? t.extensao_km + ' km' : '');
      linha(corpo, 'Onde começa', t.localizacao); linha(corpo, 'Descrição', t.descricao);
      linha(corpo, 'Coordenadas', t.coordenadas);
      if (t.link_mapa && /^https?:/i.test(t.link_mapa)) {
        var a = el('a', 'reg-botao', 'Ver no mapa');
        a.href = t.link_mapa; a.target = '_blank'; a.rel = 'noopener';
        corpo.appendChild(a);
      }
    });
    if (tipo === 'qr') pedir('/comunicacao/qr/' + encodeURIComponent(id)).then(function (j) {
      var q = j.qr || j.ficha;
      if (!j.ok || !q) return falha(j);
      corpo.textContent = '';
      corpo.appendChild(el('h4', null, q.rotulo));
      linha(corpo, 'Código', q.codigo); linha(corpo, 'Tipo', q.tipo_alvo); linha(corpo, 'Local', q.localizacao); linha(corpo, 'Descrição', q.descricao);
    });
  }
  // O endereço do QR chega antes do login: guarda e abre depois de entrar.
  var pendente = new URLSearchParams(location.search).get('ficha');
  if (pendente) {
    var espera = setInterval(function () {
      var u = null;
      try { u = usuarioLogado; } catch (e) {}
      if (!u || !u.id) return;
      clearInterval(espera);
      history.replaceState(null, '', location.pathname + location.hash);
      setTimeout(function () { abrirFicha(pendente); }, 1200);
    }, 500);
  }

  /* ---------- Botões nas listas ---------- */
  function atributo(v) { return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function htmlFotos(entidade, id, rotulo) {
    return '<button type="button" class="reg-botao" data-reg="fotos" data-entidade="' + entidade + '" data-id="' + Number(id) + '" data-titulo="' + atributo(rotulo) + '" aria-label="Fotos e anexos' + (rotulo ? ' de ' + atributo(rotulo) : '') + '">Fotos</button>';
  }
  function htmlEtiqueta(codigo, titulo, subtitulo) {
    return '<button type="button" class="reg-botao" data-reg="qr" data-codigo="' + atributo(codigo) + '" data-titulo="' + atributo(titulo) + '" data-sub="' + atributo(subtitulo) + '" aria-label="Etiqueta com QR de ' + atributo(titulo) + '">QR</button>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-reg]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var d = b.dataset;
    if (d.reg === 'fotos') abrirFotos(d.entidade, Number(d.id), d.titulo);
    else etiqueta(d.codigo, d.titulo, d.sub);
  });

  /* ---------- Avisos por data: coletas de água e CA ---------- */
  function cartaoNa(id, depoisDe, titulo) {
    var c = $(id);
    if (!c) {
      var ref = $(depoisDe);
      if (!ref) return null;
      c = el('section', 'reg-cartao'); c.id = id;
      ref.parentNode.insertBefore(c, ref.nextSibling);
    }
    c.textContent = '';
    c.appendChild(el('h4', null, titulo));
    return c;
  }
  function campo(tipo, nome) {
    var i = el(tipo === 'select' ? 'select' : 'input', 'input-modern');
    if (tipo !== 'select') { i.type = tipo; i.placeholder = nome; }
    i.setAttribute('aria-label', nome);
    return i;
  }
  function campoRotulado(tipo, nome) {
    var l = el('label', 'reg-campo-rotulado', nome);
    var i = campo(tipo, nome);
    l.appendChild(i);
    l.controle = i;
    return l;
  }
  function desenharColetas() {
    Promise.all([pedir('/saneamento/coletas'), pedir('/recintos')]).then(function (r) {
      var j = r[0];
      var c = cartaoNa('reg-coletas', 'saneamento-alertas', 'Calendário de coletas');
      if (!c) return;
      if (!j.ok) { c.remove(); return; }
      if (!j.coletas.length) c.appendChild(el('p', 'reg-vazio', 'Nenhum ponto programado. Informe de quantos em quantos dias cada ponto deve ser coletado.'));
      j.coletas.forEach(function (p) {
        var l = el('div', 'reg-prazo' + (p.dias <= 0 ? ' vencido' : ''));
        var t = el('span'); t.append(el('b', null, p.recinto_nome + ', ' + p.ponto_coleta),
          el('small', null, 'a cada ' + p.frequencia_dias + (p.frequencia_dias === 1 ? ' dia' : ' dias') + ' · ' + (p.ultima ? 'última em ' + br(p.ultima) : 'ainda sem medição')));
        l.append(t, el('strong', null, br(p.proxima) + ' · ' + quando(p.dias)));
        if (j.pode_registrar) l.appendChild(botao('Encerrar', function () {
          if (window.confirm('Encerrar a programação deste ponto?')) pedir('/saneamento/coletas/' + p.id + '/inativar', {}).then(desenharColetas);
        }));
        c.appendChild(l);
      });
      if (!j.pode_registrar) return;
      var rotSel = campoRotulado('select', 'Recinto'), sel = rotSel.controle;
      sel.appendChild(new Option('Escolha o recinto', ''));
      (r[1].recintos || r[1].dados || []).forEach(function (x) { sel.appendChild(new Option(x.nome, x.id)); });
      var rotPonto = campoRotulado('text', 'Ponto de coleta'), ponto = rotPonto.controle;
      var rotFreq = campoRotulado('number', 'A cada quantos dias'), freq = rotFreq.controle;
      freq.min = 1; freq.max = 365;
      var erroColeta = el('p', 'reg-erro-campo'); erroColeta.hidden = true;
      erroColeta.setAttribute('role', 'alert');
      var form = el('div', 'reg-linha-form');
      form.append(rotSel, rotPonto, rotFreq, botao('Programar coleta', function (b) {
        erroColeta.hidden = true;
        if (!sel.value || !ponto.value.trim() || !(Number(freq.value) >= 1 && Number(freq.value) <= 365)) {
          erroColeta.textContent = 'Programar coleta: escolha o recinto, informe o ponto e uma frequência de 1 a 365 dias.';
          erroColeta.hidden = false;
          (!sel.value ? sel : !ponto.value.trim() ? ponto : freq).focus();
          return;
        }
        b.disabled = true;
        pedir('/saneamento/coletas', { recinto_id: Number(sel.value), ponto_coleta: ponto.value, frequencia_dias: Number(freq.value) }).then(function (x) {
          b.disabled = false;
          if (!x.ok) {
            erroColeta.textContent = 'Programar coleta: ' + (x.msg || 'não foi possível programar.');
            erroColeta.hidden = false;
            return;
          }
          desenharColetas();
        });
      }, 'reg-botao reg-principal'), erroColeta);
      c.appendChild(form);
    });
  }
  function desenharCa() {
    pedir('/seguranca/epi/itens').then(function (j) {
      var c = cartaoNa('reg-ca', 'lista-epi-seguranca', 'Validade do CA');
      if (!c) return;
      if (!j.ok) { c.remove(); return; }
      var ativos = (j.itens || []).filter(function (i) { return i.ativo; });
      if (!ativos.length) c.appendChild(el('p', 'reg-vazio', 'Cadastre um EPI para acompanhar o CA.'));
      var hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' });
      ativos.forEach(function (i) {
        var l = el('div', 'reg-prazo' + (i.ca_validade && i.ca_validade < hoje ? ' vencido' : ''));
        var t = el('span'); t.append(el('b', null, i.nome), el('small', null, i.ca ? 'CA ' + i.ca : 'sem número de CA'));
        l.appendChild(t);
        if (j.pode_operar) {
          var d = campo('date', 'Validade do CA de ' + i.nome); d.value = i.ca_validade || '';
          d.addEventListener('change', function () {
            pedir('/seguranca/epi/itens/' + i.id, { ca_validade: d.value || null }, 'PUT').then(function (x) {
              if (!x.ok) { aviso(x.msg || 'Não foi possível salvar.', 'erro'); return; }
              aviso('Validade salva.'); window.carregarSeguranca();
            });
          });
          l.appendChild(d);
        } else l.appendChild(el('strong', null, i.ca_validade ? br(i.ca_validade) : 'sem data'));
        c.appendChild(l);
      });
    });
  }
  function depoisDe(nome, fn) {
    var original = window[nome];
    if (!original) return;
    window[nome] = function () {
      var eu = this, args = arguments;
      return Promise.resolve(original.apply(eu, args)).then(function (r) { fn(); return r; });
    };
  }
  depoisDe('carregarSaneamento', desenharColetas);
  depoisDe('carregarSeguranca', desenharCa);

  window.ArtemisRegistros = { fotos: abrirFotos, etiqueta: etiqueta, ficha: abrirFicha, htmlFotos: htmlFotos, htmlEtiqueta: htmlEtiqueta, enviarArquivos: enviarArquivos, br: br, quando: quando };
})();
