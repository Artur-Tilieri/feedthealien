/* Carrossel dos cards. Vale sempre nos marcados com ".carousel--sempre"
   (palestras) e apenas no celular (<= 899px) nos demais, que no desktop
   voltam a ser grade. Swipe nativo via scroll-snap; o JS cuida do loop
   infinito, das bolinhas e do autoplay.

   Loop infinito: os slides são clonados e emendados no fim da fila.
   Ao passar do último, o giro continua para frente entrando nos clones e,
   depois que a animação assenta, o scroll salta instantaneamente para a
   posição equivalente no início. Como o clone é idêntico ao original,
   o salto é invisível — nunca há o "rebobinar" de volta até a primeira. */
(function () {
  var MOBILE = window.matchMedia('(max-width: 899px)');
  var HOVER = window.matchMedia('(hover: hover)');
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)');
  /* No desktop o texto está atrelado ao giro e só um aparece por vez, então
     precisa de mais tempo para ser lido. No celular é uma foto por vez. */
  var AUTOPLAY_MOBILE_MS = 2000;
  var AUTOPLAY_DESKTOP_MS = 3000;
  var RESUME_MS = 6000;
  var DRAG_TOLERANCE = 10;

  document.querySelectorAll('.carousel').forEach(setup);

  function setup(carousel) {
    var track = carousel.querySelector('.cards-3');
    if (!track) return;

    /* Alguns carrosséis valem em qualquer largura (palestras); os demais só
       no celular, virando grade no desktop. */
    var sempre = carousel.classList.contains('carousel--sempre');

    function ativo() {
      return sempre || MOBILE.matches;
    }

    var originals = Array.prototype.slice.call(track.children);
    var total = originals.length;
    if (total < 2) return;

    /* Bolinhas: uma por slide real, antes de clonar */
    var dots = document.createElement('div');
    dots.className = 'dots';

    originals.forEach(function (_, i) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'dot';
      dot.setAttribute('aria-label', 'Ir para o item ' + (i + 1) + ' de ' + total);
      dot.addEventListener('click', function () {
        goTo(i, true);
        holdAutoplay();
      });
      dots.appendChild(dot);
    });

    carousel.appendChild(dots);

    /* Clones que dão sequência ao giro */
    originals.forEach(function (slide) {
      var clone = slide.cloneNode(true);
      clone.classList.add('card--clone');
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    });

    var slides = Array.prototype.slice.call(track.children);
    var index = 0;
    var autoplayTimer = null;
    var resumeTimer = null;
    var settleTimer = null;
    var visible = false;
    var dragStartX = null;
    var dragged = false;
    /* Trava enquanto o mouse está sobre as fotos ou a foto está aberta */
    var sobMouse = false;
    var travado = false;

    /* Medida guardada: ler scrollWidth/clientWidth força o navegador a
       recalcular o layout, e isso acontecia a cada quadro do deslize. */
    var maxScrollCache = null;

    function maxScroll() {
      if (maxScrollCache === null) {
        maxScrollCache = track.scrollWidth - track.clientWidth;
      }
      return maxScrollCache;
    }

    function esquecerMedidas() {
      maxScrollCache = null;
    }

    window.addEventListener('resize', esquecerMedidas);

    /* O trilho muda de tamanho quando as imagens carregam ou a coluna muda.
       Sem isto a medida guardada nasce zerada e trava o carrossel no início. */
    if ('ResizeObserver' in window) {
      new ResizeObserver(esquecerMedidas).observe(track);
    }

    /* Degradê à direita, onde fica o card cortado. À esquerda o card atual
       sempre encosta na borda (snap start), então lá não há o que dissolver.

       Só escreve quando o valor muda de verdade: a variável alimenta a
       máscara do trilho, e reescrevê-la a cada quadro obrigava o navegador a
       redesenhar todos os cards junto — era isso que engasgava. */
    var fadeAtual = null;

    function updateFades() {
      var valor = track.scrollLeft >= maxScroll() - 1 ? '0%' : '14%';
      if (valor === fadeAtual) return;
      fadeAtual = valor;
      track.style.setProperty('--fade-r', valor);
    }

    /* Posição exata do slide, em subpixel. O offsetLeft é arredondado, e como
       a largura dos cards é fracionária (ex.: 248,67px) o alvo caía fora do
       ponto de encaixe — o navegador então corrigia com um puxão. */
    function posicaoDe(i) {
      var trilho = track.getBoundingClientRect().left;
      return track.scrollLeft + (slides[i].getBoundingClientRect().left - trilho);
    }

    function goTo(i, smooth) {
      index = i;

      /* Uma medição por avanço — barato, e garante valor atual. O cache serve
         para o scroll, que dispara a cada quadro. */
      esquecerMedidas();

      /* Durante a animação o encaixe automático precisa sair de cena: ele
         disputa com o deslize programado, deixando passar do ponto para
         depois puxar de volta — o engasgo. Volta a valer no onSettle. */
      if (smooth) track.style.scrollSnapType = 'none';

      track.scrollTo({
        left: Math.min(posicaoDe(index), maxScroll()),
        behavior: smooth ? 'smooth' : 'auto'
      });
      paint();
    }

    function advance() {
      goTo(index + 1, true);
    }

    /* Volta um card. Os clones ficam só depois do fim da fila, então antes do
       primeiro não há para onde ir: o salto instantâneo leva para o clone
       equivalente — a mesma imagem, na mesma posição da tela — e a volta
       acontece a partir dali, sem rebobinar a fila inteira à vista. */
    function retreat() {
      if (index > 0) {
        goTo(index - 1, true);
        return;
      }

      esquecerMedidas();
      track.classList.add('sem-transicao');
      index = total;
      track.scrollTo({ left: Math.min(posicaoDe(index), maxScroll()), behavior: 'auto' });
      paint();

      /* Dois quadros: um para o salto pintar, outro para as transições
         voltarem antes do deslize — senão a escala do destaque recomeça no
         meio do caminho e aparece como engasgo. */
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          track.classList.remove('sem-transicao');
          goTo(index - 1, true);
        });
      });
    }

    /* Quantos cards inteiros cabem no trilho. Serve para achar o do meio sem
       depender de medir posições: durante o deslize suave elas ainda são as
       antigas, e a legenda piscaria no card errado. */
    function cardsAVista() {
      var largura = slides[0].getBoundingClientRect().width;
      if (!largura) return 1;
      return Math.max(1, Math.floor(track.clientWidth / largura));
    }

    function paint() {
      var active = ((index % total) + total) % total;
      for (var i = 0; i < dots.children.length; i++) {
        if (i === active) dots.children[i].setAttribute('aria-current', 'true');
        else dots.children[i].removeAttribute('aria-current');
      }

      /* A legenda fica no card do meio, e não no da esquerda: aquele é o que
         o texto na diagonal cobre e que por isso aparece esmaecido. Com um
         card à vista (celular) o do meio é ele mesmo. */
      var legenda = index + Math.floor(cardsAVista() / 2);

      slides.forEach(function (slide, i) {
        /* O da esquerda continua sendo o "focado": é dele a opacidade de 60%
           que deixa o texto na diagonal legível por cima. */
        slide.classList.toggle('is-focado', i === index);
        slide.classList.toggle('is-legenda', i === legenda);
      });
    }

    /* Slide mais próximo da posição atual do scroll */
    function nearestSlide() {
      if (track.scrollLeft >= maxScroll() - 1) return slides.length - 1;

      var best = 0;
      var bestDist = Infinity;

      slides.forEach(function (slide, i) {
        var dist = Math.abs(slide.offsetLeft - track.scrollLeft);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });

      return best;
    }

    /* Chamado quando o scroll para: sincroniza e, se parou em cima de um
       clone, reposiciona para o original equivalente sem animação */
    function onSettle() {
      /* Devolve o encaixe para os arrastes com o dedo */
      track.style.scrollSnapType = '';

      index = nearestSlide();

      if (index >= total) {
        index -= total;
        /* O salto precisa ser instantâneo também nas transições dos cards:
           o destaque muda de clone para original, e animar isso faria a
           escala recomeçar no meio, aparecendo como engasgo. */
        track.classList.add('sem-transicao');
        track.scrollTo({ left: posicaoDe(index), behavior: 'auto' });
        paint();

        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            track.classList.remove('sem-transicao');
          });
        });
      }

      updateFades();
      paint();
    }

    track.addEventListener('scroll', function () {
      updateFades();
      clearTimeout(settleTimer);
      settleTimer = setTimeout(onSettle, 120);
    }, { passive: true });

    /* Toque/arraste pausa o autoplay */
    track.addEventListener('pointerdown', function (e) {
      dragStartX = e.clientX;
      dragged = false;
      holdAutoplay();
    }, { passive: true });

    track.addEventListener('pointermove', function (e) {
      if (dragStartX !== null && Math.abs(e.clientX - dragStartX) > DRAG_TOLERANCE) {
        dragged = true;
      }
    }, { passive: true });

    /* Fecha o arraste ao soltar. Sem isto o ponto de partida ficava guardado
       para sempre: bastava mexer o mouse sobre as fotos depois de um clique
       para o movimento contar como arraste, e o clique seguinte era descartado
       como se fosse o fim de um. */
    function fimDoArraste() {
      dragStartX = null;
    }

    track.addEventListener('pointerup', fimDoArraste, { passive: true });
    track.addEventListener('pointercancel', fimDoArraste, { passive: true });
    track.addEventListener('pointerleave', fimDoArraste, { passive: true });

    /* Mouse parado sobre as fotos: o giro espera a pessoa terminar de ler */
    track.addEventListener('mouseenter', function () {
      sobMouse = true;
      stopAutoplay();
    });

    track.addEventListener('mouseleave', function () {
      sobMouse = false;
      startAutoplay();
    });

    /* Enquanto a foto está aberta em tela cheia, nada gira por baixo */
    document.addEventListener('fta:travar-carrossel', function (e) {
      travado = e.detail;
      if (travado) stopAutoplay();
      else startAutoplay();
    });

    /* Clique na imagem gira para o lado da imagem clicada: a da esquerda volta,
       as outras avançam. */
    track.addEventListener('click', function (e) {
      if (!ativo()) return;
      if (dragged) {
        dragged = false;
        return;
      }

      var card = e.target.closest('.card');
      if (!card) return;

      var i = slides.indexOf(card);

      /* No toque, o card em destaque abre a foto ampliada (lightbox.js) e não
         gira. Os que aparecem só pela beirada avançam: tocar num pedaço de
         imagem é pedir para ver a próxima, não para ampliar aquele pedaço. */
      if (!HOVER.matches) {
        if (i === index) return;
        advance();
        holdAutoplay();
        return;
      }

      /* Com um card só à vista não há esquerda nem direita — clicar nele
         seria sempre voltar, e o carrossel nunca andaria. */
      if (i === index && cardsAVista() > 1) retreat();
      else advance();

      holdAutoplay();
    });

    function startAutoplay() {
      if (autoplayTimer || !ativo() || REDUCED.matches || !visible) return;
      if (sobMouse || travado) return;
      var intervalo = MOBILE.matches ? AUTOPLAY_MOBILE_MS : AUTOPLAY_DESKTOP_MS;
      autoplayTimer = setInterval(advance, intervalo);
    }

    function stopAutoplay() {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }

    function holdAutoplay() {
      stopAutoplay();
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(startAutoplay, RESUME_MS);
    }

    /* Só gira sozinho enquanto está à vista */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) startAutoplay();
        else stopAutoplay();
      }, { threshold: 0.5 }).observe(carousel);
    } else {
      visible = true;
      startAutoplay();
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopAutoplay();
      else startAutoplay();
    });

    /* Ao sair do mobile, desliga tudo e volta o carrossel ao início */
    function onBreakpoint() {
      /* Sempre reinicia: o intervalo muda entre celular e desktop, e um
         temporizador já em curso manteria o ritmo antigo. */
      stopAutoplay();
      esquecerMedidas();

      if (ativo()) {
        paint();
        startAutoplay();
      } else {
        stopAutoplay();
        clearTimeout(resumeTimer);
        index = 0;
        track.scrollLeft = 0;
        paint();
      }
    }

    if (MOBILE.addEventListener) MOBILE.addEventListener('change', onBreakpoint);
    else MOBILE.addListener(onBreakpoint);

    updateFades();
    paint();
  }
})();
