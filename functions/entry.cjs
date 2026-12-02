// Firebase usa FUNCTION_TARGET en cada instancia y lo omite al descubrir las funciones.
module.exports =
  process.env.FUNCTION_TARGET === 'listCategories'
    ? require('./lib/list-categories.callable.js')
    : require('./lib/index.js');
