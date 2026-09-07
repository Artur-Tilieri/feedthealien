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

  function fecharTodos(exceto) {
    cards.forEach(function (card) {
      if (card !== exceto) virar(card, false);
    });
  }

  cards.forEach(function (card) {
    /* Estado inicial: verso fora de cena */
    virar(card, false);

    card.querySelector('.card-frente').addEventListener('click', function () {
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
})();
