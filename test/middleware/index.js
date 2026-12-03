require('chai').should();

var stylus = require('../../')
  , fs = require('fs');

describe('middleware', function() {
    var res = {};

    it('accepts functions for src and dest options', function(done){
      var req = { method: 'GET', url: 'foo/bar/all.css' };
      stylus.middleware({
        src: function(path) {
          return 'foo/bar' + path;
        },
        dest: function(path) {
          return 'baz/qux' + path;
        }
      })(req, res, done);
    });

    it('compiles a stylus file if it exists', function(done){
      var req = { method: 'GET', url: '/test.css' }
        , path;
      stylus.middleware({
        src: __dirname,
        dest: __dirname
      })(req, res, function() {
        path = __dirname + '/test.css';
        fs.readFileSync(path).toString().should.contain('color: #000');
        fs.unlinkSync(path);
        done();
      });
    });

    it('ignores paths outside of the src and dest directories', function(done){
      var outside = __dirname + '/../middleware-outside'
        , req = { method: 'GET', url: '/../middleware-outside.css' };
      fs.writeFileSync(outside + '.styl', 'body\n  color: #000\n');
      stylus.middleware({
        src: __dirname,
        dest: __dirname
      })(req, res, function(err) {
        try {
          (null == err).should.be.true;
          fs.existsSync(outside + '.css').should.be.false;
        } finally {
          fs.unlinkSync(outside + '.styl');
          if (fs.existsSync(outside + '.css')) fs.unlinkSync(outside + '.css');
        }
        done();
      });
    });

    it('compiles files in directories whose name contains .css', function(done){
      var dir = fs.mkdtempSync(require('path').join(require('os').tmpdir(), 'stylus-mw-'))
        , req = { method: 'GET', url: '/my.css-dir/a.css' };
      fs.mkdirSync(dir + '/my.css-dir');
      fs.writeFileSync(dir + '/my.css-dir/a.styl', 'body\n  color: #000\n');
      stylus.middleware({
        src: dir,
        dest: dir
      })(req, res, function(err) {
        try {
          (null == err).should.be.true;
          fs.readFileSync(dir + '/my.css-dir/a.css', 'utf8').should.contain('color: #000');
        } finally {
          fs.rmSync(dir, { recursive: true, force: true });
        }
        done();
      });
    });

    it('compiles files whose name is percent-encoded in the URL', function(done){
      var dir = fs.mkdtempSync(require('path').join(require('os').tmpdir(), 'stylus-mw-'))
        , req = { method: 'GET', url: '/my%20dir/%E6%97%A5%E6%9C%AC.css' };
      fs.mkdirSync(dir + '/my dir');
      fs.writeFileSync(dir + '/my dir/日本.styl', 'body\n  color: #000\n');
      stylus.middleware({
        src: dir,
        dest: dir
      })(req, res, function(err) {
        try {
          (null == err).should.be.true;
          fs.readFileSync(dir + '/my dir/日本.css', 'utf8').should.contain('color: #000');
        } finally {
          fs.rmSync(dir, { recursive: true, force: true });
        }
        done();
      });
    });

    it('ignores encoded paths outside of the src and dest directories', function(done){
      var dir = fs.mkdtempSync(require('path').join(require('os').tmpdir(), 'stylus-mw-'))
        , req = { method: 'GET', url: '/..%2Foutside.css' };
      fs.mkdirSync(dir + '/src');
      fs.writeFileSync(dir + '/outside.styl', 'body\n  color: #000\n');
      stylus.middleware({
        src: dir + '/src',
        dest: dir + '/src'
      })(req, res, function(err) {
        try {
          (null == err).should.be.true;
          fs.existsSync(dir + '/outside.css').should.be.false;
        } finally {
          fs.rmSync(dir, { recursive: true, force: true });
        }
        done();
      });
    });

    it('ignores malformed URLs', function(done){
      stylus.middleware({
        src: __dirname,
        dest: __dirname
      })({ method: 'GET', url: '/%E6.css' }, res, function(err) {
        (null == err).should.be.true;
        done();
      });
    });

    it('passes errors of the compile function to next()', function(done){
      stylus.middleware({
        src: __dirname,
        dest: __dirname,
        compile: function() { throw new Error('compile error'); }
      })({ method: 'GET', url: '/test.css' }, res, function(err) {
        err.message.should.equal('compile error');
        done();
      });
    });

    it('should generate a sourcemap', function(done){
      var req = { method: 'GET', url: '/test.css' }
        , path;
      stylus.middleware({
        sourcemap: { sourceRoot: '/' },
        src: __dirname,
        dest: __dirname
      })(req, res, function() {
        path = __dirname + '/test.css';
        fs.readFileSync(path).toString().should.contain('sourceMappingURL=');
        fs.unlinkSync(path);
        done();
      });
    });
});
