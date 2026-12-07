/*
 * dc-lite.js — маленький шаблонизатор для лендинга СОДЗЕН.
 * Шаблон лежит в <template>: {{путь}} — подстановка значения,
 * <sc-if value="{{x}}"> — показать блок, если x истинно,
 * <sc-for list="{{xs}}" as="x"> — повторить блок для каждого элемента,
 * onClick="{{fn}}" и т. п. — обработчики событий.
 * Логика страницы — класс, унаследованный от DCLogic: state, setState(), renderVals().
 */
(function () {
  'use strict';

  var EVENTS = {
    onclick: 'click', onchange: 'input', oninput: 'input', onsubmit: 'submit',
    onmouseenter: 'mouseenter', onmouseleave: 'mouseleave',
    onkeydown: 'keydown', onfocus: 'focus', onblur: 'blur'
  };
  var BOOL_ATTRS = { checked: 1, disabled: 1, hidden: 1, open: 1, selected: 1, required: 1 };
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;

  function lookup(expr, scope) {
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (expr === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    var parts = expr.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }

  function parse(str) {
    var out = [], last = 0, m;
    HOLE.lastIndex = 0;
    while ((m = HOLE.exec(str))) {
      if (m.index > last) out.push(str.slice(last, m.index));
      out.push({ e: m[1] });
      last = m.index + m[0].length;
    }
    if (last < str.length) out.push(str.slice(last));
    return out;
  }

  function isWhole(parts) { return parts.length === 1 && typeof parts[0] === 'object'; }

  function interp(parts, scope) {
    if (isWhole(parts)) return lookup(parts[0].e, scope);
    var s = '';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (typeof p === 'string') { s += p; continue; }
      var v = lookup(p.e, scope);
      s += v == null || typeof v === 'boolean' ? '' : String(v);
    }
    return s;
  }

  var onEvent = null; // общий хук: вызывается после каждого обработчика (для целей аналитики)

  function bindEvent(el, type, expr, ctx) {
    el.addEventListener(type, function (e) {
      if (type === 'submit') e.preventDefault();
      var fn = lookup(expr, ctx.scope);
      if (typeof fn === 'function') fn(e);
      if (onEvent) {
        try { onEvent(expr, e, ctx.scope); } catch (err) { /* аналитика не должна ломать страницу */ }
      }
    });
  }

  function compileChildren(parent, ctx, binds) {
    var c = parent.firstChild;
    while (c) {
      var next = c.nextSibling;
      compileNode(c, ctx, binds);
      c = next;
    }
  }

  function compileNode(node, ctx, binds) {
    if (node.nodeType === 3) {
      if (node.data.indexOf('{{') >= 0) binds.push({ t: 'text', n: node, p: parse(node.data), last: null });
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.localName;

    if (tag === 'sc-if' || tag === 'sc-for') {
      var expr = parse(node.getAttribute(tag === 'sc-if' ? 'value' : 'list') || '')[0];
      expr = expr && typeof expr === 'object' ? expr.e : 'false';
      var anchor = document.createComment(tag);
      node.parentNode.replaceChild(anchor, node);
      var frag = document.createDocumentFragment();
      while (node.firstChild) frag.appendChild(node.firstChild);
      if (tag === 'sc-if') {
        var inner = [];
        compileChildren(frag, ctx, inner);
        binds.push({ t: 'if', a: anchor, nodes: Array.prototype.slice.call(frag.childNodes), inner: inner, e: expr, on: false });
      } else {
        binds.push({ t: 'for', a: anchor, tpl: frag, e: expr, as: node.getAttribute('as') || 'item', clones: [] });
      }
      return;
    }

    var attrs = Array.prototype.slice.call(node.attributes);
    for (var i = 0; i < attrs.length; i++) {
      var name = attrs[i].name, val = attrs[i].value;
      if (name.indexOf('hint-') === 0) { node.removeAttribute(name); continue; }
      if (val.indexOf('{{') < 0) continue;
      var parts = parse(val);
      if (EVENTS[name]) {
        node.removeAttribute(name);
        if (isWhole(parts)) bindEvent(node, EVENTS[name], parts[0].e, ctx);
        continue;
      }
      if (name === 'value') node.removeAttribute(name);
      binds.push({ t: 'attr', n: node, name: name, p: parts, last: undefined });
    }
    if (tag !== 'template') compileChildren(node, ctx, binds);
  }

  function updateAttr(b, scope) {
    var n = b.n, name = b.name, v = interp(b.p, scope), whole = isWhole(b.p);
    if (name === 'value') {
      var sv = v == null ? '' : String(v);
      if (n.value !== sv) n.value = sv;
      return;
    }
    if (BOOL_ATTRS[name]) {
      var on = whole ? !!v && v !== 'false' : true;
      if (on !== b.last) { if (on) n.setAttribute(name, ''); else n.removeAttribute(name); b.last = on; }
      return;
    }
    if (whole && (v == null || v === false)) {
      if (b.last !== null) { n.removeAttribute(name); b.last = null; }
      return;
    }
    var s = String(v);
    if (s !== b.last) { n.setAttribute(name, s); b.last = s; }
  }

  function removeNodes(nodes) {
    for (var i = 0; i < nodes.length; i++) if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
  }

  function updateFor(b, scope) {
    var list = lookup(b.e, scope) || [];
    if (list.length !== b.clones.length) {
      for (var i = 0; i < b.clones.length; i++) removeNodes(b.clones[i].nodes);
      b.clones = [];
      var all = document.createDocumentFragment();
      for (var j = 0; j < list.length; j++) {
        var frag = b.tpl.cloneNode(true), ctx = { scope: null }, inner = [];
        compileChildren(frag, ctx, inner);
        b.clones.push({ nodes: Array.prototype.slice.call(frag.childNodes), inner: inner, ctx: ctx });
        all.appendChild(frag);
      }
      b.a.parentNode.insertBefore(all, b.a.nextSibling);
    }
    for (var k = 0; k < b.clones.length; k++) {
      var sc = Object.create(scope);
      sc[b.as] = list[k];
      sc.$index = k;
      b.clones[k].ctx.scope = sc;
      update(b.clones[k].inner, sc);
    }
  }

  function update(binds, scope) {
    for (var i = 0; i < binds.length; i++) {
      var b = binds[i];
      if (b.t === 'text') {
        var v = interp(b.p, scope);
        v = v == null || typeof v === 'boolean' ? '' : String(v);
        if (v !== b.last) { b.n.data = v; b.last = v; }
      } else if (b.t === 'attr') {
        updateAttr(b, scope);
      } else if (b.t === 'if') {
        var on = !!lookup(b.e, scope);
        update(b.inner, scope);
        if (on !== b.on) {
          if (on) {
            var f = document.createDocumentFragment();
            for (var j = 0; j < b.nodes.length; j++) f.appendChild(b.nodes[j]);
            b.a.parentNode.insertBefore(f, b.a.nextSibling);
          } else {
            removeNodes(b.nodes);
          }
          b.on = on;
        }
      } else if (b.t === 'for') {
        updateFor(b, scope);
      }
    }
  }

  function DCLogic(props) {
    this.props = props || {};
    this.state = {};
  }
  DCLogic.prototype.setState = function (upd, cb) {
    var patch = typeof upd === 'function' ? upd(this.state, this.props) : upd;
    this.state = Object.assign({}, this.state, patch);
    if (this.__schedule) this.__schedule(cb);
  };
  DCLogic.prototype.forceUpdate = function (cb) {
    if (this.__schedule) this.__schedule(cb);
  };

  function mount(container, tpl, Cls) {
    var logic = new Cls({});
    var frag = tpl.content.cloneNode(true), ctx = { scope: null }, binds = [];
    compileChildren(frag, ctx, binds);
    var pending = false, callbacks = [];
    function render() {
      pending = false;
      var vals = logic.renderVals();
      ctx.scope = vals;
      update(binds, vals);
      var cbs = callbacks; callbacks = [];
      for (var i = 0; i < cbs.length; i++) cbs[i]();
    }
    logic.__schedule = function (cb) {
      if (cb) callbacks.push(cb);
      if (!pending) { pending = true; Promise.resolve().then(render); }
    };
    render();
    container.appendChild(frag);
    if (logic.componentDidMount) logic.componentDidMount();
    return logic;
  }

  window.DCLogic = DCLogic;
  window.DC = {
    mount: mount,
    onEvent: function (fn) { onEvent = fn; }
  };
})();
