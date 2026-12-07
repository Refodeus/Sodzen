/*
 * Запуск лендинга и привязка целей аналитики к действиям посетителя.
 * Список целей и их смысл — в GOALS.md.
 */
(function () {
  'use strict';
  var logic = window.DC.mount(document.getElementById('app'), document.getElementById('app-tpl'), window.Component);

  var goal = window.sodzenGoal || function () {};
  var goalOnce = window.sodzenGoalOnce || function () {};

  window.DC.onEvent(function (handler, e, scope) {
    var st = logic.state;
    switch (handler) {
      case 'openSignup':
      case 'startCta':
      case 'startAgency':
      case 'startStreamer':
        goal('signup_open', { role: st.role });
        break;
      case 'openLogin':
        goal('login_open');
        break;
      case 'openSearch':
        goal('search_use');
        break;
      case 'onBudget':
      case 'onCpm':
        goalOnce('calc_use');
        break;
      case 't.pick':
        goal('analytics_tab', { tab: scope && scope.t ? scope.t.label : '' });
        break;
      case 'submitAuth':
        if (st.auth === 'signup') goal(st.role === 'streamer' ? 'signup_streamer' : 'signup_agency', { role: st.role });
        else goal('login_submit');
        break;
    }
  });

  // клик по карточке или полоске шага в блоке «Как это работает»
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('.hc, .hseg') : null;
    if (t) goal('how_step');
  });

  // дочитали страницу на 75 %
  window.addEventListener('scroll', function () {
    var d = document.documentElement;
    if ((d.scrollTop + window.innerHeight) / d.scrollHeight >= 0.75) goalOnce('scroll_75');
  }, { passive: true });
})();
