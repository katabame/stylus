
/*!
 * Stylus - utils
 * Copyright (c) Automattic <developer.wordpress.com>
 * MIT Licensed
 */

/**
 * Module dependencies.
 */

var nodes = require('./nodes')
  , basename = require('path').basename
  , dirname = require('path').dirname
  , resolve = require('path').resolve
  , join = require('path').join
  , normalize = require('path').normalize
  , isAbsolute = require('path').isAbsolute
  , glob = require('glob')
  , fs = require('fs');

/**
 * Check if `path` looks absolute.
 *
 * @param {String} path
 * @return {Boolean}
 * @api private
 */

exports.absolute = isAbsolute || function(path){
  // On Windows the path could start with a drive letter, i.e. a:\\ or two leading backslashes.
  // Also on Windows, the path may have been normalized to forward slashes, so check for this too.
  return path.substr(0, 2) == '\\\\' || '/' === path.charAt(0) || /^[a-z]:[\\\/]/i.test(path);
};

/**
 * Attempt to lookup `path` within `paths` from tail to head.
 * Optionally a path to `ignore` may be passed.
 *
 * @param {String} path
 * @param {String} paths
 * @param {String} ignore
 * @return {String}
 * @api private
 */

exports.lookup = function(path, paths, ignore){
  var lookup
    , i = paths.length;

  // Absolute
  if (exports.absolute(path)) {
    try {
      fs.statSync(path);
      return path;
    } catch (err) {
      // Ignore, continue on
      // to trying relative lookup.
      // Needed for url(/images/foo.png)
      // for example
    }
  }

  // Relative
  while (i--) {
    try {
      lookup = join(paths[i], path);
      if (ignore == lookup) continue;
      fs.statSync(lookup);
      return lookup;
    } catch (err) {
      // Ignore
    }
  }
};

/**
 * Like `utils.lookup` but uses `glob` to find files.
 *
 * @param {String} path
 * @param {String} paths
 * @param {String} ignore
 * @return {Array}
 * @api private
 */
exports.find = function(path, paths, ignore) {
  var lookup
    , found
    , i = paths.length;

  // Absolute
  if (exports.absolute(path)) {
    if ((found = globSync(path)).length) {
      return found.sort();
    }
  }

  // Relative
  while (i--) {
    lookup = join(paths[i], path);
    if (ignore == lookup) continue;
    if ((found = globSync(lookup)).length) {
      return found.sort();
    }
  }
};

/**
 * Return the files matching `pattern`. Paths without glob syntax are
 * checked directly, as globbing each lookup path is slow.
 *
 * @param {String} pattern
 * @return {Array}
 * @api private
 */

function globSync(pattern) {
  // on Windows, glob returns its own path format: keep it
  if ('win32' != process.platform && !/[*?[\]{}()!+@]/.test(pattern)) {
    pattern = normalize(pattern);
    return fs.existsSync(pattern) ? [pattern] : [];
  }
  return glob.sync(pattern, {windowsPathsNoEscape: true, posix: true});
}

/**
 * Lookup index file inside dir with given `name`.
 *
 * @param {String} name
 * @return {Array}
 * @api private
 */

exports.lookupIndex = function(name, paths, filename){
  // foo/index.styl
  var found = exports.find(join(name, 'index.styl'), paths, filename);
  if (!found) {
    // foo/foo.styl
    found = exports.find(join(name, basename(name).replace(/\.styl/i, '') + '.styl'), paths, filename);
  }
  if (!found && !~name.indexOf('node_modules')) {
    // node_modules/foo/.. or node_modules/foo.styl/.., next to the
    // lookup paths, then in their parent directories like Node.js
    found = lookupModule(name, paths, filename)
      || lookupModule(name, ancestors(paths), filename);
  }
  return found;
};

/**
 * Lookup the package `name` (`foo`, `@scope/foo`), or a file of a
 * package (`foo/sub/file`), in the `node_modules` of `paths`.
 *
 * @param {String} name
 * @param {Array} paths
 * @param {String} filename
 * @return {Array}
 * @api private
 */

