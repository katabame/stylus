
/**
 * Command line interface (`bin/stylus`).
 */

var spawn = require('child_process').spawn
  , spawnSync = require('child_process').spawnSync
  , fs = require('fs')
  , os = require('os')
  , join = require('path').join;

require('chai').should();

var bin = join(__dirname, '..', 'bin', 'stylus');

function stylus(args, input, cwd) {
  return spawnSync(process.execPath, [bin].concat(args), {
    input: input || '',
    cwd: cwd,
    encoding: 'utf8'
  });
}

describe('cli', function () {
  var dir;

  // each test starts a process, slower with coverage or on Deno
  this.timeout(10000);

  beforeEach(function () {
    dir = fs.mkdtempSync(join(os.tmpdir(), 'stylus-cli-'));
  });

  afterEach(function () {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('exits quietly when the output is closed early', function (done) {
    // much more output than the pipe buffer, so that it's still being
    // written when the reader closes it
    fs.writeFileSync(join(dir, 'a.styl'), '.a\n  color: red\n'.repeat(20000));
    var child = spawn(process.execPath, [bin, '-p', 'a.styl'], { cwd: dir })
      , stderr = '';
    child.stderr.on('data', function (chunk) { stderr += chunk; });
    child.stdout.once('data', function () { child.stdout.destroy(); });
    child.on('close', function (code) {
      stderr.should.equal('');
      code.should.equal(0);
      done();
    });
  });

  it('exits quietly when the output is a socket closed early', function () {
    // as on macOS, where the output of a child process is a socket: the
    // error is simulated, as Linux and Windows report other errors
    var preload = join(dir, 'enotconn.js');
    // the first write fails, once the CLI has started
    fs.writeFileSync(preload, 'var write = process.stdout.write;\n'
      + 'process.stdout.write = function () {\n'
      + '  process.stdout.write = write;\n'
      + '  var err = new Error("write ENOTCONN");\n'
      + '  err.code = "ENOTCONN";\n'
      + '  process.nextTick(function () { process.stdout.emit("error", err); });\n'
      + '  return true;\n'
      + '};\n');
    fs.writeFileSync(join(dir, 'a.styl'), '.a\n  color: red\n');
    var res = spawnSync(process.execPath, [bin, '-p', 'a.styl'], {
      cwd: dir,
      encoding: 'utf8',
      env: Object.assign({}, process.env, { NODE_OPTIONS: '--require ' + JSON.stringify(preload) })
    });
    res.stderr.should.equal('');
    res.status.should.equal(0);
  });

  it('reports Stylus errors without the JavaScript stack', function () {
    var res = stylus([], '.a\n  b: (\n');
    res.status.should.equal(1);
    res.stderr.should.contain('ParseError: stdin:3:1');
    res.stderr.should.contain('expected ")", got "outdent"');
    res.stderr.should.not.contain('lib/parser.js');
  });

  it('reports missing files without the JavaScript stack', function () {
    var res = stylus(['-p', 'missing.styl'], '', dir);
    res.status.should.equal(1);
    // the path is absolute on Windows
    res.stderr.should.match(/^Stylus CLI Error: ENOENT: no such file or directory, stat '[^']*missing\.styl'\n$/);
  });

  it('--css reports invalid CSS without the JavaScript stack', function () {
    var res = stylus(['--css'], '.a {\n  color: red;\n');
    res.status.should.equal(1);
    res.stderr.should.equal('ParseError: stdin:3:1: missing \'}\'\n');

    fs.writeFileSync(join(dir, 'a.css'), '.a {');
    res = stylus(['--css', 'a.css'], '', dir);
    res.status.should.equal(1);
    res.stderr.should.equal('ParseError: a.css:1:5: missing \'}\'\n');
    fs.existsSync(join(dir, 'a.styl')).should.be.false;
  });

  it('--quiet does not log the compiled files', function () {
    fs.writeFileSync(join(dir, 'a.styl'), '.a\n  color: red\n');
    var res = stylus(['--quiet', '--sourcemap', 'a.styl'], '', dir);
    res.status.should.equal(0);
    res.stdout.should.equal('');
    fs.existsSync(join(dir, 'a.css')).should.be.true;
    fs.existsSync(join(dir, 'a.css.map')).should.be.true;
  });

  it('--interactive highlights colors as a whole', function () {
    var res = stylus(['--interactive'], 'lighten(red, 10%)\n"a1"\n');
    res.stdout.should.contain('\x1b[33m#ff1a1a\x1b[0m');
    res.stdout.should.contain('\x1b[32m"a1"\x1b[0m');
  });

  it('--line-numbers only annotates rules with output', function () {
    var res = stylus(['--line-numbers'], 'f()\n  1\n.a\n  color: red\n');
    res.status.should.equal(0);
    res.stdout.trim().should.equal('/* line 3 : stdin */\n.a {\n  color: #f00;\n}');
  });

  it('reports missing arguments and plugins without the JavaScript stack', function () {
    [
      [['--out'], '--out <dir> required\n'],
      [['help'], 'help <property> required\n'],
      [['--use', './missing', 'a.styl'], 'plugin ./missing not found\n']
    ].forEach(function (test) {
      fs.writeFileSync(join(dir, 'a.styl'), 'a\n  b: c\n');
      var res = stylus(test[0], '', dir);
      res.stderr.should.equal(test[1]);
      res.status.should.equal(1);
    });
  });

  it('--sourcemap links the source map with --ext', function () {
    fs.writeFileSync(join(dir, 'a.styl'), 'a\n  b: c\n');
    stylus(['--sourcemap', '--ext', '.wxss', 'a.styl'], '', dir);
    fs.readFileSync(join(dir, 'a.wxss'), 'utf8').should.contain('sourceMappingURL=a.wxss.map');
    JSON.parse(fs.readFileSync(join(dir, 'a.wxss.map'), 'utf8')).file.should.equal('a.wxss');
  });

  it('--watch compiles a file again once its first error is fixed', function (done) {
    var file = join(dir, 'a.styl')
      , output = ''
      , fixed = false;
    fs.writeFileSync(file, 'a\n  b: (\n');
    var child = spawn(process.execPath, [bin, '--watch', 'a.styl'], { cwd: dir });
    child.stdout.on('data', function (chunk) {
      output += chunk;
      if (!fixed && ~output.indexOf('watching')) {
        fixed = true;
        // a later mtime, whatever the resolution of the file system
        setTimeout(function () {
          fs.writeFileSync(file, 'a\n  b: c\n');
          fs.utimesSync(file, new Date, new Date(Date.now() + 5000));
        }, 500);
      }
      if (~output.indexOf('compiled')) child.kill();
    });
    child.on('close', function () {
      output.should.contain('compiled');
      done();
    });
  });
});
