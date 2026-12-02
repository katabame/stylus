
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

  beforeEach(function () {
    dir = fs.mkdtempSync(join(os.tmpdir(), 'stylus-cli-'));
  });

  afterEach(function () {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('exits quietly when the output is closed early', function (done) {
    // more output than the pipe buffer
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
});