function lookupModule(name, paths, filename) {
  if (!paths.length) return;
  var parts = name.split('/')
    , pkgName = parts.slice(0, '@' == name[0] ? 2 : 1).join('/')
    , subpath = parts.slice(pkgName.split('/').length).join('/')
    , found;

  if (subpath) {
    // foo/sub/file: a subpath export of foo, else the file itself
    var pkg = exports.lookup(join('node_modules', pkgName, 'package.json'), paths, filename)
      , entry = pkg && subpathEntry(readPackage(pkg), subpath);
    if (entry) return exports.find(join('node_modules', pkgName, entry), paths, filename);
    found = exports.find(join('node_modules', /\.(styl|css)$/i.test(name) ? name : name + '.styl'), paths, filename);
    if (found) return found;
  }
  return lookupPackage(join('node_modules', name));

  function lookupPackage(dir) {
    var pkg = exports.lookup(join(dir, 'package.json'), paths, filename);
    if (!pkg) {
      // a directory without package.json (foo/sub/dir/index.styl)
      var found = subpath && exports.lookupIndex(dir, paths, filename);
      if (found) return found;
      return /\.styl$/i.test(dir) ? exports.lookupIndex(dir, paths, filename) : lookupPackage(dir + '.styl');
    }
    var main = packageEntry(readPackage(pkg));
    if (main) return exports.find(join(dir, main), paths, filename);
    return exports.lookupIndex(dir, paths, filename);
  }
}

/**
 * Return the parent directories of `paths`, closest first, without
 * `paths` themselves.
 *
 * @param {Array} paths
 * @return {Array}
 * @api private
 */

function ancestors(paths) {
  var seen = new Set(paths.map(function(path){ return resolve(path); }))
    , dirs = [];
  // lookups go through the paths backwards
  for (var i = paths.length - 1; i >= 0; --i) {
    // relative paths give relative directories (`a/b/..`, `a/b/../..`)
    var dir = paths[i], abs = resolve(dir), parent;
    while ((parent = dirname(abs)) != abs) {
      abs = parent;
      dir = join(dir, '..');
      if (!seen.has(abs)) {
        seen.add(abs);
        dirs.push(dir);
      }
    }
  }
  return dirs.reverse();
}

/**
 * Read the `package.json` file at `path`.
 *
 * @param {String} path
 * @return {Object}
 * @api private
 */

function readPackage(path) {
  try {
    return JSON.parse(fs.readFileSync(path, 'utf8')) || {};
  } catch (err) {
    return {};
  }
}

/**
 * Return the stylesheet exported by a package at `subpath`: the
 * `./subpath` entry of its `exports`, or a `./prefix/*` pattern, when
 * it's a Stylus or CSS file, or has a `style` condition.
 *
 * @param {Object} pkg
 * @param {String} subpath
 * @return {String}
 * @api private
 */

function subpathEntry(pkg, subpath) {
  var exp = pkg.exports;
  if (!exp || 'object' != typeof exp || Array.isArray(exp)) return;
  var key = './' + subpath
    , target = exp[key];
  if (undefined === target) {
    // the pattern with the longest prefix, like Node.js
    var best = '';
    Object.keys(exp).forEach(function(pattern){
      var star = pattern.indexOf('*');
      if (-1 == star || pattern.indexOf('*', star + 1) != -1) return;
      var prefix = pattern.slice(0, star)
        , suffix = pattern.slice(star + 1);
      if (prefix.length <= best.length || key.length < pattern.length - 1
        || !key.startsWith(prefix) || !key.endsWith(suffix)) return;
      best = prefix;
      target = replaceStar(exp[pattern], key.slice(prefix.length, key.length - suffix.length));
    });
  }
  if (target && 'object' == typeof target) target = target.style || target.default;
  if ('string' == typeof target && /\.(styl|css)$/i.test(target)) return target;
}

/**
 * Replace the `*` of an exports `target` (or of its conditions).
 *
 * @param {String|Object} target
 * @param {String} match
 * @return {String|Object}
 * @api private
 */

function replaceStar(target, match) {
  if ('string' == typeof target) return target.split('*').join(match);
  if (target && 'object' == typeof target && !Array.isArray(target)) {
    var res = {};
    for (var key in target) res[key] = replaceStar(target[key], match);
    return res;
  }
  return target;
}

