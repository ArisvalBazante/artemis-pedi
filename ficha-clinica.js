// Ficha clínica do animal (Ártemis PEDI): receituário, exames e anestesia,
// bem-estar, parentesco e linha do tempo.
(function () {
  'use strict';
  if (window.ARTEMIS_INSTANCIA !== 'pedi') return;

  var BASE = window.ARTEMIS_API || '';
  var ABAS = [['linha', 'Linha do tempo'], ['receitas', 'Receituário'], ['exames', 'Exames e anestesia'], ['bem', 'Bem-estar'], ['parentes', 'Parentesco']];
  var DOMINIOS = [['nutricao', 'Nutrição'], ['ambiente', 'Ambiente'], ['saude', 'Saúde física'], ['comportamento', 'Comportamento'], ['estado_mental', 'Estado mental']];
  var VIAS = ['Oral', 'Intramuscular', 'Subcutânea', 'Intravenosa', 'Tópica', 'Oftálmica', 'Inalatória', 'Outra'];
  var atual = { id: null, aba: 'linha', ficha: null };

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
  function perfil() { try { return usuarioLogado.perfil; } catch (e) { return ''; } }
  function podeVer() { return ['adm', 'supervisao', 'veterinaria'].indexOf(perfil()) >= 0; }
  function pedir(rota, corpo) {
    var o = corpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : {};
    return fetch(BASE + rota, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok && j.ok !== false; return j; });
    }).catch(function () { return { ok: false, msg: 'Sem conexão com o servidor.' }; });
  }

  // Envia e, dando certo, recarrega a ficha. O botão trava para não duplicar.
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
  function vazio(alvo, texto) { alvo.appendChild(el('p', 'reg-vazio', texto)); }

  /* ---------- Janela ---------- */
  function fechar() { var j = document.getElementById('reg-janela'); if (j) j.remove(); }
  function abrir(id) {
    fechar();
    atual = { id: id, aba: 'linha', ficha: null };
    var fundo = el('div'); fundo.id = 'reg-janela';
    var caixa = el('div', 'reg-caixa fc-caixa'); caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-modal', 'true'); caixa.setAttribute('aria-label', 'Ficha clínica');
    var topo = el('div', 'reg-topo');
    var titulo = el('h3', null, 'Ficha clínica'); titulo.id = 'fc-titulo';
    var x = botao('Fechar', fechar);
    topo.append(titulo, x);
    var abas = el('div', 'fc-abas'); abas.id = 'fc-abas';
    var corpo = el('div', 'reg-corpo'); corpo.id = 'fc-corpo';
    corpo.appendChild(el('p', 'reg-vazio', 'Carregando…'));
    caixa.append(topo, abas, corpo);
    fundo.appendChild(caixa);
    document.body.appendChild(fundo);
    x.focus();
    carregar();
  }
  function carregar() {
    var id = atual.id;
    pedir('/vet/animais/' + id + '/ficha').then(function (j) {
      var corpo = document.getElementById('fc-corpo');
      if (!corpo || id !== atual.id) return;
      if (!j.ok) { corpo.replaceChildren(el('p', 'reg-vazio', j.msg || 'Não foi possível abrir a ficha.')); return; }
      atual.ficha = j;
      desenhar();
    });
  }
  function desenhar() {
    var f = atual.ficha, abas = document.getElementById('fc-abas'), corpo = document.getElementById('fc-corpo');
    if (!f || !abas || !corpo) return;
    document.getElementById('fc-titulo').textContent = 'Ficha clínica: ' + (f.animal.nome || f.animal.especie || 'animal');
    abas.replaceChildren();
    ABAS.forEach(function (a) {
      var b = botao(a[1], function () { atual.aba = a[0]; desenhar(); }, 'fc-aba');
      b.setAttribute('aria-pressed', atual.aba === a[0] ? 'true' : 'false');
      abas.appendChild(b);
    });
    var rolagem = corpo.scrollTop;
    corpo.replaceChildren();
    ({ linha: linhaDoTempo, receitas: receituario, exames: exames, bem: bemEstar, parentes: parentesco })[atual.aba](corpo, f);
    corpo.scrollTop = rolagem;
  }

  /* ---------- Linha do tempo ---------- */
  function linhaDoTempo(alvo, f) {
    if (!f.linha_do_tempo.length) return vazio(alvo, 'Nada registrado ainda. Consultas, receitas, exames e mudanças de recinto aparecem aqui.');
    var lista = el('ol', 'fc-linha');
    f.linha_do_tempo.forEach(function (e) {
      var li = el('li');
      li.append(el('time', null, br(e.data)), el('strong', null, e.titulo));
      if (e.detalhe) li.appendChild(el('span', null, e.detalhe));
      lista.appendChild(li);
    });
    alvo.appendChild(lista);
  }

  /* ---------- Receituário ---------- */
  function receituario(alvo, f) {
    var id = f.animal.id, hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' });
    var ativas = f.prescricoes.filter(function (p) { return p.status === 'ativa'; });
    if (!f.prescricoes.length) vazio(alvo, 'Nenhuma prescrição para este animal.');
    if (ativas.length) alvo.appendChild(botao('Receituário em PDF', function () { pdf(f, ativas); }));
    f.prescricoes.forEach(function (p) {
      var atrasada = p.status === 'ativa' && p.proxima && p.proxima <= hoje;
      var c = cartao(alvo, p.medicamento + (p.status === 'encerrada' ? ' (encerrada)' : ''), [
        [p.dose, p.via, p.frequencia].filter(Boolean).join(' · '),
        'Início ' + br(p.inicio) + (p.fim ? ', fim ' + br(p.fim) : ''),
        p.proxima ? 'Próxima aplicação: ' + br(p.proxima) : '',
        p.orientacoes,
        p.motivo_encerramento ? 'Encerrada: ' + p.motivo_encerramento : '',
      ], atrasada);
      p.aplicacoes.slice(0, 3).forEach(function (a) {
        c.appendChild(el('span', 'fc-menor', br(a.data) + ': ' + (a.aplicada ? 'aplicada' : 'não aplicada') + (a.observacao ? ' (' + a.observacao + ')' : '')));
      });
      if (p.status !== 'ativa' || !f.pode_prescrever) return;
      var linha = el('div', 'fc-acoes');
      var obs = el('input', 'input-modern'); obs.placeholder = 'Observação ou motivo'; obs.setAttribute('aria-label', 'Observação ou motivo de ' + p.medicamento);
      linha.append(obs,
        botao('Aplicada hoje', function (b) { gravar('/vet/prescricoes/' + p.id + '/aplicacoes', { aplicada: true, observacao: obs.value }, b, 'Aplicação registrada.'); }),
        botao('Não aplicada', function (b) { gravar('/vet/prescricoes/' + p.id + '/aplicacoes', { aplicada: false, observacao: obs.value }, b, 'Registro salvo.'); }),
        botao('Encerrar', function (b) { gravar('/vet/prescricoes/' + p.id + '/encerrar', { motivo: obs.value }, b, 'Prescrição encerrada.'); }));
      c.appendChild(linha);
    });
    if (!f.pode_prescrever) return;
    var form = novoForm(alvo, 'Nova prescrição');
    var med = campo(form, 'Medicamento', 'text'), dose = campo(form, 'Dose (como deve ser aplicada)', 'text');
    var via = campo(form, 'Via', 'select', [['', 'Escolha']].concat(VIAS.map(function (v) { return [v, v]; })));
    var freq = campo(form, 'Frequência (ex.: a cada 12 horas)', 'text');
    var intervalo = campo(form, 'Avisar a cada quantos dias (opcional)', 'number'); intervalo.min = 1; intervalo.max = 365;
    var ini = campo(form, 'Início', 'date'); ini.value = hoje;
    var fim = campo(form, 'Fim (opcional)', 'date');
    var ori = campo(form, 'Orientações', 'area');
    form.appendChild(botao('Salvar prescrição', function (b) {
      gravar('/vet/animais/' + id + '/prescricoes', { medicamento: med.value, dose: dose.value, via: via.value, frequencia: freq.value, intervalo_dias: intervalo.value, inicio: ini.value, fim: fim.value, orientacoes: ori.value }, b, 'Prescrição salva.');
    }, 'reg-botao reg-principal'));
  }
  function pdf(f, ativas) {
    if (!window.jspdf) return aviso('O gerador de PDF não carregou.', 'erro');
    var doc = new window.jspdf.jsPDF(), y = 20;
    function escrever(t, tamanho, negrito) {
      doc.setFont('helvetica', negrito ? 'bold' : 'normal'); doc.setFontSize(tamanho || 11);
      doc.splitTextToSize(String(t), 170).forEach(function (l) {
        if (y > 275) { doc.addPage(); y = 20; }
        doc.text(l, 20, y); y += (tamanho || 11) * 0.5;
      });
    }
    escrever('Receituário veterinário', 18, true);
    escrever('Parque Estadual Dois Irmãos', 11); y += 4;
    escrever('Paciente: ' + [f.animal.nome, f.animal.especie, f.animal.identificacao].filter(Boolean).join(' · '), 12, true); y += 4;
    ativas.forEach(function (p, i) {
      escrever((i + 1) + '. ' + p.medicamento, 12, true);
      escrever('Dose: ' + p.dose);
      if (p.via) escrever('Via: ' + p.via);
      if (p.frequencia) escrever('Frequência: ' + p.frequencia);
      escrever('Início: ' + br(p.inicio) + (p.fim ? '   Fim: ' + br(p.fim) : ''));
      if (p.orientacoes) escrever('Orientações: ' + p.orientacoes);
      y += 4;
    });
    if (y > 250) { doc.addPage(); y = 20; }
    y += 16;
    escrever('______________________________________');
    escrever('Médico(a) veterinário(a) e CRMV');
    escrever('Emitido em ' + new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Fortaleza' }), 9);
    window.open(doc.output('bloburl'), '_blank');
  }

  /* ---------- Exames e anestesia ---------- */
  function exames(alvo, f) {
    var id = f.animal.id;
    if (!f.exames.length) vazio(alvo, 'Nenhum exame ou anestesia registrado.');
    f.exames.forEach(function (e) {
      var c = cartao(alvo, (e.tipo === 'anestesia' ? 'Anestesia: ' : 'Exame: ') + e.nome, [
        br(e.data) + ' · ' + e.status + (e.responsavel ? ' · ' + e.responsavel : ''),
        e.protocolo_anestesico ? 'Protocolo: ' + e.protocolo_anestesico : '',
        e.recuperacao ? 'Recuperação: ' + e.recuperacao : '',
        e.resultado ? 'Resultado: ' + e.resultado : '',
      ]);
      var linha = el('div', 'fc-acoes');
      if (window.ArtemisRegistros) linha.insertAdjacentHTML('beforeend', ArtemisRegistros.htmlFotos('exame', e.id, e.nome).replace('>Fotos<', '>Laudo e fotos<'));
      if (e.status === 'solicitado' && f.pode_prescrever) {
        var res = el('input', 'input-modern'); res.placeholder = 'Resultado ou motivo'; res.setAttribute('aria-label', 'Resultado de ' + e.nome);
        linha.append(res,
          botao('Registrar resultado', function (b) { gravar('/vet/exames/' + e.id + '/resultado', { resultado: res.value }, b, 'Resultado salvo.'); }),
          botao('Cancelar exame', function (b) { gravar('/vet/exames/' + e.id + '/resultado', { status: 'cancelado', resultado: res.value }, b, 'Exame cancelado.'); }));
      }
      c.appendChild(linha);
    });
    if (!f.pode_prescrever) return;
    var form = novoForm(alvo, 'Novo exame ou anestesia');
    var tipo = campo(form, 'Tipo', 'select', [['exame', 'Exame'], ['anestesia', 'Anestesia']]);
    var nome = campo(form, 'Nome ou procedimento', 'text');
    var data = campo(form, 'Data', 'date'); data.value = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' });
    var status = campo(form, 'Situação', 'select', [['solicitado', 'Solicitado'], ['realizado', 'Realizado']]);
    var resp = campo(form, 'Responsável', 'text');
    var prot = campo(form, 'Protocolo anestésico (fármacos e doses usadas)', 'area');
    var rec = campo(form, 'Indução e recuperação', 'area');
    var resu = campo(form, 'Resultado', 'area');
    function mostrar() { prot.parentNode.hidden = rec.parentNode.hidden = tipo.value !== 'anestesia'; }
    tipo.addEventListener('change', mostrar); mostrar();
    form.appendChild(botao('Salvar', function (b) {
      gravar('/vet/animais/' + id + '/exames', { tipo: tipo.value, nome: nome.value, data: data.value, status: status.value, responsavel: resp.value, protocolo_anestesico: prot.value, recuperacao: rec.value, resultado: resu.value }, b, 'Registro salvo.');
    }, 'reg-botao reg-principal'));
  }

  /* ---------- Bem-estar (cinco domínios) ---------- */
  function bemEstar(alvo, f) {
    alvo.appendChild(el('p', 'reg-nota', 'Modelo dos cinco domínios, com notas de 1 (muito ruim) a 5 (muito bom).'));
    if (!f.bem_estar.length) vazio(alvo, 'Nenhuma avaliação ainda.');
    f.bem_estar.forEach(function (a) {
      var media = DOMINIOS.reduce(function (s, d) { return s + a[d[0]]; }, 0) / DOMINIOS.length;
      var baixa = DOMINIOS.some(function (d) { return a[d[0]] <= 2; });
      cartao(alvo, br(a.data) + ' · média ' + media.toFixed(1).replace('.', ','), [
        DOMINIOS.map(function (d) { return d[1] + ' ' + a[d[0]]; }).join(' · '), a.observacao,
      ], baixa);
    });
    var form = novoForm(alvo, 'Nova avaliação');
    var notas = DOMINIOS.map(function (d) { return campo(form, d[1], 'select', [['', 'Nota'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']]); });
    var obs = campo(form, 'Observação', 'area');
    form.appendChild(botao('Salvar avaliação', function (b) {
      var corpo = { observacao: obs.value };
      DOMINIOS.forEach(function (d, i) { corpo[d[0]] = notas[i].value; });
      gravar('/vet/animais/' + f.animal.id + '/bem-estar', corpo, b, 'Avaliação salva.');
    }, 'reg-botao reg-principal'));
  }

  /* ---------- Parentesco ---------- */
  function parentesco(alvo, f) {
    var p = f.parentesco;
    function nome(a) { return a ? [a.nome, a.especie].filter(Boolean).join(' · ') : 'Não informado'; }
    var arvore = el('div', 'fc-arvore');
    cartao(arvore, 'Pai', [nome(p.pai)]);
    cartao(arvore, 'Mãe', [nome(p.mae)]);
    alvo.appendChild(arvore);
    cartao(alvo, 'Filhotes registrados (' + p.filhotes.length + ')', p.filhotes.length ? p.filhotes.map(nome) : ['Nenhum']);
    var form = novoForm(alvo, 'Informar pai e mãe');
    var pai = campo(form, 'Pai', 'select', [['', 'Não informado']]);
    var mae = campo(form, 'Mãe', 'select', [['', 'Não informado']]);
    var salvar = botao('Salvar parentesco', function (b) {
      gravar('/vet/animais/' + f.animal.id + '/parentesco', { pai_id: pai.value, mae_id: mae.value }, b, 'Parentesco salvo.');
    }, 'reg-botao reg-principal');
    salvar.disabled = true;
    form.appendChild(salvar);
    pedir('/animais').then(function (j) {
      if (!j.ok) return aviso(j.msg || 'Não foi possível listar os animais.', 'erro');
      (j.animais || j.aves || []).filter(function (a) { return a.id !== f.animal.id; }).forEach(function (a) {
        var t = [a.nome, a.especie, a.anilha || a.identificacao].filter(Boolean).join(' · ');
        pai.appendChild(new Option(t, a.id)); mae.appendChild(new Option(t, a.id));
      });
      pai.value = f.animal.pai_id || ''; mae.value = f.animal.mae_id || '';
      salvar.disabled = false;
    });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ficha-clinica]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    abrir(Number(b.getAttribute('data-ficha-clinica')));
  });
  window.ArtemisFichaClinica = {
    abrir: abrir,
    botao: function (id) { return podeVer() ? '<button type="button" class="reg-botao" data-ficha-clinica="' + Number(id) + '">Ficha clínica</button>' : ''; },
  };
})();
