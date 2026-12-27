/* Cards da Incubação: clicar vira o card e mostra o verso com o Instagram;
   o X volta. Só um fica virado por vez — dois versos verdes abertos ao mesmo
   tempo competem e some a leitura da grade. */
(function () {
  var cards = Array.prototype.slice.call(
    document.querySelectorAll('.incubacao-grade .card')
  );
  if (!cards.length) return;

  function virar(card, aberto) {
    card.classList.toggle('is-virado', aberto);

    /* A face escondida continua no fluxo do teclado se nada for feito: o Tab
       pararia num botão invisível, de costas. O inert tira a face inteira de
       cena — foco, clique e leitor de tela. */
    var frente = card.querySelector('.card-frente');
    var verso = card.querySelector('.card-verso');
    frente.inert = aberto;
    verso.inert = !aberto;
  }

  /* Vira true no primeiro clique: quem já entendeu não precisa da dica */
  var aprendeu = false;

  function fecharTodos(exceto) {
    cards.forEach(function (card) {
      if (card !== exceto) virar(card, false);
    });
  }

  cards.forEach(function (card) {
    /* Estado inicial: verso fora de cena */
    virar(card, false);

    card.querySelector('.card-frente').addEventListener('click', function () {
      aprendeu = true;
      fecharTodos(card);
      virar(card, true);
      /* O foco acompanha o giro, senão o teclado ficaria preso na face que
         acabou de sumir. */
      card.querySelector('.verso-fechar').focus();
    });

    card.querySelector('.verso-fechar').addEventListener('click', function () {
      virar(card, false);
      card.querySelector('.card-frente').focus();
    });
  });

  /* Escape fecha o que estiver aberto, como no menu e na foto ampliada */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var aberto = cards.filter(function (c) {
      return c.classList.contains('is-virado');
    })[0];
    if (!aberto) return;
    virar(aberto, false);
    aberto.querySelector('.card-frente').focus();
  });

  /* Dica de que os cards viram: ao chegar na seção, os quatro tremem em
     sequência e, um por vez, os que têm link viram, mostram o verso e voltam.
     Uma rodada por visita à seção. Para de vez no primeiro clique, espera
     enquanto o mouse ou o teclado estiver nos cards e não roda para quem
     pediu menos movimento. */
  var grade = document.querySelector('.incubacao-grade');
  var calmo = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!grade || !('IntersectionObserver' in window) || !grade.animate) return;

  var comLink = cards.filter(function (c) { return c.querySelector('.verso-link'); });
  var visivel = false;
  var rodada = 0;

  function espera(ms) {
    return new Promise(function (ok) { setTimeout(ok, ms); });
  }

  function emUso() {
    return grade.matches(':hover') || grade.contains(document.activeElement);
  }

  function treme(card) {
    card.animate(
      [0, -2.4, 2.4, -1.8, 1.4, -0.7, 0].map(function (g) {
        return { transform: 'rotate(' + g + 'deg)' };
      }),
      { duration: 560, easing: 'ease-in-out' }
    );
  }

  async function espia(card) {
    virar(card, true);
    await espera(1900);
    /* Se a pessoa foi até o card enquanto ele estava aberto, ele fica aberto
       até ela sair: o link não pode fugir do dedo nem do mouse. */
    while (!aprendeu && (card.matches(':hover') || card.contains(document.activeElement))) {
      await espera(250);
    }
    if (!aprendeu) virar(card, false);
  }

  /* Mexer num card que virou sozinho também conta como ter entendido */
  grade.addEventListener('pointerdown', function () { aprendeu = true; });

  async function dica() {
    var minha = ++rodada;
    function parar() {
      return aprendeu || !visivel || document.hidden || minha !== rodada;
    }

    await espera(900);
    if (parar() || emUso()) return;
    for (var i = 0; i < cards.length; i++) {
      treme(cards[i]);
      await espera(120);
    }
    await espera(700);

    for (var j = 0; j < comLink.length; j++) {
      while (!parar() && emUso()) await espera(400);
      if (parar()) return;
      if (j > 0) {
        treme(comLink[j]);
        await espera(620);
        if (parar()) return;
      }
      await espia(comLink[j]);
      await espera(1500);
    }
  }

  new IntersectionObserver(function (entradas) {
    var agora = entradas[entradas.length - 1].isIntersecting;
    if (agora && !visivel && !aprendeu && !calmo.matches) {
      visivel = true;
      dica();
    }
    visivel = agora;
  }, { threshold: 0.6 }).observe(grade);
})();
