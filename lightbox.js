/* Foto ampliada (celular): tocar num card abre a foto em tela cheia com o
   texto da palestra, um X para fechar e setas para navegar.
   Vale só nos carrosséis com ".carousel--ampliavel" — onde há texto a ler.
   No desktop não entra em cena: lá a informação já aparece no hover. */
(function () {
  var TOQUE = window.matchMedia('(hover: none)');
  var DRAG_TOLERANCE = 10;

  /* Uma coleção por carrossel: as setas circulam só entre as fotos do mesmo
     grupo, sem misturar palestras com experimentação. */
  var grupos = [];

  document.querySelectorAll('.carousel--ampliavel').forEach(function (carousel) {
    /* Todos os cards, clones inclusive: depois que o carrossel dá a volta é um
       clone que ocupa o destaque, e tocar nele precisa abrir a foto igual. */
    var todos = Array.prototype.slice.call(carousel.querySelectorAll('.card'))
      .filter(function (card) { return card.querySelector('img'); });

    var cards = todos.filter(function (card) {
      return !card.classList.contains('card--clone');
    });

    if (!cards.length) return;

    grupos.push({
      cards: cards,
      todos: todos,
      fotos: cards.map(function (card) {
        var img = card.querySelector('img');
        var info = card.querySelector('.card-info');
        /* O card serve a foto por <picture>: o src do <img> é só a reserva em
           JPEG. Sem pegar o AVIF aqui, abrir a foto baixaria de novo o arquivo
           pesado que a página já tinha evitado. */
        var avif = card.querySelector('source[type="image/avif"]');
        return {
          src: img.getAttribute('src'),
          avif: avif ? avif.getAttribute('srcset') : '',
          alt: img.getAttribute('alt') || '',
          titulo: info ? info.querySelector('h4').textContent : '',
          texto: info ? info.querySelector('p').textContent : ''
        };
      })
    });
  });

  if (!grupos.length) return;

  var fotos = [];

  /* ---------- Estrutura ---------- */

  var caixa = document.createElement('div');
  caixa.className = 'foto-aberta';
  caixa.setAttribute('role', 'dialog');
  caixa.setAttribute('aria-modal', 'true');
  caixa.setAttribute('aria-label', 'Foto da palestra');
  caixa.hidden = true;

  caixa.innerHTML =
    '<button type="button" class="foto-fechar" aria-label="Fechar foto">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>' +
    '</button>' +
    '<figure class="foto-palco">' +
    '<picture><source type="image/avif"><img alt=""></picture>' +
    '<figcaption><h4></h4><p></p></figcaption>' +
    '</figure>' +
    '<div class="foto-navegacao">' +
    '<button type="button" class="foto-anterior" aria-label="Foto anterior">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L7 12l8 8"/></svg>' +
    '</button>' +
    '<span class="foto-contador" aria-live="polite"></span>' +
    '<button type="button" class="foto-proxima" aria-label="Próxima foto">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg>' +
    '</button>' +
    '</div>';

  document.body.appendChild(caixa);

  var imgAberta = caixa.querySelector('.foto-palco img');
  var fonteAvif = caixa.querySelector('.foto-palco source');
  var legenda = caixa.querySelector('figcaption');
  var tituloAberto = caixa.querySelector('figcaption h4');
  var textoAberto = caixa.querySelector('figcaption p');
  var contador = caixa.querySelector('.foto-contador');
  var btFechar = caixa.querySelector('.foto-fechar');
  var btAnterior = caixa.querySelector('.foto-anterior');
  var btProxima = caixa.querySelector('.foto-proxima');

  var atual = 0;
  var focoAnterior = null;

  function mostrar(i) {
    atual = (i + fotos.length) % fotos.length;
    var f = fotos[atual];
    /* A fonte vem antes do src: trocar o src primeiro faria o navegador
       começar a baixar a reserva antes de saber que existe um AVIF. */
    fonteAvif.srcset = f.avif || '';
    imgAberta.src = f.src;
    imgAberta.alt = f.alt;
    /* Cards sem legenda (experimentação) não mostram bloco de texto vazio */
    tituloAberto.textContent = f.titulo;
    textoAberto.textContent = f.texto;
    tituloAberto.hidden = !f.titulo;
    textoAberto.hidden = !f.texto;
    /* Não aparece na tela; serve para o leitor de tela anunciar a troca */
    contador.textContent = 'Foto ' + (atual + 1) + ' de ' + fotos.length;
  }

  /* As setas ficam logo abaixo da legenda, e a legenda muda de altura de uma
     foto para outra — sem reservar espaço, elas dançariam a cada troca.
     Aqui a maior legenda do grupo é medida de verdade (escrevendo cada uma e
     lendo a altura), em vez de chutar um número de linhas: assim continua
     valendo se um texto crescer ou a tela mudar de largura. */
  function reservarAlturaDaLegenda() {
    var tituloAtual = tituloAberto.textContent;
    var textoAtual = textoAberto.textContent;
    var maior = 0;

    legenda.style.minHeight = '0px';

    fotos.forEach(function (f) {
      tituloAberto.textContent = f.titulo;
      textoAberto.textContent = f.texto;
      tituloAberto.hidden = !f.titulo;
      textoAberto.hidden = !f.texto;
      maior = Math.max(maior, legenda.getBoundingClientRect().height);
    });

    tituloAberto.textContent = tituloAtual;
    textoAberto.textContent = textoAtual;
    tituloAberto.hidden = !tituloAtual;
    textoAberto.hidden = !textoAtual;

    legenda.style.minHeight = maior + 'px';
  }

  /* Girar o aparelho muda a quebra das linhas, e com ela a maior altura */
  window.addEventListener('resize', function () {
    if (!caixa.hidden) reservarAlturaDaLegenda();
  });

  function travarCarrossel(estado) {
    document.dispatchEvent(
      new CustomEvent('fta:travar-carrossel', { detail: estado })
    );
  }

  function abrir(grupo, i) {
    fotos = grupo.fotos;
    focoAnterior = document.activeElement;
    /* Com uma foto só não há para onde navegar */
    btAnterior.hidden = btProxima.hidden = fotos.length < 2;
    mostrar(i);
    caixa.hidden = false;
    /* Só depois de visível: escondida, a caixa não tem altura para medir */
    reservarAlturaDaLegenda();
    /* trava o scroll do fundo enquanto a foto está aberta */
    document.body.style.overflow = 'hidden';
    travarCarrossel(true);
    btFechar.focus();
  }

  function fechar() {
    caixa.hidden = true;
    document.body.style.overflow = '';
    travarCarrossel(false);
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
  }

  btFechar.addEventListener('click', fechar);
  btAnterior.addEventListener('click', function () { mostrar(atual - 1); });
  btProxima.addEventListener('click', function () { mostrar(atual + 1); });

  /* Qualquer toque fecha — no fundo, na foto ou na legenda. As setas são a
     única exceção: elas já têm o que fazer no lugar. O X continua fechando
     pelo próprio botão, e por aqui também, o que não faz diferença. */
  caixa.addEventListener('click', function (e) {
    if (e.target.closest('.foto-anterior, .foto-proxima')) return;
    fechar();
  });

  document.addEventListener('keydown', function (e) {
    if (caixa.hidden) return;
    if (e.key === 'Escape') fechar();
    else if (e.key === 'ArrowLeft') mostrar(atual - 1);
    else if (e.key === 'ArrowRight') mostrar(atual + 1);
    else if (e.key === 'Tab') prenderFoco(e);
  });

  /* Mantém o Tab dentro da janela enquanto ela está aberta */
  function prenderFoco(e) {
    var focaveis = [btFechar, btAnterior, btProxima];
    var i = focaveis.indexOf(document.activeElement);
    if (i === -1) return;
    e.preventDefault();
    var proximo = e.shiftKey ? i - 1 : i + 1;
    focaveis[(proximo + focaveis.length) % focaveis.length].focus();
  }

  /* ---------- Abertura pelo toque ---------- */

  grupos.forEach(function (grupo) {
    grupo.todos.forEach(function (card) {
      ligarToque(grupo, card);
    });
  });

  function ligarToque(grupo, card) {
    var inicioX = null;
    var arrastou = false;

    card.addEventListener('pointerdown', function (e) {
      inicioX = e.clientX;
      arrastou = false;
    }, { passive: true });

    card.addEventListener('pointermove', function (e) {
      if (inicioX !== null && Math.abs(e.clientX - inicioX) > DRAG_TOLERANCE) {
        arrastou = true;
      }
    }, { passive: true });

    /* Fecha o arraste ao soltar: guardado para sempre, o ponto de partida
       fazia qualquer movimento posterior contar como arraste. */
    function fimDoArraste() {
      inicioX = null;
    }

    card.addEventListener('pointerup', fimDoArraste, { passive: true });
    card.addEventListener('pointercancel', fimDoArraste, { passive: true });

    card.addEventListener('click', function () {
      /* Só no celular, e nunca quando o gesto foi um arraste do carrossel */
      if (!TOQUE.matches) return;
      if (arrastou) {
        arrastou = false;
        return;
      }

      /* Só o card em destaque abre a foto. Os que aparecem pela beirada
         servem para avançar o carrossel — tocar neles é pedir para ver o
         próximo, não para ampliar um pedaço de imagem. Quem avança é o
         carousel.js; aqui basta sair de cena. */
      if (!card.classList.contains('is-focado')) return;

      /* O clone da posição N mostra a mesma foto do original N */
      var i = grupo.todos.indexOf(card) % grupo.cards.length;
      if (i > -1) abrir(grupo, i);
    });
  }
})();