/**
 * Return the stylesheet entry of a package: its `main` when it's a
 * Stylus or CSS file, else its `style` field or `style` export, the
 * conventions of CSS packages (`main` often being JavaScript, e.g. in
 * Bootstrap, or missing, e.g. in Tailwind CSS).
 *
 * @param {Object} pkg
 * @return {String}
 * @api private
 */

function packageEntry(pkg) {
  if (pkg.main && /\.(styl|css)$/i.test(pkg.main)) return pkg.main;
  if ('string' == typeof pkg.style) return pkg.style;
  var root = pkg.exports && ('string' == typeof pkg.exports || pkg.exports['.'] || pkg.exports);
  if (root && 'object' == typeof root && 'string' == typeof root.style) return root.style;
  // other `main` files aren't stylesheets, fall back to index.styl
  return pkg.main && !/\.(c|m)?js$|\.json$|\.s[ac]ss$|\.less$/i.test(pkg.main) ? pkg.main : null;
}

/**
 * Format the given `err` with the given `options`.
 *
 * Options:
 *
 *   - `filename`   context filename
 *   - `context`    context line count [8]
 *   - `lineno`     context line number
 *   - `column`     context column number
 *   - `input`        input string
 *
 * @param {Error} err
 * @param {Object} options
 * @return {Error}
 * @api private
 */

exports.formatException = function(err, options){
  var lineno = options.lineno
    , column = options.column
    , filename = options.filename
    , str = options.input
    , context = options.context || 8
    , context = context / 2
    , lines = ('\n' + str).split('\n')
    , start = Math.max(lineno - context, 1)
    , end = Math.min(lines.length, lineno + context)
    , pad = end.toString().length;

  var context = lines.slice(start, end).map(function(line, i){
    var curr = i + start;
    return '   '
      + Array(pad - curr.toString().length + 1).join(' ')
      + curr
      + '| '
      + line
      + (curr == lineno
        ? '\n' + Array(curr.toString().length + 5 + column).join('-') + '^'
        : '');
  }).join('\n');

  err.message = filename
    + ':' + lineno
    + ':' + column
    + '\n' + context
    + '\n\n' + err.message + '\n'
    + (err.stylusStack ? err.stylusStack + '\n' : '');

  // Don't show JS stack trace for Stylus errors
  if (err.fromStylus) err.stack = 'Error: ' + err.message;

  return err;
};

/**
 * Assert that `node` is of the given `type`, or throw.
 *
 * @param {Node} node
 * @param {Function} type
 * @param {String} param
 * @api public
 */

exports.assertType = function(node, type, param){
  exports.assertPresent(node, param);
  if (node.nodeName == type) return;
  var actual = node.nodeName
    , msg = 'expected '
      + (param ? '"' + param + '" to be a ' :  '')
      + type + ', but got '
      + actual + ':' + node;
  throw new Error('TypeError: ' + msg);
};

/**
 * Assert that `node` is a `String` or `Ident`.
 *
 * @param {Node} node
 * @param {String} param
 * @api public
 */

exports.assertString = function(node, param){
  exports.assertPresent(node, param);
  switch (node.nodeName) {
    case 'string':
    case 'ident':
    case 'literal':
      return;
    default:
      var actual = node.nodeName
        , msg = 'expected string, ident or literal, but got ' + actual + ':' + node;
      throw new Error('TypeError: ' + msg);
  }
};

/**
 * Assert that `node` is a `RGBA` or `HSLA`.
 *
 * @param {Node} node
 * @param {String} param
 * @api public
 */

exports.assertColor = function(node, param){
  exports.assertPresent(node, param);
  switch (node.nodeName) {
    case 'rgba':
    case 'hsla':
      return;
    default:
      var actual = node.nodeName
        , msg = 'expected rgba or hsla, but got ' + actual + ':' + node;
      throw new Error('TypeError: ' + msg);
  }
};

/**
 * Assert that param `name` is given, aka the `node` is passed.
 *
 * @param {Node} node
 * @param {String} name
 * @api public
 */

exports.assertPresent = function(node, name){
  if (node) return;
  if (name) throw new Error('"' + name + '" argument required');
  throw new Error('argument missing');
};

/**
 * Unwrap `expr`.
 *
 * Takes an expressions with length of 1
 * such as `((1 2 3))` and unwraps it to `(1 2 3)`.
 *
 * @param {Expression} expr
 * @return {Node}
 * @api public
 */

