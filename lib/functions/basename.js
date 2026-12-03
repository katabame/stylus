var utils = require('../utils')
  , path = require('path');

/**
 * Return the basename of `path`.
 *
 * @param {String} path
 * @return {String}
 * @api public
 */

function basename(p, ext){
  utils.assertString(p, 'path');
  if (ext) utils.assertString(ext, 'ext');
  return path.basename(p.string, ext && ext.string);
};
basename.params = ['p', 'ext'];
module.exports = basename;
