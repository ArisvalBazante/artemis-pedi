// Login novo do parque (v49, protótipo Login_Artemis_colorido__3 do
// Claude, aprovado pelo El): só apresentação. Campos, envio, sessão,
// Criar conta, espera e recuperação continuam nos fluxos reais que já
// existiam. Na Silvestre este arquivo não faz nada: a identidade dela
// fica como está. Ártemis é o nome do sistema; o site é do parque,
// então o login do PEDI usa o visual do parque, não o cervo.
(function () {
  if (window.ARTEMIS_INSTANCIA !== 'pedi') return;

  var titulo = document.getElementById('login-titulo');
  var subtitulo = document.getElementById('login-subtitulo');
  var formLogin = document.getElementById('form-login');
  var formRec = document.getElementById('form-recuperacao');
  if (!titulo || !formLogin) return;

  // Títulos do protótipo, trocando conforme a tela aberta. O cadastro
  // (acessos-pedi.js) entra depois; o observador cobre os três forms.
  function ajustarTitulo() {
    var cadastro = document.getElementById('form-cadastro');
    if (cadastro && !cadastro.classList.contains('hidden')) {
      titulo.textContent = 'Primeiro acesso';
      if (subtitulo) subtitulo.textContent = 'Preencha seus dados. O administrador libera os acessos.';
    } else if (formRec && !formRec.classList.contains('hidden')) {
      titulo.textContent = 'Recuperar senha';
      if (subtitulo) subtitulo.textContent = 'Informe seu e-mail para receber o link.';
    } else {
      titulo.textContent = 'Boas-vindas';
      if (subtitulo) subtitulo.textContent = 'Entre no Ártemis PEDI com a sua conta.';
    }
  }
  ajustarTitulo();
  var observador = new MutationObserver(ajustarTitulo);
  [formLogin, formRec].forEach(function (f) {
    if (f) observador.observe(f, { attributes: true, attributeFilter: ['class'] });
  });
  // O form de cadastro nasce depois (DOMContentLoaded do acessos-pedi).
  var esperaCadastro = new MutationObserver(function () {
    var cadastro = document.getElementById('form-cadastro');
    if (cadastro) {
      observador.observe(cadastro, { attributes: true, attributeFilter: ['class'] });
      esperaCadastro.disconnect();
      ajustarTitulo();
    }
  });
  esperaCadastro.observe(formLogin.parentNode, { childList: true });

  // Lembrar de mim do protótipo, com efeito real no backend: marcado
  // mantém a sessão persistente atual (12h); desmarcado usa cookie de
  // sessão do navegador e token curto. Só aparece no PEDI.
  var lembrar = document.querySelector('.login-lembrar');
  if (lembrar) lembrar.classList.remove('hidden');

  // Mostrar/ocultar senha: só troca o tipo do campo, sem tocar no valor.
  var olho = document.getElementById('btn-mostrar-senha');
  var senha = document.getElementById('login_senha');
  if (olho && senha) {
    olho.classList.remove('hidden');
    olho.addEventListener('click', function () {
      var mostrar = senha.type === 'password';
      senha.type = mostrar ? 'text' : 'password';
      olho.textContent = mostrar ? 'Ocultar' : 'Mostrar';
      olho.setAttribute('aria-pressed', mostrar ? 'true' : 'false');
      senha.focus();
    });
  }

  // Botões sociais mantidos por decisão do El. Login social ainda não
  // está ligado: clicar avisa com clareza, sem fingir funcionamento.
  // Quando ligar de verdade, usar os arquivos oficiais de cada empresa
  // e seguir as regras de botão delas (ícones atuais são aproximação).
  var social = document.getElementById('login-social');
  var socialMsg = document.getElementById('login-social-msg');
  if (social && socialMsg) {
    social.classList.remove('hidden');
    social.querySelectorAll('[data-social]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        socialMsg.textContent = 'Entrar com ' + btn.dataset.social
          + ' ainda não está ligado. Entre com seu e-mail e senha.';
        socialMsg.classList.remove('hidden');
      });
    });
  }

  // Criar conta ganha o texto do protótipo ("Primeiro acesso?") sem
  // mudar o botão nem o fluxo do acessos-pedi.js.
  function rotularCriarConta() {
    var btn = document.getElementById('btn-criar-conta');
    if (!btn || btn.dataset.rotulado) return;
    btn.dataset.rotulado = '1';
    var linha = document.createElement('p');
    linha.className = 'login-primeiro-acesso';
    linha.appendChild(document.createTextNode('Primeiro acesso? '));
    btn.parentNode.insertBefore(linha, btn);
    linha.appendChild(btn);
  }
  rotularCriarConta();
  var esperaBotao = new MutationObserver(function () {
    rotularCriarConta();
    if (document.getElementById('btn-criar-conta')) esperaBotao.disconnect();
  });
  esperaBotao.observe(formLogin, { childList: true });
})();
  var lembrar = document.querySelector('.login-lembrar');  if (lembrar) lembrar.hidden = false;if (window.ARTEMIS_INSTANCIA === 'parque') {  }if (window.ARTEMIS_INSTANCIA === 'parque') { var lembrar = document.querySelector('.login-lembrar'); if (lembrar) lembrar.hidden = false; }
