/*!
 * Stylus - CSS to Stylus conversion
 * Copyright (c) Automattic <developer.wordpress.com>
 * MIT Licensed
 */

/**
 * Convert the given `css` to Stylus source.
 *
 * @param {String} css
 * @return {String}
 * @api public
 */

module.exports = function (css) {
  return new Converter(css).stylus();
};

/**
 * Initialize a new `Converter` with the given `css`.
 *
 * @param {String} css
 * @api private
 */

class Converter {
  constructor(css) {
    var { parse } = require('@adobe/css-tools');
    this.css = css;
    this.root = parse(css, { position: false });
    this.indents = 0;
  }


  /**
   * Convert to Stylus.
   *
   * @return {String}
   * @api private
   */

  stylus() {
    return this.visitRules(this.root.stylesheet.rules);
  };

  /**
   * Return indent string.
   *
   * @return {String}
   * @api private
   */

  get indent() {
    return Array(this.indents + 1).join('  ');
  };

  /**
   * Visit `node`.
   *
   * @param {*} node
   * @return {String}
   * @api private
   */

  visit(node) {
    if (isEmpty(node)) return '';
    switch (node.type) {
      case 'rule':
      case 'comment':
      case 'charset':
      case 'namespace':
      case 'media':
      case 'import':
      case 'document':
      case 'keyframes':
      case 'page':
      case 'host':
      case 'supports':
        var name = node.type[0].toUpperCase() + node.type.slice(1);
        return this['visit' + name](node);
      case 'font-face':
        return this.visitFontFace(node);
      case 'declaration':
        return this.visitDeclaration(node);
      default:
        // @layer, @container, @scope, @property, @starting-style...
        return this.visitAtrule(node);
    }
  };

  /**
   * Visit any other at-rule `node`, with its prelude and its body
   * of rules and/or declarations.
   *
   * @param {Node} node
   * @return {String}
   * @api private
   */

  visitAtrule(node) {
    var name = 'at-rule' == node.type ? node.name : node.type
      , prelude;

    switch (node.type) {
      case 'at-rule':
        prelude = node.prelude;
        break;
      case 'custom-media':
        prelude = node.name + ' ' + node.media;
        break;
      case 'page-margin-box':
        // @top-left... within @page
        name = node.name;
        break;
      default:
        prelude = [node.layer, node.container, node.scope, node.fontFamily, node.name]
          .filter(function (val) { return 'string' == typeof val; })[0];
    }

    var buf = this.indent + '@' + name + (prelude ? ' ' + oneLine(prelude) : '') + '\n';
    ++this.indents;
    if (node.rules) buf += this.visitRules(node.rules);
    if (node.declarations) buf += this.visitDeclarations(node.declarations);
    --this.indents;
    return buf;
  };

  /**
   * Visit the declarations of a block, which may contain
   * nested rules and at-rules (CSS nesting).
   *
   * @param {Array} nodes
   * @return {String}
   * @api private
   */

  visitDeclarations(nodes) {
    var buf = '';
    for (var i = 0, len = nodes.length; i < len; ++i) {
      buf += this.visit(nodes[i]);
    }
    return buf;
  };

  /**
   * Visit the rules on `node`.
   *
   * @param {Array} node
   * @return {String}
   * @api private
   */

  visitRules(node) {
    var buf = '';
    for (var i = 0, len = node.length; i < len; ++i) {
      buf += this.visit(node[i]);
    }
    return buf;
  };

  /**
   * Visit FontFace `node`.
   *
   * @param {FontFace} node
   * @return {String}
   * @api private
   */

  visitFontFace(node) {
    var buf = this.indent + '@font-face';
    buf += '\n';
    ++this.indents;
    for (var i = 0, len = node.declarations.length; i < len; ++i) {
      buf += this.visitDeclaration(node.declarations[i]);
    }
    --this.indents;
    return buf;
  };

  /**
   * Visit Media `node`.
   *
   * @param {Media} node
   * @return {String}
   * @api private
   */

  visitMedia(node) {
    var buf = this.indent + '@media ' + node.media;
    buf += '\n';
    ++this.indents;
    buf += this.visitRules(node.rules);
    --this.indents;
    return buf;
  };

  /**
   * Visit Declaration `node`.
   *
   * @param {Declaration} node
   * @return {String}
   * @api private
   */

  visitDeclaration(node) {
    if ('comment' == node.type) {
      return this.visitComment(node);
    } else if ('declaration' != node.type) {
      // nested rule or at-rule (CSS nesting)
      return this.visit(node);
    } else {
      var buf = this.indent + node.property + ': ' + oneLine(node.value) + '\n';
      return buf;
    }
  };

  /**
   * Visit Rule `node`.`
   *
   * @param {Rule} node
   * @return {String}
   * @api private
   */

  visitRule(node) {
    var buf = this.indent + node.selectors.map(escapeSelector).join(',\n' + this.indent) + '\n';
    ++this.indents;
    for (var i = 0, len = node.declarations.length; i < len; ++i) {
      buf += this.visitDeclaration(node.declarations[i]);
    }
    --this.indents;
    return buf + '\n';
  };

