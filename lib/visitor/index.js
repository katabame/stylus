
/*!
 * Stylus - Visitor
 * Copyright (c) Automattic <developer.wordpress.com>
 * MIT Licensed
 */

/**
 * Visit method names by node constructor, e.g. `visitBlock`.
 */

var methods = new Map();

module.exports = class Visitor {
  /**
   * Initialize a new `Visitor` with the given `root` Node.
   *
   * @param {Node} root
   * @api private
   */

  constructor(root) {
    this.root = root;
  }

  /**
   * Visit the given `node`.
   *
   * @param {Node|Array} node
   * @api public
   */

  visit(node, fn) {
    var method = methods.get(node.constructor);
    if (!method) methods.set(node.constructor, method = 'visit' + node.constructor.name);
    if (this[method]) return this[method](node);
    return node;
  };
};
