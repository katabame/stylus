
/**
 * JavaScript API.
 */

var stylus = require('../')
  , fs = require('fs')
  , os = require('os')
  , join = require('path').join;

require('chai').should();

describe('api', function () {
  describe('define()', function () {
    function call(args, fn) {
      return stylus('.a\n  b: f(' + args + ')\n').define('f', fn).render();
    }

    it('arrow functions without parens', function () {
      call('1px', x => x).should.contain('b: 1px;');
    });

    it('parameters with default values and comments', function () {
      call('1px, 2px', function (a = (1), /* b, c */ d = 'x, y') { return d; }).should.contain('b: 2px;');
      call('b: 1px, a: 2px', function (a = 3, b = 4) { return a; }).should.contain('b: 2px;');
    });

    it('rest parameters', function () {
      call('1, 2, 3', (a, ...rest) => rest.length).should.contain('b: 2;');
    });
  });

  it('inline source maps of files that are not on disk', function () {
    var src = '.a\n  b: c\n'
      , css = stylus(src, { filename: 'missing.styl', sourcemap: { inline: true } }).render()
      , map = JSON.parse(Buffer.from(/base64,(\S+)/.exec(css)[1], 'base64').toString());
    map.sourcesContent.should.eql([src]);
  });

  it('json() reads files with a byte order mark', function () {
    var dir = fs.mkdtempSync(join(os.tmpdir(), 'stylus-api-'));
    try {
      fs.writeFileSync(join(dir, 'a.json'), '﻿{"a":"1px"}');
      stylus('json("a.json")\n.a\n  b: a\n', { paths: [dir] }).render().should.contain('b: 1px;');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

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

  describe('repeated renders', function () {
    it('leave the given options as they are', function () {
      var options = { paths: ['a'], imports: [], globals: {}, functions: {} };
      for (var i = 0; i < 3; i++) {
        stylus('.a\n  b: c\n', options).include('b').define('d', 1).define('e', function () {}).render();
      }
      options.should.eql({ paths: ['a'], imports: [], globals: {}, functions: {} });
    });

    it('of a renderer add its plugins and paths once', function () {
      var calls = 0
        , style = stylus('.a\n  b: c\n', { use: function (style) { ++calls; style.include('a'); } });
      style.render();
      style.render();
      calls.should.equal(1);
      style.options.paths.should.eql(['a']);
    });

    it('of a renderer start with the defined values', function () {
      var style = stylus('push(list, 3)\n.a\n  b: list\n').define('list', [1, 2]);
      style.render().should.contain('b: 1 2 3;');
      style.render().should.contain('b: 1 2 3;');
    });
  });

  it('gives errors of plugins to the callback', function () {
    var message;
    stylus('.a\n  b: c\n', { use: function () { throw new Error('plugin error'); } })
      .render(function (err) { message = err.message; });
    message.should.equal('plugin error');
  });

  it('frees the keys of the entries removed from the memory cache', function () {
    var MemoryCache = require('../lib/cache/memory')
      , cache = new MemoryCache({ 'cache limit': 2 });
    for (var i = 0; i < 10; i++) cache.set('key' + i, new stylus.nodes.Null);
    Object.keys(cache._cache).length.should.equal(cache.length);
  });
});