  /**
   * Visit Comment `node`.`
   *
   * @param {Comment} node
   * @return {String}
   * @api private
   */

  visitComment(node) {
    var buf = this.indent + '/*' + node.comment + '*/';
    return buf + '\n';
  };

  /**
   * Visit Charset `node`.`
   *
   * @param {Charset} node
   * @return {String}
   * @api private
   */

  visitCharset(node) {
    var buf = this.indent + '@charset ' + node.charset;
    return buf + '\n';
  };

  /**
   * Visit Namespace `node`.`
   *
   * @param {Namespace} node
   * @return {String}
   * @api private
   */

  visitNamespace(node) {
    var buf = this.indent + '@namespace ' + node.namespace;
    return buf + '\n';
  };

  /**
   * Visit Import `node`.`
   *
   * @param {Import} node
   * @return {String}
   * @api private
   */

  visitImport(node) {
    var buf = this.indent + '@import ' + node.import;
    return buf + '\n';
  };

  /**
   * Visit Document `node`.`
   *
   * @param {Document} node
   * @return {String}
   * @api private
   */

  visitDocument(node) {
    var buf = this.indent + '@' + node.vendor + 'document ' + node.document;
    buf += '\n';
    ++this.indents;
    buf += this.visitRules(node.rules);
    --this.indents;
    return buf;
  };

  /**
   * Visit Keyframes `node`.`
   *
   * @param {Keyframes} node
   * @return {String}
   * @api private
   */

  visitKeyframes(node) {
    var buf = this.indent + '@' + (node.vendor || '') + 'keyframes ' + node.name;
    buf += '\n';
    ++this.indents;
    for (var i = 0, len = node.keyframes.length; i < len; ++i) {
      buf += this.visitKeyframe(node.keyframes[i]);
    }
    --this.indents;
    return buf;
  };

  /**
   * Visit Keyframe `node`.`
   *
   * @param {Keyframe} node
   * @return {String}
   * @api private
   */

  visitKeyframe(node) {
    if (isEmpty(node)) return '';
    var buf = this.indent + node.values.join(', ');
    buf += '\n';
    ++this.indents;
    for (var i = 0, len = node.declarations.length; i < len; ++i) {
      buf += this.visitDeclaration(node.declarations[i]);
    }
    --this.indents;
    return buf;
  };

  /**
   * Visit Page `node`.`
   *
   * @param {Page} node
   * @return {String}
   * @api private
   */

  visitPage(node) {
    var buf = this.indent + '@page' + (node.selectors.length ? ' ' + node.selectors.join(', ') : '');
    buf += '\n';
    ++this.indents;
    for (var i = 0, len = node.declarations.length; i < len; ++i) {
      buf += this.visitDeclaration(node.declarations[i]);
    }
    --this.indents;
    return buf;
  };

  /**
   * Visit Supports `node`.`
   *
   * @param {Supports} node
   * @return {String}
   * @api private
   */

  visitSupports(node) {
    var buf = this.indent + '@supports ' + node.supports;
    buf += '\n';
    ++this.indents;
    buf += this.visitRules(node.rules);
    --this.indents;
    return buf;
  };

  /**
   * Visit Host `node`.`
   *
   * @param {Host} node
   * @return {String}
   * @api private
   */

  visitHost(node) {
    var buf = this.indent + '@host';
    buf += '\n';
    ++this.indents;
    buf += this.visitRules(node.rules);
    --this.indents;
    return buf;
  };
}

/**
 * Check if `node` is a block without content, which can't be written in
 * the indented syntax and has no effect, except for the order of `@layer`.
 *
 * @param {Node} node
 * @return {Boolean}
 * @api private
 */

function isEmpty(node) {
  var body = node.rules || node.declarations || node.keyframes;
  return !!body && 'layer' != node.type && body.every(isEmpty);
}

/**
 * Escape the backslashes of `selector`, e.g. `.sm\:flex`, as Stylus removes
 * single ones, but for those within strings. The escaped character is escaped
 * too when Stylus would interpret it, e.g. `.\@sm`.
 *
 * @param {String} selector
 * @return {String}
 * @api private
 */

function escapeSelector(selector) {
  return selector.replace(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\\(.)/g, function (match, quoted, ch) {
    if (quoted) return quoted;
    // `\&`, `\^` and `\,` are unescaped once more when nesting selectors
    if (/[&^,]/.test(ch)) return '\\\\\\\\\\' + ch;
    return (/[\w:.\/[\]-]/.test(ch) ? '\\\\' : '\\\\\\') + ch;
  });
}

/**
 * Join the lines of a multi-line value, which would break the
 * indented syntax, keeping strings as is.
 *
 * @param {String} str
 * @return {String}
 * @api private
 */

function oneLine(str) {
  return String(str).replace(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\s*\n\s*/g, function (match, quoted) {
    return quoted || ' ';
  }).trim();
}
