/* Makes the Owner's existing reading-rail.js observe the new right-hand instrument.
   The original file is intentionally untouched. */
(function () {
  'use strict';
  var rail = document.querySelector('.article-rail');
  if (!rail) return;
  Object.defineProperty(rail, '__fataFixedPosition', { value: true });
  var original = window.getComputedStyle;
  window.getComputedStyle = function (element, pseudo) {
    var style = original.call(window, element, pseudo);
    if (element === rail && window.innerWidth >= 1024 && style.position === 'static') return { position: 'fixed', getPropertyValue: function () { return '0'; } };
    return style;
  };
  window.dispatchEvent(new Event('scroll'));
})();
