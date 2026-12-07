/* Логика лендинга СОДЗЕН: состояние, калькулятор, анимации, окна входа и поиска. */
class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.rvState = { plat: '', feat: '', agency: '', an: '', stream: '', calc: '', rev: '' };
    this.state = { rv: this.rvState, menu: '', searchOpen: false, q: '', auth: '', authTop: '', role: 'agency', authDone: false, mode: 0, budget: 150000, cpm: 300, anGo: true, still: false, w_login: '', w_signup: '', w_ag: '', w_st: '' };
    const N = ' ';
    this.S = [
      { tab: 'Стримеры', note: 'Сеть стримеров растёт каждый месяц',
        k: [{ l: 'Стримеров на платформе', v: 1240 }, { l: 'Прирост за месяц', v: 14, p: '+', s: N + '%' }, { l: 'Активны каждую неделю', v: 86, s: N + '%' }] },
      { tab: 'Аудитория', note: 'Большинство каналов небольшие, но с живой аудиторией',
        k: [{ l: 'Медианный онлайн, зрителей', v: 140 }, { l: 'Каналов с онлайном 500+', v: 180 }, { l: 'Средняя длина эфира', v: 3.6, d: 1, s: N + 'ч' }] },
      { tab: 'Категории', note: 'Игры лидируют, но больше половины эфиров о другом',
        k: [{ l: 'Категорий в каталоге', v: 14 }, { l: 'Доля игровых эфиров', v: 46, s: N + '%' }, { l: 'Доля топ-3 категорий', v: 76, s: N + '%' }] },
      { tab: 'Рекламодатели', note: 'Рекламодатели возвращаются с новыми кампаниями',
        k: [{ l: 'Рекламодателей', v: 186 }, { l: 'Запускают повторно', v: 64, s: N + '%' }, { l: 'Средний бюджет кампании', v: 140000, s: N + '₽' }] },
      { tab: 'Эффективность', note: 'Небольшие каналы дают самый высокий CTR',
        k: [{ l: 'Средний CTR', v: 3.2, d: 1, s: N + '%' }, { l: 'CTR у каналов до 150 зрителей', v: 4.1, d: 1, s: N + '%' }, { l: 'Средняя ставка за 1000 показов', v: 298, s: N + '₽' }] }
    ];
    this.idx = [
      { t: 'Аналитика платформы', d: 'Стримеры, аудитория, категории и рекламодатели', h: '#analytics' },
      { t: 'Каталог стримеров', d: 'Подбор каналов для агентств', h: '#agencies' },
      { t: 'Кабинет агентства', d: 'Показы, CTR, площадки и топ каналов', h: '#agencies' },
      { t: 'Запуск кампании', d: 'Бюджет, ставка и лимиты показов', h: '#calc' },
      { t: 'Маркировка рекламы', d: 'Данные для ОРД и ЕРИР без рутины', h: '#features' },
      { t: 'Подключение OBS', d: 'Одна ссылка в источнике «Браузер»', h: '#streamers' },
      { t: 'Выбор брендов', d: 'Стример решает, что показывать', h: '#streamers' },
      { t: 'Выплаты стримерам', d: 'Доход от рекламы в рублях', h: '#streamers' },
      { t: 'Как это работает', d: 'Пять шагов от регистрации до отчёта', h: '#how' },
      { t: 'Калькулятор кампании', d: 'Весы бюджета и ставки', h: '#calc' },
      { t: 'Отзывы', d: 'Мнения агентств и стримеров', h: '#reviews' },
      { t: 'Вопросы и ответы', d: 'FAQ', h: 'faq.html' }
    ];
  }
  qs(sel) { return document.querySelector(sel); }
  markRv(upd) {
    this.rvState = Object.assign({}, this.rvState, upd);
    this.setState({ rv: this.rvState });
  }
  fmt(v, d) {
    const parts = Number(v).toFixed(d || 0).split('.');
    return parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0') + (parts[1] ? ',' + parts[1] : '');
  }
  fmtK(k, v) { return (k.p || '') + this.fmt(v, k.d) + (k.s || ''); }
  kpiEls() {
    if (!this.kEls || !this.kEls[0] || !this.kEls[0].isConnected) this.kEls = [0, 1, 2].map((i) => this.qs('[data-kpi="' + i + '"]'));
    return this.kEls;
  }
  countKpis(mode) {
    const els = this.kpiEls(), ks = this.S[mode].k;
    if (this.rafK) cancelAnimationFrame(this.rafK);
    const fin = () => ks.forEach((k, i) => { if (els[i]) els[i].textContent = this.fmtK(k, k.v); });
    if (this.reduce || this.state.still) { fin(); return; }
    const t0 = performance.now(), dur = 1000;
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
      ks.forEach((k, i) => { if (els[i]) els[i].textContent = this.fmtK(k, k.v * e); });
      if (t < 1) this.rafK = requestAnimationFrame(step); else fin();
    };
    this.rafK = requestAnimationFrame(step);
  }
  setMode(i) {
    this.setState({ mode: i });
    this.countKpis(i);
  }
  imp(b, c) { return Math.round(b / c * 1000); }
  countTo(to) {
    const el = this.calcEl && this.calcEl.isConnected ? this.calcEl : (this.calcEl = this.qs('[data-calc-num]'));
    if (!el) return;
    const from = this.calcVal == null ? to : this.calcVal;
    if (this.rafC) cancelAnimationFrame(this.rafC);
    if (this.reduce || from === to) { this.calcVal = to; el.textContent = this.fmt(to, 0); return; }
    const t0 = performance.now(), dur = 900;
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
      this.calcVal = from + (to - from) * e;
      el.textContent = this.fmt(this.calcVal, 0);
      if (t < 1) this.rafC = requestAnimationFrame(step);
    };
    this.rafC = requestAnimationFrame(step);
  }
  mockEls() {
    if (!this.mk || !this.mk.chat || !this.mk.chat.isConnected) {
      const r = this.qs('[data-mock]');
      this.mk = r ? { chat: r.querySelector('.mchat'), ads: Array.prototype.slice.call(r.querySelectorAll('.mad')), toast: r.querySelector('.mtoast') } : {};
    }
    return this.mk;
  }
  runMock() {
    if (this.reduce) return;
    const ease = (s) => (s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2);
    const t0 = performance.now();
    this.mOff = 0;
    const loop = (now) => {
      this.rafM = requestAnimationFrame(loop);
      if (this.state.still) { if (!this.mPause) this.mPause = now; return; }
      if (this.mPause) { this.mOff += now - this.mPause; this.mPause = 0; }
      const t = (now - t0 - this.mOff) / 1000;
      const m = this.mockEls();
      if (!m.chat) return;
      m.chat.style.transform = 'translateY(' + (-50 * ((t / 18) % 1)).toFixed(3) + '%)';
      m.ads.forEach((el) => {
        const u = ((t + (Number(el.getAttribute('data-off')) || 0)) % 12) / 12;
        let o = 0, y = -8;
        if (u < 0.05) { const s = ease(u / 0.05); o = s; y = 14 * (1 - s); }
        else if (u < 0.30) { o = 1; y = 0; }
        else if (u < 0.34) { const s = ease((u - 0.30) / 0.04); o = 1 - s; y = -8 * s; }
        el.style.opacity = o.toFixed(3);
        el.style.transform = 'translateY(' + y.toFixed(2) + 'px)';
      });
      if (m.toast) {
        const u = (t % 4) / 4;
        let o = 0, y = -6;
        if (u >= 0.12 && u < 0.18) { const s = ease((u - 0.12) / 0.06); o = s; y = -6 * (1 - s); }
        else if (u >= 0.18 && u < 0.60) { o = 1; y = 0; }
        else if (u >= 0.60 && u < 0.68) { const s = ease((u - 0.60) / 0.08); o = 1 - s; y = -6 * s; }
        m.toast.style.opacity = o.toFixed(3);
        m.toast.style.transform = 'translateY(' + y.toFixed(2) + 'px)';
      }
    };
    this.rafM = requestAnimationFrame(loop);
  }
  isPage() {
    const vh = window.innerHeight;
    return vh <= 1600 && document.documentElement.scrollHeight > vh + 200;
  }
  onResize() {
    this.page = this.isPage();
  }
  runHow() {
    const tr = this.qs('[data-htrack]');
    if (!tr) return;
    const names = ['Регистрация', 'Бюджет и стримеры', 'Креатив и маркировка', 'Реклама в эфире', 'Отчёт'];
    const T = 4600, MOVE = 950;
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const stepOf = (d) => ((d - 2) % 5 + 5) % 5;
    this.hFrom = 2; this.hTo = 2; this.hCam = 2; this.hMoveT = MOVE; this.hT = 0; this.hSince = 2000;
    this.hL = [1, 0, 0, 0, 0];
    let last = performance.now(), lastStep = -1;
    const els = () => {
      if (!this.hE || !this.hE.tr.isConnected) {
        const t = this.qs('[data-htrack]');
        this.hE = t ? { tr: t, cards: Array.prototype.slice.call(t.querySelectorAll('.hc')), segs: Array.prototype.slice.call(document.querySelectorAll('.hsegf')), lab: this.qs('[data-hlab]') } : null;
        lastStep = -1;
      }
      return this.hE;
    };
    const loop = (now) => {
      this.rafH = requestAnimationFrame(loop);
      const dt = Math.min(64, now - last);
      last = now;
      const E = els();
      if (!E) return;
      const hold = this.state.still || this.hHover || this.reduce || this.hOff;
      if (!hold) {
        this.hT += dt;
        if (this.hT >= T) this.goHow(this.hTo + 1);
      }
      if (!this.state.still) { this.hMoveT = Math.min(MOVE, this.hMoveT + dt); this.hSince += dt; }
      let cam = this.reduce ? this.hTo : this.hFrom + (this.hTo - this.hFrom) * ease(this.hMoveT / MOVE);
      if (this.hMoveT >= MOVE || this.reduce) {
        if (this.hTo >= 7) this.hTo -= 5; else if (this.hTo < 2) this.hTo += 5;
        this.hFrom = this.hTo;
        cam = this.hTo;
      }
      this.hCam = cam;
      const active = stepOf(Math.round(this.hTo));
      for (let j = 0; j < 5; j++) {
        const target = j === active && this.hSince > 260 ? 1 : 0;
        if (this.reduce) { this.hL[j] = j === active ? 1 : 0; continue; }
        if (this.state.still) continue;
        const tau = target > this.hL[j] ? 520 : 300;
        this.hL[j] += (target - this.hL[j]) * (1 - Math.exp(-dt / tau));
        if (Math.abs(target - this.hL[j]) < 0.002) this.hL[j] = target;
      }
      E.tr.style.setProperty('--k', cam.toFixed(4));
      E.cards.forEach((c, d) => {
        const h = Math.max(0, 1 - Math.abs(d - cam));
        c.style.setProperty('--h', h.toFixed(3));
        c.style.setProperty('--L', this.hL[stepOf(d)].toFixed(3));
      });
      E.segs.forEach((sg, j) => {
        const v = j < active ? 1 : j === active ? (this.reduce ? 1 : Math.min(1, this.hT / T)) : 0;
        sg.style.transform = 'scaleX(' + v.toFixed(3) + ')';
      });
      if (active !== lastStep && E.lab) { E.lab.textContent = 'Шаг ' + (active + 1) + ' из 5 · ' + names[active]; lastStep = active; }
    };
    this.rafH = requestAnimationFrame(loop);
  }
  goHow(d) {
    this.hFrom = this.hCam;
    this.hTo = d;
    this.hMoveT = 0;
    this.hSince = 0;
    this.hT = 0;
  }
  goStep(j) {
    const cands = [j + 2, j + 7, j - 3].filter((d) => d >= 0 && d <= 9);
    let best = cands[0];
    cands.forEach((d) => { if (Math.abs(d - this.hCam) < Math.abs(best - this.hCam)) best = d; });
    if (best !== this.hTo) this.goHow(best); else this.hT = 0;
  }
  wDir(e, enter) {
    const el = e && e.currentTarget;
    if (!el || !el.getAttribute) return;
    const k = el.getAttribute('data-w'), r = el.getBoundingClientRect();
    const left = e.clientX < r.left + r.width / 2;
    const upd = {};
    upd['w_' + k] = enter ? (left ? 'inl' : 'inr') : (left ? 'outl' : 'outr');
    this.setState(upd);
  }
  focusIn(sel) {
    setTimeout(() => { const f = this.qs(sel); if (f && f.focus) f.focus(); }, 60);
  }
  restoreFocus() {
    const f = this.lastFocus;
    this.lastFocus = null;
    if (f && f.isConnected && f.focus) setTimeout(() => f.focus(), 30);
  }
  closeAuth() { this.setState({ auth: '' }); this.restoreFocus(); }
  closeSearch() { this.setState({ searchOpen: false }); this.restoreFocus(); }
  componentDidMount() {
    try {
      const w = window, vh = w.innerHeight;
      this.reduce = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.page = this.isPage();
      this.runMock();
      this.runHow();
      const hv = this.qs('.hview'), hsec = this.qs('[data-how]');
      if (hv) {
        this.onHvIn = () => { this.hHover = true; };
        this.onHvOut = () => { this.hHover = false; };
        hv.addEventListener('pointerenter', this.onHvIn);
        hv.addEventListener('pointerleave', this.onHvOut);
        this.onHvClick = (e) => { const c = e.target.closest && e.target.closest('.hc'); if (c) { const d = Number(c.getAttribute('data-hd')); this.goStep(((d - 2) % 5 + 5) % 5); } };
        hv.addEventListener('click', this.onHvClick);
      }
      if (hsec) {
        this.onSegClick = (e) => { const b = e.target.closest && e.target.closest('.hseg'); if (b) this.goStep(Number(b.getAttribute('data-seg'))); };
        hsec.addEventListener('click', this.onSegClick);
        this.onHsFocus = () => { this.hHover = true; };
        this.onHsBlur = () => { this.hHover = false; };
        hsec.addEventListener('focusin', this.onHsFocus);
        hsec.addEventListener('focusout', this.onHsBlur);
        if ('IntersectionObserver' in w) {
          this.io3 = new IntersectionObserver((entries) => { entries.forEach((en) => { this.hOff = !en.isIntersecting; }); }, { threshold: 0.2 });
          this.io3.observe(hsec);
        }
      }
      this.onRs = () => {
        if (this.rafR) return;
        this.rafR = requestAnimationFrame(() => { this.rafR = 0; this.onResize(); });
      };
      w.addEventListener('resize', this.onRs);
      this.onKey = (e) => {
        if (e.key === 'Tab' && (this.state.auth || this.state.searchOpen)) {
          const d = this.qs('[role="dialog"]');
          if (!d) return;
          const f = Array.prototype.slice.call(d.querySelectorAll('button, input, a[href]')).filter((x) => x.offsetParent !== null);
          if (!f.length) return;
          const first = f[0], last = f[f.length - 1];
          if (!d.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
          else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
          return;
        }
        if (e.key !== 'Escape') return;
        if (this.state.auth) this.closeAuth();
        else if (this.state.searchOpen) this.closeSearch();
        else if (this.state.menu) this.setState({ menu: '' });
      };
      document.addEventListener('keydown', this.onKey);
      if (!this.page) return;
      if (!('IntersectionObserver' in w)) return;
      const els = Array.prototype.slice.call(document.querySelectorAll('[data-rv]'));
      const wait = {};
      if (!this.reduce) els.forEach((el) => { if (el.getBoundingClientRect().top > vh * 0.85) wait[el.getAttribute('data-rv')] = 'wait'; });
      if (Object.keys(wait).length) this.markRv(wait);
      this.io = new IntersectionObserver((entries) => {
        const upd = {};
        entries.forEach((en) => { if (en.isIntersecting) { upd[en.target.getAttribute('data-rv')] = 'in'; this.io.unobserve(en.target); } });
        if (Object.keys(upd).length) this.markRv(upd);
      }, { threshold: 0.08 });
      els.forEach((el) => { if (wait[el.getAttribute('data-rv')]) this.io.observe(el); });
      this.io2 = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          if (en.target.hasAttribute('data-an')) {
            if (!this.anStarted) { this.anStarted = true; this.setState({ anGo: true }); this.countKpis(this.state.mode); }
          } else if (!this.calcStarted) {
            this.calcStarted = true;
            this.calcVal = 0;
            this.countTo(this.imp(this.state.budget, this.state.cpm));
          }
        });
      }, { threshold: 0.25 });
      const an = this.qs('[data-an]'), calc = this.qs('[data-calc]');
      if (!this.reduce) {
        if (an && an.getBoundingClientRect().top > vh * 0.75) {
          this.setState({ anGo: false });
          this.kpiEls().forEach((el) => { if (el) el.textContent = '0'; });
          this.io2.observe(an);
        }
        const cn = this.qs('[data-calc-num]');
        if (calc && cn && calc.getBoundingClientRect().top > vh * 0.75) { this.calcVal = 0; cn.textContent = '0'; this.io2.observe(calc); }
      }
    } catch (e) {}
  }
  componentWillUnmount() {
    const w = window;
    if (this.onRs) w.removeEventListener('resize', this.onRs);
    if (this.onKey) document.removeEventListener('keydown', this.onKey);
    [this.rafK, this.rafC, this.rafR, this.rafM, this.rafH].forEach((r) => { if (r) cancelAnimationFrame(r); });
    if (this.io) this.io.disconnect();
    if (this.io3) this.io3.disconnect();
    if (this.io2) this.io2.disconnect();
  }
  renderVals() {
    const s = this.state;
    const closeSearch = () => this.closeSearch();
    const openAuth = (tab, role, e) => {
      let top = '';
      if (!this.page && e && typeof e.clientY === 'number') top = Math.max(16, Math.round(e.clientY - 240)) + 'px';
      if (!this.state.auth) this.lastFocus = document.activeElement;
      this.setState({ auth: tab, authTop: top, role: role || this.state.role, authDone: false, menu: '', searchOpen: false });
      this.focusIn('[data-dlg="auth"] input');
    };
    const qq = s.q.trim().toLowerCase();
    const results = (qq ? this.idx.filter((it) => (it.t + ' ' + it.d).toLowerCase().indexOf(qq) >= 0) : this.idx)
      .map((it) => ({ t: it.t, d: it.d, h: it.h, go: closeSearch }));
    const M = this.S[s.mode];
    const isSignup = s.auth === 'signup';
    const isStreamer = s.role === 'streamer';
    const imp = this.imp(s.budget, s.cpm);
    const th = Math.max(-16, Math.min(16, 5.5 * Math.log2(imp / 500000)));
    const ar = -th * Math.PI / 180;
    const bf = Math.max(0, Math.min(1, (s.budget - 30000) / 1470000));
    const bn = Math.sqrt(bf);
    const cn = Math.max(0, Math.min(1, (s.cpm - 150) / 450));
    const coinsN = 2 + Math.round(cn * 10);
    return {
      rv: s.rv,
      rootCls: s.still ? 'still' : '',
      stillLabel: s.still ? 'Включить анимации' : 'Остановить анимации',
      stillPressed: s.still ? 'true' : 'false',
      toggleStill: () => this.setState({ still: !this.state.still }),
      agCls: s.menu === 'ag' ? 'open' : '',
      stCls: s.menu === 'st' ? 'open' : '',
      agOpen: s.menu === 'ag' ? 'true' : 'false',
      stOpen: s.menu === 'st' ? 'true' : 'false',
      toggleAg: () => this.setState({ menu: this.state.menu === 'ag' ? '' : 'ag' }),
      toggleSt: () => this.setState({ menu: this.state.menu === 'st' ? '' : 'st' }),
      closeMenus: () => this.setState({ menu: '' }),
      leaveMenu: () => { if (this.state.menu) this.setState({ menu: '' }); },
      openSearch: () => {
        if (!this.state.searchOpen) this.lastFocus = document.activeElement;
        this.setState({ searchOpen: true, q: '', menu: '' });
        this.focusIn('[data-dlg="search"] input');
      },
      closeSearch: closeSearch,
      searchOpen: s.searchOpen,
      q: s.q,
      onQ: (e) => this.setState({ q: e.target.value }),
      results: results,
      noResults: results.length === 0,
      stop: (e) => { if (e && e.stopPropagation) e.stopPropagation(); },
      authOpen: !!s.auth,
      authAlign: s.authTop ? 'flex-start' : 'center',
      authPad: s.authTop || '16px',
      isSignup: isSignup,
      tabX: isSignup ? '100%' : '0%',
      roleX: isStreamer ? '100%' : '0%',
      loginSel: isSignup ? 'false' : 'true',
      signupSel: isSignup ? 'true' : 'false',
      agencySel: isStreamer ? 'false' : 'true',
      streamerSel: isStreamer ? 'true' : 'false',
      agencyColor: isStreamer ? '#1E1D1B' : '#FAF7F2',
      streamerColor: isStreamer ? '#FAF7F2' : '#1E1D1B',
      nameLabel: isStreamer ? 'Канал на Twitch' : 'Название агентства',
      authTitle: isSignup ? 'Добро пожаловать в дзен' : 'С возвращением',
      authBtn: isSignup ? (isStreamer ? 'Создать аккаунт стримера' : 'Создать аккаунт агентства') : 'Войти',
      authSwitch: isSignup ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться',
      authDone: s.authDone,
      openLogin: (e) => openAuth('login', '', e),
      openSignup: (e) => openAuth('signup', '', e),
      closeAuth: () => this.closeAuth(),
      setLogin: () => this.setState({ auth: 'login', authDone: false }),
      setSignup: () => this.setState({ auth: 'signup', authDone: false }),
      toggleAuth: () => this.setState({ auth: this.state.auth === 'signup' ? 'login' : 'signup', authDone: false }),
      setAgency: () => this.setState({ role: 'agency' }),
      setStreamer: () => this.setState({ role: 'streamer' }),
      submitAuth: () => this.setState({ authDone: true }),
      startCta: (e) => openAuth('signup', '', e),
      startAgency: (e) => openAuth('signup', 'agency', e),
      startStreamer: (e) => openAuth('signup', 'streamer', e),
      wLogin: s.w_login,
      wSignup: s.w_signup,
      wAg: s.w_ag,
      wSt: s.w_st,
      wEnter: (e) => this.wDir(e, true),
      wLeave: (e) => this.wDir(e, false),
      tabs: this.S.map((m, i) => ({ label: m.tab, cls: i === s.mode ? 'on' : '', sel: i === s.mode ? 'true' : 'false', id: 'ant' + i, pid: 'anp' + i, pick: () => this.setMode(i) })),
      anP0: s.mode === 0 ? 'on' : '',
      anP1: s.mode === 1 ? 'on' : '',
      anP2: s.mode === 2 ? 'on' : '',
      anP3: s.mode === 3 ? 'on' : '',
      anP4: s.mode === 4 ? 'on' : '',
      anGoCls: s.anGo ? 'go' : '',
      anNote: M.note,
      kpiL0: M.k[0].l,
      kpiL1: M.k[1].l,
      kpiL2: M.k[2].l,
      bVal: String(s.budget),
      cVal: String(s.cpm),
      onBudget: (e) => {
        const v = Number(e.target.value) || 150000;
        this.setState({ budget: v });
        this.countTo(this.imp(v, this.state.cpm));
      },
      onCpm: (e) => {
        const v = Number(e.target.value) || 300;
        this.setState({ cpm: v });
        this.countTo(this.imp(this.state.budget, v));
      },
      bLabel: this.fmt(s.budget, 0) + ' ₽',
      cLabel: this.fmt(s.cpm, 0) + ' ₽',
      bText: this.fmt(s.budget, 0) + ' рублей',
      cText: this.fmt(s.cpm, 0) + ' рублей за 1000 показов',
      bFill: (bf * 100).toFixed(1) + '%',
      cFill: (cn * 100).toFixed(1) + '%',
      calcSub: this.fmt(s.budget, 0) + ' ₽ ÷ ' + this.fmt(s.cpm, 0) + ' ₽ × 1000',
      beamDeg: (-th).toFixed(2),
      panDeg: th.toFixed(2),
      sTx: (-(180 - 180 * Math.cos(ar))).toFixed(2),
      wlY: ((1 - (0.2 + 0.75 * bn)) * 52).toFixed(1),
      wfS: (0.35 + 1.15 * bn).toFixed(3),
      wfD: (1.5 - 1.0 * bn).toFixed(2) + 's',
      spS: (0.6 + 0.9 * bn).toFixed(3),
      k0: coinsN > 0 ? '' : 'off', k1: coinsN > 1 ? '' : 'off', k2: coinsN > 2 ? '' : 'off', k3: coinsN > 3 ? '' : 'off',
      k4: coinsN > 4 ? '' : 'off', k5: coinsN > 5 ? '' : 'off', k6: coinsN > 6 ? '' : 'off', k7: coinsN > 7 ? '' : 'off',
      k8: coinsN > 8 ? '' : 'off', k9: coinsN > 9 ? '' : 'off', k10: coinsN > 10 ? '' : 'off', k11: coinsN > 11 ? '' : 'off'
    };
  }
}
window.Component = Component;
