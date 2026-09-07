/* Menu de hambúrguer (celular). No desktop os links já ficam à vista, então
   o botão nem aparece e este código não interfere. */
(function () {
  var botao = document.querySelector('.topo-botao');
  var nav = document.querySelector('.topo-links');
  if (!botao || !nav) return;

  var MOBILE = window.matchMedia('(max-width: 899px)');

  function abrir() {
    document.documentElement.classList.add('menu-aberto');
    botao.setAttribute('aria-expanded', 'true');
    botao.setAttribute('aria-label', 'Fechar menu');
    /* trava o fundo para a página não rolar atrás do painel */
    document.body.style.overflow = 'hidden';
  }

  function fechar() {
    document.documentElement.classList.remove('menu-aberto');
    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-label', 'Abrir menu');
    document.body.style.overflow = '';
  }

  function aberto() {
    return document.documentElement.classList.contains('menu-aberto');
  }

  botao.addEventListener('click', function () {
    if (aberto()) fechar();
    else abrir();
  });

  /* Escolher um item fecha o painel — inclusive o "fale conosco", que rola
     para a seção e precisa do caminho livre. */
  nav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', fechar);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && aberto()) {
      fechar();
      botao.focus();
    }
  });

  /* Ao voltar para o desktop com o menu aberto, o painel some por CSS —
     mas o scroll travado ficaria preso. */
  function noBreakpoint() {
    if (!MOBILE.matches && aberto()) fechar();
  }

  if (MOBILE.addEventListener) MOBILE.addEventListener('change', noBreakpoint);
  else MOBILE.addListener(noBreakpoint);
})();
