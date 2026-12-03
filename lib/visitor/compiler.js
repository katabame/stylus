/*!
 * Stylus - Compiler
 * Copyright (c) Automattic <developer.wordpress.com>
 * MIT Licensed
 */

/**
 * Module dependencies.
 */

var Visitor = require('./')
  , utils = require('../utils')
  , fs = require('fs');

/**
 * Nodes of a block output after its properties.
 */

var nestedNodes = ['group', 'block', 'media', 'import', 'keyframes', 'atrule', 'supports'];

/**
 * Units which can't be omitted from zero values, as they aren't lengths.
 */

var unitsOfZero = ['%', 's', 'ms', 'deg', 'grad', 'rad', 'turn', 'fr'
  , 'hz', 'khz', 'dpi', 'dpcm', 'dppx', 'x'];

/**
 * Quote `url`, with double quotes unless it contains some, e.g.
 * `data:image/svg+xml,<svg xmlns="...">`.
 *
 * @param {String} url
 * @return {String}
 * @api private
 */

function quoteURL(url) {
  // without the escaped characters
  var plain = url.replace(/\\[^]/g, '');
  if (!plain.includes('"')) return '"' + url + '"';
  if (!plain.includes("'")) return "'" + url + "'";
  return '"' + url.replace(/\\[^]|"/g, function (ch) {
    return '"' == ch ? '\\"' : ch;
  }) + '"';
}