exports.unwrap = function(expr){
  // explicitly preserve the expression
  if (expr.preserve) return expr;
  if ('arguments' != expr.nodeName && 'expression' != expr.nodeName) return expr;
  if (1 != expr.nodes.length) return expr;
  if ('arguments' != expr.nodes[0].nodeName && 'expression' != expr.nodes[0].nodeName) return expr;
  return exports.unwrap(expr.nodes[0]);
};

/**
 * Coerce JavaScript values to their Stylus equivalents.
 *
 * @param {Mixed} val
 * @param {Boolean} [raw]
 * @return {Node}
 * @api public
 */

exports.coerce = function(val, raw){
  switch (typeof val) {
    case 'function':
      return val;
    case 'string':
      return new nodes.String(val);
    case 'boolean':
      return new nodes.Boolean(val);
    case 'number':
      return new nodes.Unit(val);
    default:
      if (null == val) return nodes.null;
      if (Array.isArray(val)) return exports.coerceArray(val, raw);
      if (val.nodeName) return val;
      return exports.coerceObject(val, raw);
  }
};

/**
 * Coerce a javascript `Array` to a Stylus `Expression`.
 *
 * @param {Array} val
 * @param {Boolean} [raw]
 * @return {Expression}
 * @api private
 */

exports.coerceArray = function(val, raw){
  var expr = new nodes.Expression;
  val.forEach(function(val){
    expr.push(exports.coerce(val, raw));
  });
  return expr;
};

/**
 * Coerce a javascript object to a Stylus `Expression` or `Object`.
 *
 * For example `{ foo: 'bar', bar: 'baz' }` would become
 * the expression `(foo 'bar') (bar 'baz')`. If `raw` is true
 * given `obj` would become a Stylus hash object.
 *
 * @param {Object} obj
 * @param {Boolean} [raw]
 * @return {Expression|Object}
 * @api public
 */

exports.coerceObject = function(obj, raw){
  var node = raw ? new nodes.Object : new nodes.Expression
    , val;

  for (var key in obj) {
    val = exports.coerce(obj[key], raw);
    key = new nodes.Ident(key);
    if (raw) {
      node.set(key, val);
    } else {
      node.push(exports.coerceArray([key, val]));
    }
  }

  return node;
};

/**
 * Return param names for `fn`.
 *
 * @param {Function} fn
 * @return {Array}
 * @api private
 */

exports.params = function(fn){
  var str = fn.toString().replace(/\/\*[^]*?\*\/|^\s*\/\/.*$/gm, '')
    // `x => x`, without parens
    , arrow = /^(?:async\s+)?([\w$]+)\s*=>/.exec(str);
  if (arrow) return [arrow[1]];

  // up to the matching paren: default values may have parens too
  var start = str.indexOf('(') + 1
    , end = start
    , depth = 1
    , quote;
  for (; end < str.length; ++end) {
    var ch = str[end];
    if ('\\' == ch) ++end;
    else if (quote) quote = ch == quote ? null : quote;
    else if (~'\'"`'.indexOf(ch)) quote = ch;
    else if (~'([{'.indexOf(ch)) ++depth;
    else if (~')]}'.indexOf(ch) && !--depth) break;
  }

  return exports.splitTopLevel(str.slice(start, end), ',').map(function (param) {
    return param.replace(/=[^]*/, '').trim();
  });
};

/**
 * Merge object `b` with `a`.
 *
 * @param {Object} a
 * @param {Object} b
 * @param {Boolean} [deep]
 * @return {Object} a
 * @api private
 */
exports.merge = function(a, b, deep) {
  for (var k in b) {
    if (deep && a[k]) {
      var nodeA = exports.unwrap(a[k]).first
        , nodeB = exports.unwrap(b[k]).first;

      if ('object' == nodeA.nodeName && 'object' == nodeB.nodeName) {
        a[k].first.vals = exports.merge(nodeA.vals, nodeB.vals, deep);
      } else {
        a[k] = b[k];
      }
    } else {
      a[k] = b[k];
    }
  }
  return a;
};

/**
 * Returns an array with unique values.
 *
 * @param {Array} arr
 * @return {Array}
 * @api private
 */

