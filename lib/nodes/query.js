
/*!
 * Stylus - Query
 * Copyright (c) Automattic <developer.wordpress.com>
 * MIT Licensed
 */

/**
 * Module dependencies.
 */

var Node = require('./node');

/**
 * Result of `Query#merge()` when the queries can't be merged into one,
 * e.g. `not print` and `(hover)`: the inner `@media` is nested in the
 * outer one instead.
 */

var UNREPRESENTABLE = {};

module.exports = class Query extends Node {
  /**
   * Initialize a new `Query`.
   *
   * @api public
   */

  constructor() {
    super();
    this.nodes = [];
    this.type = '';
    this.predicate = '';
  }

  /**
   * Return a clone of this node.
   * 
   * @return {Node}
   * @api public
   */

  clone(parent) {
    var clone = new Query;
    clone.predicate = this.predicate;
    clone.type = this.type;
    for (var i = 0, len = this.nodes.length; i < len; ++i) {
      clone.push(this.nodes[i].clone(parent, clone));
    }
    clone.lineno = this.lineno;
    clone.column = this.column;
    clone.filename = this.filename;
    return clone;
  };

  /**
   * Push the given `feature`.
   *
   * @param {Feature} feature
   * @api public
   */

  push(feature) {
    this.nodes.push(feature);
  };

  /**
   * Return resolved type of this query.
   *
   * @return {String}
   * @api private
   */

  get resolvedType() {
    if (this.type) {
      return this.type.nodeName
        ? this.type.string
        : this.type;
    }
  };

  /**
   * Return resolved predicate of this query.
   *
   * @return {String}
   * @api private
   */

  get resolvedPredicate() {
    if (this.predicate) {
      return this.predicate.nodeName
        ? this.predicate.string
        : this.predicate;
    }
  };

  /**
   * Merges this query with the `other`: `undefined` if no media
   * matches both, `UNREPRESENTABLE` if they can't be a single query.
   *
   * @param {Query} other
   * @return {Query|Object}
   * @api private
   */

  merge(other) {
    var query = new Query
      , p1 = this.resolvedPredicate
      , p2 = other.resolvedPredicate
      , t1 = this.resolvedType
      , t2 = other.resolvedType
      , all1 = matchesAllTypes(t1)
      , all2 = matchesAllTypes(t2)
      , sameType = (all1 && all2) || lower(t1) == lower(t2)
      , not1 = 'not' == p1
      , not2 = 'not' == p2
      , type, pred, nodes;

    // As Sass does
    if (not1 != not2) {
      var negative = not1 ? this : other
        , positive = not1 ? other : this;
      if (sameType) {
        // `not screen and (color)` within `screen and (color)` is empty,
        // `not print` within `(hover)` can't be a single query
        return contains(positive.nodes, negative.nodes) ? undefined : UNREPRESENTABLE;
      }
      // "not print" within "all": "all but print"
      if (all1 || all2) return UNREPRESENTABLE;
      // `not print` within `screen` is `screen`
      pred = positive.resolvedPredicate;
      type = positive.resolvedType;
      nodes = positive.nodes.slice();
    } else if (not1) {
      // CSS can't say "neither screen nor print"
      if (!sameType) return UNREPRESENTABLE;
      var more = this.nodes.length > other.nodes.length ? this.nodes : other.nodes
        , fewer = more == this.nodes ? other.nodes : this.nodes;
      if (!contains(more, fewer)) return UNREPRESENTABLE;
      // the narrower one negates fewer features: `not screen`
      // within `not screen and (color)` is `not screen`
      pred = 'not';
      type = t1 || t2;
      nodes = fewer.slice();
    } else if (!all1 && !all2 && !sameType) {
      // `screen` within `print`
      return;
    } else {
      pred = p1 || p2;
      type = all1 ? t2 || t1 : t1;
      nodes = this.nodes.concat(other.nodes);
    }
    query.predicate = pred;
    query.type = type;
    query.nodes = nodes;
    return query;
  };

  /**
   * Return "<a> and <b> and <c>"
   *
   * @return {String}
   * @api public
   */

  toString() {
    var pred = this.predicate ? this.predicate + ' ' : ''
      , type = this.type || ''
      , len = this.nodes.length
      , str = pred + type;
    if (len) {
      str += (type && ' and ') + this.nodes.map(function (expr) {
        return expr.toString();
      }).join(' and ');
    }
    return str;
  };

  /**
   * Return a JSON representation of this node.
   *
   * @return {Object}
   * @api public
   */

  toJSON() {
    return {
      __type: 'Query',
      predicate: this.predicate,
      type: this.type,
      nodes: this.nodes,
      lineno: this.lineno,
      column: this.column,
      filename: this.filename
    };
  };
};

module.exports.UNREPRESENTABLE = UNREPRESENTABLE;

/**
 * Check if the media `type` matches all the media types.
 */

function matchesAllTypes(type) {
  return !type || 'all' == lower(type);
}

function lower(type) {
  return type && type.toLowerCase();
}

/**
 * Check if the features `a` contain all the features `b`.
 */

function contains(a, b) {
  a = a.map(String);
  return b.every(function (feature) {
    return ~a.indexOf(String(feature));
  });
}
