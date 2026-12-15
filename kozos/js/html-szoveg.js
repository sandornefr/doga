(function (root) {
    'use strict';
    const entitasok = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };

    function kodolas(szoveg, jelek) {
        return szoveg.replace(jelek, jel => entitasok[jel]);
    }

    root.KandoHtml = {
        szoveg: szoveg => kodolas(szoveg, /[&<>]/g),
        duplaIdezojeles: szoveg => kodolas(szoveg, /[&<>"]/g),
        teljes: szoveg => kodolas(szoveg, /[&<>"']/g)
    };
})(window);
