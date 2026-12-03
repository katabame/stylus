
/**
 * JavaScript API.
 */

var stylus = require('../')
  , fs = require('fs')
  , os = require('os')
  , join = require('path').join;

require('chai').should();

describe('api', function () {
  it('keeps @require of CSS files followed by a mixin', function () {
    var dir = fs.mkdtempSync(join(os.tmpdir(), 'stylus-api-'));
    try {
      fs.writeFileSync(join(dir, 'a.css'), '');
      stylus('.a\n  b: c\n  @require "a.css"\n  if true\n    d: e\n', { paths: [dir] })
        .render().should.contain('@import "a.css";');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('declarations without selector in nested media queries', function () {
    stylus('@media screen\n  a: b\n  @media print and (width: 1px)\n    c: d\n').render();
    stylus('@media (width: 1px)\n  @media print\n    c: d\n').render()
      .should.equal('@media print and (width: 1px) {\n}\n');
    stylus('* color: @missing\n').render();
  });

  it('thousands of blank lines', function () {
    stylus('.a\n  b: c\n' + '\n'.repeat(20000) + '  d: e\n').render().should.contain('d: e;');
  });
});
