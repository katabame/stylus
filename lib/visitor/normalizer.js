
/*!
 * Stylus - Normalizer
 * Copyright (c) Automattic <developer.wordpress.com>
 * MIT Licensed
 */

/**
 * Module dependencies.
 */

var Visitor = require('./')
  , nodes = require('../nodes')
  , utils = require('../utils');

/**
 * Check if `node` outputs nothing, e.g. the block of an imported file
 * defining only functions and variables (such as the built-ins).
 *
 * @param {Node} node
 * @return {Boolean}
 * @api private
 */

function isSilent(node) {
  switch (node.nodeName) {
    case 'null':
    case 'expression':
    case 'function':
    case 'unit':
    case 'atblock':
    case 'ident':
      return true;
    case 'block':
      return node.nodes.every(isSilent);
  }
  return false;
}

/**
 * At-rules which bubble up when nested within a selector,
 * like `@media` and `@supports` do.
 */

var bubblingAtrules = [
  'container'
  , 'layer'
  , 'scope'
  , 'starting-style'
  , 'variant' // Tailwind CSS
  , 'document'
  , '-moz-document'
];

module.exports = class Normalizer extends Visitor {
  /**
   * Initialize a new `Normalizer` with the given `root` Node.
   *
   * This visitor implements the first stage of the duel-stage
   * compiler, tasked with stripping the "garbage" from
   * the evaluated nodes, ditching null rules, resolving
   * ruleset selectors etc. This step performs the logic
   * necessary to facilitate the "@extend" functionality,
   * as these must be resolved _before_ buffering output.
   *
   * @param {Node} root
   * @api public
   */

  constructor(root, options) {
    super(root);
    options = options || {};
    this.hoist = options['hoist atrules'];
    this.stack = [];
    this.map = Object.create(null);
    this.imports = [];
    this.extending = [];
    // imports and the `@layer` statements before the first rule
    // (where CSS allows them among imports), in source order
    this.hoisted = [];
    this.prelude = true;
  }

  /**
   * Normalize the node tree.
   *
   * @return {Node}
   * @api private
   */

  normalize() {
    var ret = this.visit(this.root);

    if (this.hoist) {
      // hoist @import, with the `@layer` statements preceding them,
      // as the order in which layers first appear is their priority
      if (this.imports.length) {
        var last = 0;
        this.hoisted.forEach(function (node, i) {
          if ('import' == node.nodeName) last = i;
        });
        var moved = this.hoisted.slice(0, last + 1)
          .concat(this.imports.filter(function (node) {
            return !~this.hoisted.indexOf(node);
          }, this));
        ret.nodes = moved.concat(ret.nodes.filter(function (node) {
          return !~moved.indexOf(node);
        }));
      }

      // hoist @charset
      if (this.charset) ret.nodes = [this.charset].concat(ret.nodes);
    }

    return ret;
  };

  /**
   * Bubble up the given `node`.
   *
   * @param {Node} node
   * @api private
   */

  bubble(node) {
    var props = []
      , other = []
      , self = this;

    function filterProps(block) {
      block.nodes.forEach(function (node) {
        node = self.visit(node);

        switch (node.nodeName) {
          case 'property':
            props.push(node);
            break;
          case 'block':
            filterProps(node);
            break;
          default:
            other.push(node);
        }
      });
    }

    filterProps(node.block);

    if (props.length) {
      var selector = new nodes.Selector([new nodes.Literal('&')]);
      selector.lineno = node.lineno;
      selector.column = node.column;
      selector.filename = node.filename;
      selector.val = '&';

      var group = new nodes.Group;
      group.lineno = node.lineno;
      group.column = node.column;
      group.filename = node.filename;

      var block = new nodes.Block(node.block, group);
      block.lineno = node.lineno;
      block.column = node.column;
      block.filename = node.filename;

      props.forEach(function (prop) {
        block.push(prop);
      });

      group.push(selector);
      group.block = block;

      node.block.nodes = [];
      node.block.push(group);
      other.forEach(function (n) {
        node.block.push(n);
      });

      var group = this.closestGroup(node.block);
      if (group) node.group = group.clone();

      node.bubbled = true;
    }
  };

  /**
   * Return group closest to the given `block`.
   *
   * @param {Block} block
   * @return {Group}
   * @api private
   */

  closestGroup(block) {
    var parent = block.parent
      , node;
    while (parent && (node = parent.node)) {
      if ('group' == node.nodeName) return node;
      parent = node.block && node.block.parent;
    }
  };

  /**
   * Visit Root.
   */

  visitRoot(block) {
    var ret = new nodes.Root
      , node;

    for (var i = 0; i < block.nodes.length; ++i) {
      node = block.nodes[i];
      switch (node.nodeName) {
        case 'null':
        case 'expression':
        case 'function':
        case 'unit':
        case 'atblock':
          continue;
        default:
          this.rootIndex = i;
          if ('atrule' == node.nodeName && 'layer' == node.type && !node.block) {
            if (this.prelude) this.hoisted.push(node);
          } else if (!~['import', 'charset', 'comment'].indexOf(node.nodeName) && !isSilent(node)) {
            this.prelude = false;
          }
          ret.push(this.visit(node));
      }
    }

    return ret;
  };

  /**
   * Visit Property.
   */

  visitProperty(prop) {
    this.visit(prop.expr);
    return prop;
  };

  /**
   * Visit Expression.
   */

  visitExpression(expr) {
    expr.nodes = expr.nodes.map(function (node) {
      // returns `block` literal if mixin's block
      // is used as part of a property value
      if ('block' == node.nodeName) {
        var literal = new nodes.Literal('block');
        literal.lineno = expr.lineno;
        literal.column = expr.column;
        return literal;
      }
      return node;
    });
    return expr;
  };

  /**
   * Visit Block.
   */

  visitBlock(block) {
    var node;

    // nested media queries can be inserted while visiting
    if (block.hasProperties) {
      for (var i = 0; i < block.nodes.length; ++i) {
        node = block.nodes[i];
        switch (node.nodeName) {
          case 'null':
          case 'expression':
          case 'function':
          case 'group':
          case 'unit':
          case 'atblock':
            continue;
          default:
            block.nodes[i] = this.visit(node);
        }
      }
    }

    // nesting
    for (var i = 0; i < block.nodes.length; ++i) {
      node = block.nodes[i];
      block.nodes[i] = this.visit(node);
    }

    return block;
  };

  /**
   * Visit Group.
   */

  visitGroup(group) {
    var stack = this.stack
      , map = this.map
      , parts;

    // normalize interpolated selectors with comma
    var normalized = [];
    group.nodes.forEach(function (selector) {
      if (!~selector.val.indexOf(',')) return normalized.push(selector);
      if (~selector.val.indexOf('\\,')) {
        selector.val = selector.val.replace(/\\,/g, ',');
        return normalized.push(selector);
      }
      parts = utils.splitTopLevel(selector.val, ',');
      if (1 == parts.length) return normalized.push(selector);
      var root = '/' == selector.val.charAt(0)
        , part, s;
      for (var k = 0, len = parts.length; k < len; ++k) {
        part = parts[k].trim();
        if (root && k > 0 && !~part.indexOf('&')) {
          part = '/' + part;
        }
        s = new nodes.Selector([new nodes.Literal(part)]);
        s.val = part;
        s.block = group.block;
        normalized.push(s);
      }
    });
    group.nodes = normalized;
    stack.push(group.nodes);

    var selectors = utils.compileSelectors(stack, true);

    // map for extension lookup
    selectors.forEach(function (selector) {
      map[selector] = map[selector] || [];
      map[selector].push(group);
    });

    // extensions
    this.extend(group, selectors);

    stack.pop();
    return group;
  };

  /**
   * Visit Function.
   */

  visitFunction() {
    return nodes.null;
  };

  /**
   * Visit Media.
   */

  visitMedia(media) {
    var medias = []
      , group = this.closestGroup(media.block)
      , parent;

    function mergeQueries(block) {
      block.nodes.forEach(function (node, i) {
        switch (node.nodeName) {
          case 'media':
            var merged = media.val.merge(node.val);
            // kept nested, e.g. `@media (hover)` within `@media not print`,
            // with the media queries it contains
            if (!merged) {
              keepNested(node);
              break;
            }
            node.val = merged;
            medias.push(node);
            block.nodes[i] = nodes.null;
            break;
          case 'block':
            mergeQueries(node);
            break;
          // merging would move the media query out of the at-rule, e.g.
          // `@media print { @layer a { @media (hover) { ... } } }`
          case 'atrule':
          case 'supports':
            if (node.block) markNested(node.block);
            break;
          default:
            if (node.block && node.block.nodes)
              mergeQueries(node.block);
        }
      });
    }

    if (!media.nested) mergeQueries(media.block);
    this.bubble(media);

    if (medias.length) {
      // right after the parent media, to keep the order of the rules:
      // all of them before visiting them, which inserts their own
      // nested media right after them
      if (group) {
        var siblings = group.block.nodes
          , at = siblings.indexOf(media);
        medias.forEach(function (node) {
          if (~at) siblings.splice(++at, 0, node);
          else siblings.push(node);
        });
      }
      medias.forEach(function (node) {
        if (!group) this.root.nodes.splice(++this.rootIndex, 0, node);
        node = this.visit(node);
        parent = node.block.parent;
        if (node.bubbled && node.group && (!group || 'group' == parent.node.nodeName)) {
          node.group.block = node.block.nodes[0].block;
          node.block.nodes[0] = node.group;
        }
      }, this);
    }
    return media;
  };

  /**
   * Visit Supports.
   */

  visitSupports(node) {
    keepMediaNested(node.block);
    this.bubble(node);
    return node;
  };

  /**
   * Visit Atrule.
   */

  visitAtrule(node) {
    if (node.block) keepMediaNested(node.block);
    // conditional group rules nested within a selector
    // wrap their properties with the parent selector
    if (node.block
      && ~bubblingAtrules.indexOf(node.type)
      && this.closestGroup(node.block)) {
      this.bubble(node);
    } else if (node.block) {
      node.block = this.visit(node.block);
    }
    return node;
  };

  /**
   * Visit Keyframes.
   */

  visitKeyframes(node) {
    var frames = node.block.nodes.filter(function (frame) {
      return frame.block && frame.block.hasProperties;
    });
    node.frames = frames.length;
    return node;
  };

  /**
   * Visit Import.
   */

  visitImport(node) {
    this.imports.push(node);
    this.hoisted.push(node);
    return this.hoist ? nodes.null : node;
  };

  /**
   * Visit Charset.
   */

  visitCharset(node) {
    this.charset = node;
    return this.hoist ? nodes.null : node;
  };

  /**
   * Apply `group` extensions.
   *
   * @param {Group} group
   * @param {Array} selectors
   * @api private
   */

  extend(group, selectors) {
    var map = this.map
      , self = this
      , parent = this.closestGroup(group.block);

    // groups being extended: those extending themselves or each other
    // would be extended forever
    this.extending.push(group);

    group.extends.forEach(function (extend) {
      var groups = map[extend.selector];
      if (!groups) {
        if (extend.optional) return;
        groups = self._checkForPrefixedGroups(extend.selector);
        if (!groups) {
          var err = new Error('Failed to @extend "' + extend.selector + '"');
          err.lineno = extend.lineno;
          err.column = extend.column;
          throw err;
        }
      }
      selectors.forEach(function (selector) {
        var node = new nodes.Selector;
        node.val = selector;
        node.inherits = false;
        groups.forEach(function (group) {
          if (~self.extending.indexOf(group)) return;
          // prevent recursive extend
          if (!parent || (parent != group)) self.extend(group, selectors);
          group.push(node);
        });
      });
    });

    this.extending.pop();
    group.block = this.visit(group.block);
  };

  _checkForPrefixedGroups(selector) {
    var prefix = [];
    var map = this.map;
    var result = null;
    for (var i = 0; i < this.stack.length; i++) {
      var stackElementArray = this.stack[i];
      var stackElement = stackElementArray[0];
      prefix.push(stackElement.val);
      var fullSelector = prefix.join(" ") + " " + selector;
      result = map[fullSelector];
      if (result)
        break;
    }
    return result;
  };
};

/**
 * Mark the `media` and the media queries within it as nested
 * in their parent media query, rather than merged with it.
 *
 * @param {Media} media
 * @api private
 */

function keepNested(media) {
  media.nested = true;
  markNested(media.block);
}

/**
 * Mark the media queries within `block` as nested.
 *
 * @param {Block} block
 * @api private
 */

function markNested(block) {
  block.nodes.forEach(function (node) {
    if ('media' == node.nodeName) node.nested = true;
    if (node.block && node.block.nodes) markNested(node.block);
    else if ('block' == node.nodeName) markNested(node);
  });
}

/**
 * Keep the media queries nested in those directly within the `block` of an
 * at-rule, e.g. `@layer a { @media print { @media (hover) { ... } } }`:
 * merging would move them out of the at-rule.
 *
 * @param {Block} block
 * @api private
 */

function keepMediaNested(block) {
  block.nodes.forEach(function (node) {
    if ('media' == node.nodeName) keepNested(node);
    else if ('block' == node.nodeName) keepMediaNested(node);
  });
}
