// Firebase establece FUNCTION_TARGET al iniciar una instancia y lo omite al descubrir el catálogo.
switch (process.env.FUNCTION_TARGET) {
  case 'listCategories':
    module.exports = require('./lib/list-categories.bundle.mjs');
    break;
  case 'listManufacturers':
    module.exports = require('./lib/list-manufacturers.bundle.mjs');
    break;
  default:
    module.exports = require('./lib/index.js');
}
