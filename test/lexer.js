
/**
 * The preprocessing of the lexer must stay linear in the size of the
 * input: looking up comments from each joined line made it quadratic
 * (3s for these 60,000 lines, 40ms once fixed).
 */

var Lexer = require('../lib/lexer');

require('chai').should();

describe('lexer', function () {
  it('preprocesses large inputs in linear time', function () {
    var src = '.a\n  margin: 1px,\n    2px\n'.repeat(20000)
      , start = Date.now();
    new Lexer(src);
    (Date.now() - start).should.be.below(1000);
  });
});
