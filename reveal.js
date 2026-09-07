/* Entrada dos blocos conforme o scroll: sobem alguns pixels enquanto
   ganham opacidade. Acontece uma vez por elemento — ao rolar de volta
   o conteúdo não some. */
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('js-reveal')) return;

  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!items.length) return;

  function showAll() {
    items.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* Sem IntersectionObserver, mostra tudo em vez de deixar escondido */
  if (!('IntersectionObserver' in window)) {
    showAll();
    return;
  }

  var STAGGER_MS = 90;

  /* Irmãos que aparecem juntos entram em cascata */
  items.forEach(function (el) {
    var siblings = Array.prototype.filter.call(
      el.parentNode.children,
      function (node) { return node.classList.contains('reveal'); }
    );
    var order = siblings.indexOf(el);
    if (order > 0) el.style.setProperty('--reveal-delay', order * STAGGER_MS + 'ms');
  });

  var pending = items.slice();

  function reveal(el) {
    el.classList.add('is-visible');
    observer.unobserve(el);
    var i = pending.indexOf(el);
    if (i > -1) pending.splice(i, 1);
    if (!pending.length) window.removeEventListener('scroll', onScroll);
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) reveal(entry.target);
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -10% 0px'
  });

  /* Rede de segurança: num salto de scroll (tecla End, arrastar a barra,
     link com âncora) um bloco pode ir de "abaixo da tela" direto para
     "acima da tela" sem nunca intersectar — o observer não dispararia e
     ele ficaria invisível. Aqui esses blocos são liberados. */
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      pending.slice().forEach(function (el) {
        if (el.getBoundingClientRect().bottom <= 0) reveal(el);
      });
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  items.forEach(function (el) { observer.observe(el); });
})();