exports.uniq = function(arr){
  return Array.from(new Set(arr));
};

/**
 * Compile selector strings in `arr` from the bottom-up
 * to produce the selector combinations. For example
 * the following Stylus:
 *
 *    ul
 *      li
 *      p
 *        a
 *          color: red
 *
 * Would return:
 *
 *      [ 'ul li a', 'ul p a' ]
 *
 * @param {Array} arr
 * @param {Boolean} leaveHidden
 * @return {Array}
 * @api private
 */

exports.compileSelectors = function(arr, leaveHidden){
  var selectors = []
    , Parser = require('./selector-parser')
    , indent = (this.indent || '')
    , buf = [];

  function parse(selector, buf) {
    var parts = [selector.val]
      , str = new Parser(parts[0], parents, parts).parse().val
      , parents = [];

    if (buf.length) {
      for (var i = 0, len = buf.length; i < len; ++i) {
        parts.push(buf[i]);
        parents.push(str);
        var child = new Parser(buf[i], parents, parts).parse();

        if (child.nested) {
          str += ' ' + child.val;
        } else {
          str = child.val;
        }
      }
    }
    return str.trim();
  }

  function compile(arr, i) {
    if (i) {
      arr[i].forEach(function(selector){
        if (!leaveHidden && selector.isPlaceholder) return;
        if (selector.inherits) {
          buf.unshift(selector.val);
          compile(arr, i - 1);
          buf.shift();
        } else {
          selectors.push(indent + parse(selector, buf));
        }
      });
    } else {
      arr[0].forEach(function(selector){
        if (!leaveHidden && selector.isPlaceholder) return;
        var str = parse(selector, buf);
        if (str) selectors.push(indent + str);
      });
    }
  }

  compile(arr, arr.length - 1);

  // Return the list with unique selectors only
  return exports.uniq(selectors);
};

/**
 * Attempt to parse string.
 *
 * @param {String} str
 * @return {Node}
 * @api private
 */

exports.parseString = function(str){
  var Parser = require('./parser')
    , parser
    , ret;

  try {
    parser = new Parser(str);
    ret = parser.list();
  } catch (e) {
    ret = new nodes.Literal(str);
  }
  return ret;
};

/**
 * Split `str` by `sep`, ignoring separators nested
 * within parens, brackets or quotes.
 *
 * @param {String} str
 * @param {String} sep
 * @return {Array}
 * @api private
 */

