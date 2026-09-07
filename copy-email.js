/* Clicar no email copia para a área de transferência e mostra um balão
   de confirmação por um instante — em vez de abrir o cliente de email. */
(function () {
  var VISIBLE_MS = 1600;
  /* Quando não dá para copiar, o balão mostra o endereço — e aí precisa ficar
     tempo de ser lido e anotado, não o piscar da confirmação. */
  var VISIBLE_ERRO_MS = 5000;

  /* Vale para qualquer elemento com data-email: o link do rodapé e o botão
     "fale conosco" compartilham o mesmo comportamento, com estilos próprios. */
  document.querySelectorAll('[data-email]').forEach(function (btn) {
    var email = btn.dataset.email || btn.textContent.trim();

    var toast = document.createElement('span');
    toast.className = 'copy-toast';
    /* polite: o leitor de tela anuncia sem atropelar o que está lendo */
    toast.setAttribute('aria-live', 'polite');
    btn.appendChild(toast);

    var hideTimer = null;

    function flash(message, duracao) {
      toast.textContent = message;
      btn.classList.add('is-copied');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () {
        btn.classList.remove('is-copied');
      }, duracao || VISIBLE_MS);
    }

    btn.addEventListener('click', function () {
      copy(email).then(
        function () { flash('e-mail copiado :)'); },
        function () { flash(email, VISIBLE_ERRO_MS); }
      );
    });
  });

  function copy(text) {
    /* A API moderna só existe em contexto seguro (https ou localhost) e exige
       o documento em foco — é essa a recusa mais comum na prática.

       O teste de foco vem antes de propósito: o método antigo só funciona
       enquanto o gesto do clique está valendo, e tentá-lo depois, dentro de um
       .catch(), já chega tarde — o navegador recusa por falta de gesto. Ou
       seja, o caminho reserva falhava justamente quando era preciso. Aqui a
       escolha é feita ainda dentro do clique, e o antigo continua síncrono. */
    if (navigator.clipboard && window.isSecureContext && document.hasFocus()) {
      return navigator.clipboard.writeText(text);
    }
    return legacyCopy(text);
  }

  /* Fallback para http comum, onde navigator.clipboard não está disponível */
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var field = document.createElement('textarea');
      field.value = text;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.top = '0';
      field.style.opacity = '0';
      document.body.appendChild(field);

      field.select();
      field.setSelectionRange(0, text.length); /* iOS precisa disto */

      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }

      document.body.removeChild(field);
      ok ? resolve() : reject(new Error('copy failed'));
    });
  }
})();
