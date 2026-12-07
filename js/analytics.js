/*
 * Подключает Яндекс Метрику, Google Analytics 4 и пиксель VK Рекламы
 * по номерам из analytics-config.js и даёт одну функцию для целей:
 *   sodzenGoal('signup_agency', { role: 'agency' })
 * Цель уходит сразу во все подключённые сервисы.
 * Проверка: откройте сайт с ?debug_goals=1 — цели будут видны в консоли браузера.
 */
(function () {
  'use strict';
  var cfg = window.SODZEN_ANALYTICS || {};
  var debug = /[?&]debug_goals=1/.test(location.search);

  function load(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  // Яндекс Метрика
  if (cfg.metrikaId) {
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = 1 * new Date();
    load('https://mc.yandex.ru/metrika/tag.js');
    window.ym(cfg.metrikaId, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true
    });
  }

  // Google Analytics 4
  if (cfg.ga4Id) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', cfg.ga4Id);
    load('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg.ga4Id));
  }

  // Пиксель VK Рекламы (top.mail.ru)
  if (cfg.vkPixelId) {
    var tmr = window._tmr || (window._tmr = []);
    tmr.push({ id: String(cfg.vkPixelId), type: 'pageView', start: Date.now() });
    load('https://top-fwz1.mail.ru/js/code.js');
  }

  window.sodzenGoal = function (name, params) {
    params = params || {};
    if (debug) console.log('[цель]', name, params);
    if (cfg.metrikaId && window.ym) window.ym(cfg.metrikaId, 'reachGoal', name, params);
    if (cfg.ga4Id && window.gtag) window.gtag('event', name, params);
    if (cfg.vkPixelId) (window._tmr = window._tmr || []).push({ type: 'reachGoal', id: String(cfg.vkPixelId), goal: name });
  };

  var sent = {};
  window.sodzenGoalOnce = function (name, params) {
    if (sent[name]) return;
    sent[name] = true;
    window.sodzenGoal(name, params);
  };
})();
