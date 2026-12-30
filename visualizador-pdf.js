// Visualizador de PDF embutido da Ártemis: clicar num PDF anexado
// abre dentro do sistema, sem baixar obrigatoriamente; baixar é
// botão separado. O arquivo já veio pela rota autenticada de anexos
// (conteúdo em base64), então o visualizador só monta um Blob local
// e mostra num iframe — nenhuma URL pública sem login é exposta.
// CSP: precisa de frame-src blob: (object-src continua 'none').
// Sem biblioteca nova: quem renderiza é o navegador.
(function () {
  'use strict';

  function ehPdf(anexo) {
    if (!anexo) return false;
    if (/application\/pdf/i.test(anexo.tipo_mime || '')) return true;
    return /\.pdf$/i.test(anexo.nome_arquivo || '');
  }

  function blobDeBase64(base64, tipoMime) {
    var bin = atob(base64 || '');
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: tipoMime || 'application/pdf' });
  }

  var urlAtual = null;
  var voltarFoco = null;

  function fechar() {
    var caixa = document.getElementById('visualizador-pdf');
    if (caixa) caixa.remove();
    if (urlAtual) { URL.revokeObjectURL(urlAtual); urlAtual = null; }
    if (voltarFoco && voltarFoco.isConnected) voltarFoco.focus();
    voltarFoco = null;
  }

  if (typeof document !== 'undefined') document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.getElementById('visualizador-pdf')) {
      e.stopPropagation();
      e.stopImmediatePropagation();
      fechar();
    }
  }, true);

  function estilos() {
    if (document.getElementById('visualizador-pdf-estilos')) return;
    var estilo = document.createElement('style');
    estilo.id = 'visualizador-pdf-estilos';
    estilo.textContent = [
      '#visualizador-pdf{position:fixed;inset:0;z-index:90;background:#000a;display:flex;align-items:center;justify-content:center;padding:16px}',
      '.pdfv-caixa{width:100%;max-width:960px;height:92vh;display:flex;flex-direction:column;background:#fff;color:#1f2421;border-radius:16px;overflow:hidden;box-shadow:0 20px 50px #0006}',
      '.dark .pdfv-caixa{background:#1b1f1d;color:#e8ece9}',
      '.pdfv-topo{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid #8884}',
      '.pdfv-titulo{flex:1;min-width:0;font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.pdfv-botao{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:8px 16px;border:1px solid #8886;border-radius:10px;font-size:14px;font-weight:600;background:transparent;color:inherit;cursor:pointer;text-decoration:none}',
      '.pdfv-botao:hover{border-color:currentColor}',
      '.pdfv-botao:focus-visible{outline:2px solid currentColor;outline-offset:2px}',
      '.pdfv-quadro{flex:1;width:100%;border:0;background:#525659}',
      '@media (max-width:640px){#visualizador-pdf{padding:0}.pdfv-caixa{max-width:none;height:100dvh;border-radius:0}}',
    ].join('\n');
    document.head.appendChild(estilo);
  }

  // anexo: { nome_arquivo, tipo_mime, conteudo_base64 } já buscado
  // com autenticação. Devolve false se não for PDF (quem chama
  // mantém o comportamento atual, baixar).
  function abrir(anexo) {
    if (!ehPdf(anexo) || !anexo.conteudo_base64) return false;
    fechar();
    estilos();
    voltarFoco = document.activeElement;
    urlAtual = URL.createObjectURL(blobDeBase64(anexo.conteudo_base64, 'application/pdf'));

    var fundo = document.createElement('div');
    fundo.id = 'visualizador-pdf';
    var caixa = document.createElement('div');
    caixa.className = 'pdfv-caixa';
    caixa.setAttribute('role', 'dialog');
    caixa.setAttribute('aria-modal', 'true');
    caixa.setAttribute('aria-label', 'Visualizando ' + (anexo.nome_arquivo || 'PDF'));

    var topo = document.createElement('div');
    topo.className = 'pdfv-topo';
    var titulo = document.createElement('span');
    titulo.className = 'pdfv-titulo';
    titulo.textContent = anexo.nome_arquivo || 'Documento PDF';

    var baixar = document.createElement('a');
    baixar.className = 'pdfv-botao';
    baixar.href = urlAtual;
    baixar.download = anexo.nome_arquivo || 'documento.pdf';
    baixar.textContent = 'Baixar';
    baixar.setAttribute('aria-label', 'Baixar ' + (anexo.nome_arquivo || 'PDF'));

    var fecharBotao = document.createElement('button');
    fecharBotao.type = 'button';
    fecharBotao.className = 'pdfv-botao';
    fecharBotao.textContent = 'Fechar';
    fecharBotao.setAttribute('aria-label', 'Fechar visualizador de PDF');
    fecharBotao.addEventListener('click', fechar);

    topo.append(titulo, baixar, fecharBotao);

    var quadro = document.createElement('iframe');
    quadro.className = 'pdfv-quadro';
    quadro.title = 'PDF: ' + (anexo.nome_arquivo || 'documento');
    quadro.src = urlAtual;

    caixa.append(topo, quadro);
    fundo.appendChild(caixa);
    fundo.addEventListener('click', function (e) { if (e.target === fundo) fechar(); });
    document.body.appendChild(fundo);
    fecharBotao.focus();
    return true;
  }

  function abrirBase64(base64, nome) {
    return abrir({ nome_arquivo: nome, tipo_mime: 'application/pdf', conteudo_base64: base64 });
  }

  if (typeof window !== 'undefined') {
    window.ArtemisPdf = { abrir: abrir, abrirBase64: abrirBase64, fechar: fechar, ehPdf: ehPdf };
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ehPdf: ehPdf, blobDeBase64: blobDeBase64 };
  }
})();
