
/**
 * Module dependencies.
 */

var Visitor = require('./')
  , Parser = require('../parser')
  , nodes = require('../nodes')
  , utils = require('../utils')
  , dirname = require('path').dirname
  , fs = require('fs');

module.exports = class DepsResolver extends Visitor {
  /**
   * Initialize a new `DepsResolver` with the given `root` Node
   * and the `options`.
   *
   * @param {Node} root
   * @param {Object} options
   * @api private
   */

  constructor(root, options) {
    super(root)
    this.filename = options.filename;
    this.paths = (options.paths || []).slice();
    this.paths.push(dirname(options.filename || '.'));
    this.options = options;
    this.functions = Object.create(null);
    this.visited = new Set;
    this.deps = [];
  }


  visit(node) {
    switch (node.nodeName) {
      case 'root':
      case 'block':
      case 'expression':
        this.visitRoot(node);
        break;
      case 'group':
      case 'media':
      case 'atblock':
      case 'atrule':
      case 'keyframes':
      case 'each':
      case 'supports':
        // statements like `@layer a, b;` have no block
        if (node.block) this.visit(node.block);
        break;
      default:
        super.visit(node);
    }
  };

  /**
   * Visit Root.
   */

  visitRoot(block) {
    for (var i = 0, len = block.nodes.length; i < len; ++i) {
      this.visit(block.nodes[i]);
    }
  };

  /**
   * Visit Ident.
   */

  visitIdent(ident) {
    this.visit(ident.val);
  };

  /**
   * Visit If.
   */

  visitIf(node) {
    this.visit(node.block);
    this.visit(node.cond);
    for (var i = 0, len = node.elses.length; i < len; ++i) {
      this.visit(node.elses[i]);
    }
  };

  /**
   * Visit Function.
   */

  visitFunction(fn) {
    // imports within functions are relative to the file defining them
    this.functions[fn.name] = { block: fn.block, dir: this.paths[this.paths.length - 1] };
  };

  /**
   * Visit Call.
   */

  visitCall(call) {
    var fn = this.functions[call.name];
    // once per function, which may call itself (recursion)
    if (fn && !this.visited.has(fn.block)) {
      this.visited.add(fn.block);
      this.paths.push(fn.dir);
      this.visit(fn.block);
      this.paths.pop();
    }
    if (call.block) this.visit(call.block);
  };

  /**
   * Visit Import.
   */

  visitImport(node) {
    // If it's a url() call, skip
    if (node.path.first.name === 'url') return;

    // the path of `@import dir + '/file'` is only known once evaluated
    var first = node.path.first
      , path = first.val && !first.val.isNull ? first.val : first.name
      , literal, found, name;

    if (!path) return;
    name = path;

    literal = /\.css(?:"|$)/.test(path);

    // support optional .styl
    if (!literal && !/\.styl$/i.test(path)) {
      path += '.styl';
    }

    // Lookup
    found = utils.find(path, this.paths, this.filename);

    // support optional index
    if (!found) found = utils.lookupIndex(name, this.paths, this.filename);

    if (!found) return;

    this.deps = this.deps.concat(found);

    if (literal) return;

    // nested imports
    for (var i = 0, len = found.length; i < len; ++i) {
      var file = found[i]
        , dir = dirname(file)
        , str = fs.readFileSync(file, 'utf-8')
        , block = new nodes.Block
        , parser = new Parser(str, utils.merge({ root: block }, this.options));

      this.paths.push(dir);

      try {
        block = parser.parse();
      } catch (err) {
        err.filename = file;
        err.lineno = parser.lexer.lineno;
        err.column = parser.lexer.column;
        err.input = str;
        throw err;
      }

      this.visit(block);
      this.paths.pop();
    }
  };

  /**
   * Get dependencies.
   */

  resolve() {
    this.visit(this.root);
    return utils.uniq(this.deps);
  };
};