module.exports = class Compiler extends Visitor {
  /**
   * Initialize a new `Compiler` with the given `root` Node
   * and the following `options`.
   *
   * Options:
   *
   *   - `compress`  Compress the CSS output (default: false)
   *
   * @param {Node} root
   * @api public
   */

  constructor(root, options) {
    super(root);
    options = options || {};
    this.compress = options.compress;
    this.firebug = options.firebug;
    this.linenos = options.linenos;
    this.spaces = options['indent spaces'] || 2;
    this.indents = 1;
    this.stack = [];
  }

  /**
   * Compile to css, and return a string of CSS.
   *
   * @return {String}
   * @api private
   */

  compile() {
    return this.visit(this.root);
  };

  /**
   * Output `str`
   *
   * @param {String} str
   * @param {Node} node
   * @return {String}
   * @api private
   */

  out(str, node) {
    return str;
  };

  /**
   * Return indentation string.
   *
   * @return {String}
   * @api private
   */

  get indent() {
    if (this.compress) return '';
    return new Array(this.indents).join(Array(this.spaces + 1).join(' '));
  };

  /**
   * Check if given `node` needs brackets.
   *
   * @param {Node} node
   * @return {Boolean}
   * @api private
   */

  needBrackets(node) {
    return 1 == this.indents
      || 'atrule' != node.nodeName
      || node.hasOnlyProperties;
  };

  /**
   * Visit Root.
   */

  visitRoot(block) {
    this.buf = '';
    for (var i = 0, len = block.nodes.length; i < len; ++i) {
      var node = block.nodes[i]
        , start = this.buf.length;
      if (this.linenos || this.firebug) this.debugInfo(node);
      var debug = this.buf.length
        , ret = this.visit(node);
      if (ret) this.buf += this.out(ret + '\n', node);
      // no debug info for nodes without output, e.g. function definitions
      else if (debug == this.buf.length) this.buf = this.buf.slice(0, start);
    }
    return this.buf;
  };

  /**
   * Remove the newline ending the output, to continue its last line.
   *
   * @api private
   */

  removeNewline() {
    this.buf = this.buf.slice(0, -1);
  };

  /**
   * Visit Block.
   */

  visitBlock(block) {
    var node
      , separator = this.compress ? '' : '\n'
      , needBrackets
      , lastPropertyIndex
      , hasDeclarations = block.hasProperties && !block.lacksRenderedSelectors;

    if (hasDeclarations) {
      needBrackets = this.needBrackets(block.node);

      if (this.compress) {
        for (var i = block.nodes.length - 1; i >= 0; --i) {
          if (block.nodes[i].nodeName === 'property') {
            lastPropertyIndex = i;
            break;
          }
        }
        // what follows the last property before the closing brace: raw CSS,
        // and the nested rules of at-rules, e.g. `@page` and its margin boxes
        if (block.nodes.some(function (node, i) {
          return 'literal' == node.nodeName
            ? i > lastPropertyIndex
            : !needBrackets && ~nestedNodes.indexOf(node.nodeName);
        })) lastPropertyIndex = -1;
      }
      if (needBrackets) {
        this.buf += this.out(this.compress ? '{' : ' {\n');
        ++this.indents;
      }
      for (var i = 0, len = block.nodes.length; i < len; ++i) {
        this.last = lastPropertyIndex === i;
        node = block.nodes[i];
        switch (node.nodeName) {
          case 'null':
          case 'expression':
          case 'function':
          case 'group':
          case 'block':
          case 'unit':
          case 'media':
          case 'keyframes':
          case 'atrule':
          case 'supports':
            continue;
          // inline comments
          case !this.compress && node.inline && 'comment':
            this.removeNewline();
            this.buf += this.out(' ' + this.visit(node) + '\n', node);
            break;
          case 'property':
            // visitProperty() already output (and mapped) the property:
            // only the separator remains, as outputting it again counted
            // the lines of multi-line values twice in source maps
            this.buf += this.visit(node) + this.out(separator);
            break;
          default:
            this.buf += this.out(this.visit(node) + separator, node);
        }
      }
      if (needBrackets) {
        --this.indents;
        this.buf += this.out(this.indent + '}' + separator);
      }
    }

    // Nesting
    for (var i = 0, len = block.nodes.length; i < len; ++i) {
      node = block.nodes[i];
      switch (node.nodeName) {
        case 'group':
        case 'block':
        case 'keyframes':
          if (this.linenos || this.firebug) this.debugInfo(node);
          this.visit(node);
          break;
        case 'media':
        case 'import':
        case 'atrule':
        case 'supports':
          this.visit(node);
          break;
        case 'comment':
          // only show unsuppressed comments, not already output above
          if (!node.suppress && !hasDeclarations) {
            this.buf += this.out(this.indent + this.visit(node) + '\n', node);
          }
          break;
        case 'charset':
        case 'literal':
        case 'namespace':
          this.buf += this.out(this.visit(node) + '\n', node);
          break;
      }
    }
  };

  /**
   * Visit Keyframes.
   */

  visitKeyframes(node) {
    if (!node.frames) return;

    var prefix = 'official' == node.prefix
      ? ''
      : '-' + node.prefix + '-';

    this.buf += this.out(this.indent + '@' + prefix + 'keyframes '
      + this.visit(node.val)
      + (this.compress ? '{' : ' {\n'), node);

    this.keyframe = true;
    ++this.indents;
    this.visit(node.block);
    --this.indents;
    this.keyframe = false;

    this.buf += this.out(this.indent + '}' + (this.compress ? '' : '\n'));
  };

  /**
   * Visit Media.
   */

  visitMedia(media) {
    var val = media.val;
    if (!media.hasOutput || !val.nodes.length) return;

    this.buf += this.out(this.indent + '@media ', media);
    this.visit(val);
    this.buf += this.out(this.compress ? '{' : ' {\n');
    ++this.indents;
    this.visit(media.block);
    --this.indents;
    this.buf += this.out(this.indent + '}' + (this.compress ? '' : '\n'));
  };

  /**
   * Visit QueryList.
   */

  visitQueryList(queries) {
    for (var i = 0, len = queries.nodes.length; i < len; ++i) {
      this.visit(queries.nodes[i]);
      if (len - 1 != i) this.buf += this.out(',' + (this.compress ? '' : ' '));
    }
  };

  /**
   * Visit Query.
   */

  visitQuery(node) {
    var len = node.nodes.length;
    if (node.predicate) this.buf += this.out(node.predicate + ' ');
    if (node.type) this.buf += this.out(node.type + (len ? ' and ' : ''));
    for (var i = 0; i < len; ++i) {
      var feature = node.nodes[i]
        , str = this.visit(feature);
      // `or` can't be mixed with `and` without parens
      if (feature.condition && !feature.parens
        && (len > 1 || node.type) && ~feature.condition.indexOf('or')) {
        str = '(' + str + ')';
      }
      this.buf += this.out(str);
      if (len - 1 != i) this.buf += this.out(' and ');
    }
  };

  /**
   * Visit Feature.
   */

  visitFeature(node) {
    if (node.condition) {
      var str = node.condition.map(function (part) {
        return 'string' == typeof part ? part : this.visit(part);
      }, this).join(' ');
      return node.parens ? '(' + str + ')' : str;
    } else if (node.range) {
      return '(' + node.range.map(function (part) {
        return 'string' == typeof part ? part : this.visit(part);
      }, this).join(' ') + ')';
    } else if (!node.expr) {
      return node.name;
    } else if (node.expr.isEmpty) {
      return '(' + node.name + ')';
    } else {
      return '(' + node.name + ':' + (this.compress ? '' : ' ') + this.visit(node.expr) + ')';
    }
  };

  /**
   * Visit Import.
   */

  visitImport(imported) {
    this.buf += this.out('@import ' + this.visit(imported.path) + ';\n', imported);
  };

  /**
   * Visit Atrule.
   */

  visitAtrule(atrule) {
    var newline = this.compress ? '' : '\n';

    this.buf += this.out(this.indent + '@' + atrule.type, atrule);

    if (atrule.val) this.buf += this.out(' ' + atrule.val.trim());

    if (atrule.block) {
      if (atrule.block.isEmpty) {
        this.buf += this.out((this.compress ? '' : ' ') + '{}' + newline);
      } else if (atrule.hasOnlyProperties) {
        this.visit(atrule.block);
      } else {
        this.buf += this.out(this.compress ? '{' : ' {\n');
        ++this.indents;
        this.visit(atrule.block);
        --this.indents;
        this.buf += this.out(this.indent + '}' + newline);
      }
    } else {
      this.buf += this.out(';' + newline);
    }
  };

  /**
   * Visit Supports.
   */

  visitSupports(node) {
    if (!node.hasOutput) return;

    this.buf += this.out(this.indent + '@supports ', node);
    this.isCondition = true;
    this.buf += this.out(this.visit(node.condition));
    this.isCondition = false;
    this.buf += this.out(this.compress ? '{' : ' {\n');
    ++this.indents;
    this.visit(node.block);
    --this.indents;
    this.buf += this.out(this.indent + '}' + (this.compress ? '' : '\n'));
  }

  /**
   * Visit Comment.
   */

  visitComment(comment) {
    return this.compress
      ? comment.suppress
        ? ''
        : comment.str
      : comment.str;
  };

  /**
   * Visit Function.
   */

  visitFunction(fn) {
    return fn.name;
  };

  /**
   * Visit Charset.
   */

  visitCharset(charset) {
    return '@charset ' + this.visit(charset.val) + ';';
  };

  /**
   * Visit Namespace.
   */

  visitNamespace(namespace) {
    return '@namespace '
      + (namespace.prefix ? this.visit(namespace.prefix) + ' ' : '')
      + this.visit(namespace.val) + ';';
  };

  /**
   * Visit Literal.
   */

  visitLiteral(lit) {
    var val = lit.val;
    if (lit.css) val = val.replace(/^  /gm, '');
    return val;
  };

  /**
   * Visit Boolean.
   */

  visitBoolean(bool) {
    return bool.toString();
  };

  /**
   * Visit RGBA.
   */

  visitRGBA(rgba) {
    return rgba.toString();
  };

  /**
   * Visit HSLA.
   */

  visitHSLA(hsla) {
    return hsla.rgba.toString();
  };

  /**
   * Visit Unit.
   */

  visitUnit(unit) {
    var type = unit.type || ''
      , n = unit.val
      , float = n != (n | 0);

    // Compress
    if (this.compress) {
      // Return '0' unless the unit isn't a length or is required: `0` isn't
      // a length in math functions, e.g. `clamp(0px, 5vw, 1rem)`, nor once
      // substituted in them, e.g. `--gap: 0px`
      if (0 == n && !this.keepUnits && !unitsOfZero.includes(type.toLowerCase())) return '0';
      // Omit leading '0' on floats
      if (float && n < 1 && n > -1) {
        return round(n).toString().replace('0.', '.') + type;
      }
    }

    return (float ? round(n) : n).toString() + type;

    // without the errors of floating point arithmetic
    function round(n) {
      return parseFloat(n.toFixed(15));
    }
  };

  /**
   * Visit Group.
   */

  visitGroup(group) {
    var stack = this.keyframe ? [] : this.stack
      , comma = this.compress ? ',' : ',\n';

    stack.push(group.nodes);

    // selectors
    if (group.block.hasProperties) {
      var selectors = utils.compileSelectors.call(this, stack)
        , len = selectors.length;

      if (len) {
        if (this.keyframe) comma = this.compress ? ',' : ', ';

        for (var i = 0; i < len; ++i) {
          var selector = selectors[i]
            , last = (i == len - 1);

          // keyframe blocks (10%, 20% { ... })
          if (this.keyframe) selector = i ? selector.trim() : selector;

          this.buf += this.out(selector + (last ? '' : comma), group.nodes[i]);
        }
      } else {
        group.block.lacksRenderedSelectors = true;
      }
    }

    // output block
    this.visit(group.block);
    stack.pop();
  };

  /**
   * Visit Ident.
   */

  visitIdent(ident) {
    return ident.name;
  };

  /**
   * Visit String.
   */

  visitString(string) {
    return this.isURL
      ? string.val
      : string.toString();
  };

  /**
   * Visit Null.
   */

  visitNull(node) {
    return '';
  };

  /**
   * Visit Call.
   */

  visitCall(call) {
    this.isURL = 'url' == call.name;
    var keepUnits = this.keepUnits;
    if (utils.isCssMathFunction(call.name) || ~['var', 'env', 'attr'].indexOf(call.name)) this.keepUnits = true;
    var args = call.args.nodes.map(function (arg) {
      return this.visit(arg);
    }, this).join(this.compress ? ',' : ', ');
    this.keepUnits = keepUnits;
    if (this.isURL) args = quoteURL(args);
    this.isURL = false;
    return call.name + '(' + args + ')';
  };

  /**
   * Visit Expression.
   */

  visitExpression(expr) {
    var buf = []
      , self = this
      , len = expr.nodes.length
      , nodes = expr.nodes.map(function (node) { return self.visit(node); });

    nodes.forEach(function (node, i) {
      var last = i == len - 1;
      buf.push(node);
      if ('/' == nodes[i + 1] || '/' == node) return;
      if (last) return;

      var space = self.isURL || (self.isCondition
        && (')' == nodes[i + 1] || '(' == node))
        ? '' : ' ';

      buf.push(expr.isList
        ? (self.compress ? ',' : ', ')
        : space);
    });

    return buf.join('');
  };

  /**
   * Visit Arguments.
   */

  get visitArguments() {
    return this.visitExpression;
  }

  /**
   * Visit Property.
   */

  visitProperty(prop) {
    var name = (prop.name || prop.segments.join(''))
      , val
      , arr = [];

    // custom properties, and the initial value of `@property`
    this.keepUnits = 0 == name.indexOf('--') || 'initial-value' == name;
    val = this.visit(prop.expr).trim();
    this.keepUnits = false;

    if (name === '@apply') {
      arr.push(
        this.out(this.indent),
        this.out(name + ' ', prop),
        this.out(val, prop.expr),
        this.out(this.compress ? (this.last ? '' : ';') : ';')
      );
      return arr.join('');
    }
    arr.push(
      this.out(this.indent),
      this.out(name + (this.compress ? ':' : ': '), prop),
      this.out(val, prop.expr),
      this.out(this.compress ? (this.last ? '' : ';') : ';')
    );
    return arr.join('');
  };

  /**
   * Debug info.
   */

  debugInfo(node) {
    // imported blocks: their rules have their own debug info
    if ('block' == node.nodeName) return;

    var path = node.filename == 'stdin' ? 'stdin' : fs.realpathSync(node.filename)
      , line = (node.nodes && node.nodes.length ? node.nodes[0].lineno : node.lineno) || 1;

    if (this.linenos) {
      this.buf += '\n/* ' + 'line ' + line + ' : ' + path + ' */\n';
    }

    if (this.firebug) {
      // debug info for firebug, the crazy formatting is needed
      path = 'file\\\:\\\/\\\/' + path.replace(/([.:/\\])/g, function (m) {
        return '\\' + (m === '\\' ? '\/' : m)
      });
      line = '\\00003' + line;
      this.buf += '\n@media -stylus-debug-info'
        + '{filename{font-family:' + path
        + '}line{font-family:' + line + '}}\n';
    }
  }

};
