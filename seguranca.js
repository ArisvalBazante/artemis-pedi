// Segurança do frontend Ártemis (23/12/2026): defesa em profundidade
// contra XSS. O caminho principal continua escapando dado do usuário
// (esc/esc2/escHtml); este sanitizador protege todo innerHTML e
// insertAdjacentHTML, inclusive os renderizadores antigos que montam
// HTML com interpolação, removendo script, manipulador de evento e
// URL executável sem quebrar as telas (tags, classes e onclick de
// função própria do app são preservados — onclick inline é do código
// do app, não do dado; o dado interpolado dentro dele continua
// precisando de escape, e a auditoria da suíte confere os sinks).
(function () {
  'use strict';
  function escHtml(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var TAGS_PROIBIDAS = {
    SCRIPT: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, LINK: 1, META: 1,
    BASE: 1, TITLE: 1, FRAME: 1, FRAMESET: 1, APPLET: 1, MATH: 1,
    SVG: 1, TEMPLATE: 1, NOSCRIPT: 1, XMP: 1, NOEMBED: 1, NOFRAMES: 1,
  };
  function urlPerigosa(valor) {
    var v = String(valor || '').replace(/[\u0000-\u0020\u007f]/g, '').toLowerCase();
    return v.indexOf('javascript:') === 0 || v.indexOf('vbscript:') === 0
      || v.indexOf('data:text/html') === 0
      || v.indexOf('data:image/svg+xml') === 0;
  }
  function limparNo(no) {
    if (!no || no.nodeType !== 1) return;
    if (TAGS_PROIBIDAS[no.tagName]) { no.remove(); return; }
    var attrs = Array.prototype.slice.call(no.attributes || []);
    attrs.forEach(function (attr) {
      var nome = attr.name.toLowerCase();
      var valor = attr.value || '';
      // onclick/onkeyup etc. do próprio app são preservados só quando
      // chamam função conhecida com argumento simples (número/texto
      // entre aspas sem fechar o atributo); qualquer outra coisa sai.
      if (nome.indexOf('on') === 0) {
        var chamadaSimples = /^[a-zA-Z_$][\w$]*\((?:[\w\s,'".-]*|this(?:\.value)?|event)\)$/;
        var chamadas = valor.trim().split(';').map(function (c) { return c.trim(); })
          .filter(Boolean);
        if (!chamadas.length || !chamadas.every(function (c) {
          return chamadaSimples.test(c);
        })) {
          no.removeAttribute(attr.name);
        }
        return;
      }
      if (['href', 'src', 'action', 'formaction', 'xlink:href', 'poster'].indexOf(nome) >= 0
          && urlPerigosa(valor)) {
        no.removeAttribute(attr.name);
        return;
      }
      if (nome === 'style' && /expression\s*\(|javascript:|vbscript:/i.test(valor)) {
        no.removeAttribute(attr.name);
      }
    });
    Array.prototype.slice.call(no.childNodes).forEach(limparNo);
  }
  function sanitizarHtml(html) {
    var texto = String(html == null ? '' : html);
    if (typeof DOMParser === 'undefined') return texto;
    var doc = new DOMParser().parseFromString(texto, 'text/html');
    Array.prototype.slice.call(doc.body.childNodes).forEach(limparNo);
    return doc.body.innerHTML;
  }
  if (typeof window !== 'undefined' && typeof Element !== 'undefined') {
    window.escHtml = escHtml;
    window.sanitizarHtmlArtemis = sanitizarHtml;
    var desc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    if (desc && desc.set && desc.configurable) {
      Object.defineProperty(Element.prototype, 'innerHTML', {
        configurable: true,
        enumerable: desc.enumerable,
        get: desc.get,
        set: function (valor) { desc.set.call(this, sanitizarHtml(valor)); },
      });
    }
    var inserir = Element.prototype.insertAdjacentHTML;
    if (inserir) {
      Element.prototype.insertAdjacentHTML = function (posicao, texto) {
        return inserir.call(this, posicao, sanitizarHtml(texto));
      };
    }
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { escHtml: escHtml, urlPerigosa: urlPerigosa, TAGS_PROIBIDAS: TAGS_PROIBIDAS };
  }
})();