exports.splitTopLevel = function(str, sep){
  var parts = []
    , depth = 0
    , quote = null
    , start = 0
    , ch;

  for (var i = 0, len = str.length; i < len; ++i) {
    ch = str[i];
    if (quote) {
      if ('\\' == ch) ++i;
      else if (quote == ch) quote = null;
    } else if ('"' == ch || "'" == ch) {
      quote = ch;
    } else if ('(' == ch || '[' == ch) {
      ++depth;
    } else if (')' == ch || ']' == ch) {
      --depth;
    } else if (sep == ch && !depth) {
      parts.push(str.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(str.slice(start));
  return parts;
};

/**
 * Return the given angle `unit` in degrees: `deg` (or no unit),
 * `rad`, `grad` or `turn`.
 *
 * @param {Unit} unit
 * @return {Number}
 * @api private
 */

exports.toDegrees = function(unit){
  switch (unit.type) {
    case 'rad': return unit.val * 180 / Math.PI;
    case 'grad': return unit.val * 0.9;
    case 'turn': return unit.val * 360;
    default: return unit.val;
  }
};

/**
 * Check if the given built-in color function arguments
 * use the `<a> <b> <c> / <alpha>` syntax.
 *
 * @param {Arguments} args
 * @return {Boolean}
 * @api private
 */

exports.isSlashAlpha = function(args){
  return 5 == args.length
    && 'literal' == args[3].nodeName
    && '/' == args[3].val;
};

/**
 * Check if the evaluated arguments of a color function can
 * be computed, rather than being passed through as CSS,
 * e.g. `rgb(var(--r) 0 0)` or `rgb(from red r g b)`.
 *
 * @param {Arguments} args
 * @return {Boolean}
 * @api private
 */

exports.isComputableColorArgs = function(args){
  function computable(node) {
    switch (node.nodeName) {
      case 'expression':
      case 'arguments':
        return node.nodes.every(computable);
      case 'call':
        return false;
      case 'literal':
        return '/' == node.val;
      case 'ident':
        return 'none' != node.name && 'from' != node.name;
      default:
        return true;
    }
  }
  return computable(args);
};

/**
 * Check if the evaluated arguments of a math function shadowing
 * a CSS function (`min()`, `max()`, `round()`...) can be computed.
 *
 * @param {String} name
 * @param {Arguments} args
 * @return {Boolean}
 * @api private
 */

var cssMathFunctions = ['min', 'max', 'round', 'abs', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan'];

exports.isComputableMathArgs = function(name, args){
  if (!~cssMathFunctions.indexOf(name)) return true;

  var vals = [];
  (function flatten(node) {
    if ('expression' == node.nodeName || 'arguments' == node.nodeName) {
      node.nodes.forEach(flatten);
    } else {
      vals.push(node);
    }
  })(args);

  if (!vals.every(function (node) { return 'unit' == node.nodeName; })) return false;

  switch (name) {
    // incompatible units are resolved by the browser, e.g. min(100%, 500px)
    case 'min':
    case 'max':
      var types = vals.reduce(function (types, node) {
        if (node.type && !~types.indexOf(node.type)) types.push(node.type);
        return types;
      }, []);
      return types.length < 2;
    // CSS round(A, B) rounds to the interval B, Stylus' precision is unitless
    case 'round':
      return !(vals[1] && vals[1].type);
  }
  return true;
};

/**
 * Parse `str` as `url.parse()` did for the fields Stylus uses
 * (`protocol`, `pathname`, `search`, `hash`, `href`), without the
 * deprecated API (DEP0169) which warns on Node.js 26. Relative URLs,
 * the common case in `url()`, aren't supported by the WHATWG `URL`.
 *
 * @param {String} str
 * @return {Object}
 * @api private
 */

exports.parseURL = function(str){
  str = String(str).trim();
  var protocol = /^[a-z][a-z0-9+.-]*:/i.exec(str);

  // backslashes before the query are slashes, and unsafe characters
  // are escaped (except in `javascript:`), as url.parse() did
  if (!protocol || 'javascript:' != protocol[0].toLowerCase()) {
    var query = str.search(/[?#]/);
    str = (-1 == query ? str : str.slice(0, query)).replace(/\\/g, '/')
      + (-1 == query ? '' : str.slice(query));
    str = str.replace(/['{}|\\^`<>" \r\n\t]/g, function(ch){
      return '%' + ('0' + ch.charCodeAt(0).toString(16).toUpperCase()).slice(-2);
    });
  }

  // absolute URL: only its href is used
  if (protocol) {
    var href = protocol[0].toLowerCase() + str.slice(protocol[0].length);
    if (/^(?:https?|ftp|wss?|file):$/.test(protocol[0].toLowerCase())) {
      try {
        href = new URL(str).href;
      } catch (err) {
        // keep as is
      }
    }
    return { protocol: protocol[0].toLowerCase(), pathname: null, search: null, hash: null, href: href };
  }

  var rest = str
    , hash = null
    , search = null
    , i = rest.indexOf('#');
  if (~i) {
    hash = rest.slice(i);
    rest = rest.slice(0, i);
  }
  i = rest.indexOf('?');
  if (~i) {
    search = rest.slice(i);
    rest = rest.slice(0, i);
  }
  return {
    protocol: null,
    pathname: rest || null,
    search: search,
    hash: hash,
    href: rest + (search || '') + (hash || '')
  };
};

/**
 * CSS functions whose arguments are math expressions.
 */

var mathExpressionFunctions = [
  'calc', 'calc-size', 'min', 'max', 'clamp', 'round', 'mod', 'rem'
  , 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'pow', 'sqrt'
  , 'hypot', 'log', 'exp', 'abs', 'sign'
];

/**
 * Check if the arguments of the CSS function `name` are math expressions.
 *
 * @param {String} name
 * @return {Boolean}
 * @api private
 */

exports.isCssMathFunction = function (name) {
  return !!~mathExpressionFunctions.indexOf(name.replace(/^-(moz|webkit|o|ms)-/, ''));
};
