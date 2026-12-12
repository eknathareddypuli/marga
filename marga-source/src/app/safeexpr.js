/* Safe expression evaluator for widget formulas. No eval, no new Function, so the page can run under a strict Content Security Policy.
   Supports numbers, strings, names, calls (names only, no member access), unary ! - + ~, arithmetic, comparisons, logic, bitwise and ?: */
(function () {
'use strict';
var PREC = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '===': 6, '!==': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '>>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10, '**': 11 };
var OPS = ['>>>', '===', '!==', '**', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+', '-', '*', '/', '%', '<', '>', '&', '|', '^', '!', '~', '?', ':', '(', ')', ','];
var cache = {};
function lex(s) {
  var t = [], i = 0, m;
  while (i < s.length) {
    var c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] || ''))) {
      m = /^(?:0[xX][0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/.exec(s.slice(i)); t.push({ k: 'n', v: Number(m[0]) }); i += m[0].length; continue;
    }
    if (c === '"' || c === "'") {
      var j = i + 1, out = '';
      while (j < s.length && s[j] !== c) { if (s[j] === '\\') { j++; var e = s[j]; out += e === 'n' ? '\n' : e === 't' ? '\t' : e; } else out += s[j]; j++; }
      if (j >= s.length) throw new Error('Unterminated string');
      t.push({ k: 's', v: out }); i = j + 1; continue;
    }
    m = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(s.slice(i));
    if (m) { t.push({ k: 'i', v: m[0] }); i += m[0].length; continue; }
    var op = null; for (var q = 0; q < OPS.length; q++) { if (s.substr(i, OPS[q].length) === OPS[q]) { op = OPS[q]; break; } }
    if (!op) throw new Error('Unexpected character ' + c);
    t.push({ k: 'o', v: op }); i += op.length;
  }
  return t;
}
function parse(s) {
  var t = lex(s), p = 0;
  function peek() { return t[p]; }
  function isOp(v) { return t[p] && t[p].k === 'o' && t[p].v === v; }
  function eat(v) { if (!isOp(v)) throw new Error('Expected ' + v); p++; }
  function primary() {
    var x = t[p++]; if (!x) throw new Error('Unexpected end');
    if (x.k === 'n' || x.k === 's') return { t: 'lit', v: x.v };
    if (x.k === 'i') {
      if (isOp('(')) { p++; var args = []; if (!isOp(')')) { do { args.push(expr()); } while (isOp(',') && ++p); } eat(')'); return { t: 'call', n: x.v, a: args }; }
      if (x.v === 'true') return { t: 'lit', v: true }; if (x.v === 'false') return { t: 'lit', v: false };
      if (x.v === 'null') return { t: 'lit', v: null }; if (x.v === 'undefined') return { t: 'lit', v: undefined };
      if (x.v === 'Infinity') return { t: 'lit', v: Infinity }; if (x.v === 'NaN') return { t: 'lit', v: NaN };
      return { t: 'id', n: x.v };
    }
    if (x.v === '(') { var e = expr(); eat(')'); return e; }
    if (x.v === '!' || x.v === '-' || x.v === '+' || x.v === '~') return { t: 'un', o: x.v, a: unary() };
    throw new Error('Unexpected ' + x.v);
  }
  function unary() { return primary(); }
  function bin(min) {
    var l = primary();
    for (;;) {
      var x = peek(); if (!x || x.k !== 'o' || !(x.v in PREC) || PREC[x.v] < min) return l;
      p++; var r = x.v === '**' ? bin(PREC[x.v]) : bin(PREC[x.v] + 1); l = { t: 'bin', o: x.v, l: l, r: r };
    }
  }
  function expr() {
    var c = bin(1);
    if (isOp('?')) { p++; var a = expr(); eat(':'); var b = expr(); return { t: 'cond', c: c, a: a, b: b }; }
    return c;
  }
  var tree = expr(); if (p !== t.length) throw new Error('Unexpected ' + t[p].v);
  return tree;
}
function run(n, v) {
  switch (n.t) {
    case 'lit': return n.v;
    case 'id': return v[n.n];
    case 'call': var f = v[n.n]; if (typeof f !== 'function') throw new Error(n.n + ' is not a function'); return f.apply(null, n.a.map(function (a) { return run(a, v); }));
    case 'un': var x = run(n.a, v); return n.o === '!' ? !x : n.o === '-' ? -x : n.o === '+' ? +x : ~x;
    case 'cond': return run(n.c, v) ? run(n.a, v) : run(n.b, v);
    case 'bin':
      if (n.o === '&&') { var l = run(n.l, v); return l ? run(n.r, v) : l; }
      if (n.o === '||') { var l2 = run(n.l, v); return l2 ? l2 : run(n.r, v); }
      var a = run(n.l, v), b = run(n.r, v);
      switch (n.o) {
        case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b; case '%': return a % b; case '**': return Math.pow(a, b);
        case '<': return a < b; case '>': return a > b; case '<=': return a <= b; case '>=': return a >= b;
        case '==': return a == b; case '!=': return a != b; case '===': return a === b; case '!==': return a !== b; // eslint-disable-line eqeqeq
        case '&': return a & b; case '|': return a | b; case '^': return a ^ b; case '<<': return a << b; case '>>': return a >> b; case '>>>': return a >>> b;
      }
  }
  throw new Error('Bad expression');
}
/* compile(expr) returns function(scope) */
function compile(expr) {
  if (cache[expr]) return cache[expr];
  var tree = parse(String(expr)); var f = function (v) { return run(tree, v); }; cache[expr] = f; return f;
}
window.MargaExpr = { compile: compile, parse: parse };
})();
