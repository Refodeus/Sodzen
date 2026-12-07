/* Цель faq_open: посетитель раскрыл вопрос на странице FAQ. */
(function () {
  'use strict';
  var goal = window.sodzenGoal || function () {};
  Array.prototype.forEach.call(document.querySelectorAll('details'), function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      var s = d.querySelector('summary');
      goal('faq_open', { question: s ? s.textContent.trim() : '' });
    });
  });
})();
