/* Largura da barra de rolagem, publicada em --barra-rolagem.

   A faixa espacial da "Incubação" sangra de borda a borda usando 100vw, mas o
   100vw inclui a barra de rolagem e a caixa da página não. Em sistemas de
   barra clássica (Windows, Linux) a faixa saía uns 15px mais larga que a tela
   e abria rolagem lateral. Onde a barra é sobreposta (macOS, celular) o valor
   é 0 e nada muda. Sem JS o padrão também é 0 — volta ao comportamento antigo,
   sem quebrar nada. */
(function () {
  var root = document.documentElement;

  function medir() {
    var barra = window.innerWidth - root.clientWidth;
    root.style.setProperty('--barra-rolagem', (barra > 0 ? barra : 0) + 'px');
  }

  medir();
  window.addEventListener('resize', medir);
  /* A barra pode nascer depois, quando as imagens carregam e a página cresce */
  window.addEventListener('load', medir);
})();
