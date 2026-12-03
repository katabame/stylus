
/**
 * Broken input must fail with a ParseError, not with an internal error
 * (TypeError...) nor hang, e.g. while a file is being edited in watch mode.
 */

var stylus = require('../')
  , should = require('chai').should();

var cases = {
  'unclosed string': ['@import "impo', 'unclosed string'],
  'unclosed string in a block': ['.a { b: c; }\n.d { e: "f }', 'unclosed string'],
  'missing right-hand operand': ['.a\n  b: c(1).d <\n', 'missing right-hand operand'],
  'missing right-hand operand of +': ['.a\n  b: 1 +\n', 'missing right-hand operand'],
  'missing left-hand operand of &&': ['body\n  one foo\n  t && bar\n', 'missing left-hand operand'],
  'missing left-hand operand of =': ['a {  = 24px\n', 'missing left-hand operand'],
  'unclosed attribute selector at the end': ['a.button\ninput[typ', ''],
  // ran out of memory
  'unclosed block with an interpolation': ['.a { .{b} ', 'got "eos"'],
  'missing operand of not': ['.a\n  b: not\n', 'missing operand'],
  'missing condition of a ternary': [' ? color: red\n', 'missing condition'],
  'assignment to a value': ['.a\n  b: 1px = 2\n', 'invalid left-hand side'],
  'subscript of nothing': ['.a\n  b: [1]\n', 'missing left-hand operand'],
  'block without selector': ['{ display: block }', 'expected a selector'],
  // not joined to the value of `color`
  'selector indented below a property': ['.a\n  color: red\n    .b\n      color: blue\n', 'unexpected "indent"']
};

describe('errors', function () {
  Object.keys(cases).forEach(function (name) {
    var src = cases[name][0]
      , message = cases[name][1];

    it(name, function () {
      var err;
      try {
        stylus(src).render();
      } catch (e) {
        err = e;
      }
      should.exist(err, 'expected an error');
      err.name.should.equal('ParseError');
      err.message.should.contain(message);
    });
  });
});

describe('invalid arguments of built-in functions', function () {
  var cases = {
    'alpha(foo)': 'expected rgba or hsla, but got ident:foo',
    'red(var(--x), 10)': 'expected rgba or hsla',
    'hue(10px, 10deg)': 'expected rgba or hsla',
    'pathjoin("a", 1)': 'expected string, ident or literal',
    'math(1, "foo")': 'unknown math function "foo"'
  };

  Object.keys(cases).forEach(function (call) {
    it(call, function () {
      (function () {
        stylus('a\n  b: ' + call).render();
      }).should.throw(cases[call]);
    });
  });
});

describe('@extend', function () {
  it('reports its use outside of a rule', function () {
    ['@extend .a', '@media print\n  @extend .a'].forEach(function (src) {
      (function () {
        stylus(src).render();
      }).should.throw('@extend must be used within a rule');
    });
  });
});
