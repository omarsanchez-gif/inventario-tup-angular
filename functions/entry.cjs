// Firebase establece FUNCTION_TARGET al iniciar una instancia y lo omite al descubrir el catálogo.
switch (process.env.FUNCTION_TARGET) {
  case 'bootstrapAuthorization':
  case 'listAuthorizedUsers':
  case 'setAuthorizedUserPermissions':
    module.exports = {
      [process.env.FUNCTION_TARGET]: require('./lib/users.bundle.mjs')[process.env.FUNCTION_TARGET],
    };
    break;
  case 'listMaintenanceVisits':
    module.exports = require('./lib/list-maintenance-visits.callable.js');
    break;
  case 'manageMaintenanceSchedule':
    module.exports = require('./lib/maintenance-schedule.callable.js');
    break;
  case 'manageInventoryCustody':
    module.exports = require('./lib/inventory-custody.callable.js');
    break;
  case 'getInventoryAssetThumbnails':
    module.exports = require('./lib/inventory-thumbnails.callable.js');
    break;
  case 'updateInventoryAssetStatus':
    module.exports = require('./lib/inventory-status.bundle.mjs');
    break;
  case 'createInventoryAsset':
  case 'getInventoryAssetCreateCatalogs':
    module.exports = {
      [process.env.FUNCTION_TARGET]: require('./lib/inventory-create.bundle.mjs')[
        process.env.FUNCTION_TARGET
      ],
    };
    break;
  case 'manageResponsivaSettings':
    module.exports = require('./lib/responsiva-settings.callable.js');
    break;
  case 'manageResponsivaPdf':
    module.exports = require('./lib/responsiva-pdf.callable.js');
    break;
  case 'listResponsivas':
    module.exports = require('./lib/list-responsivas.callable.js');
    break;
  case 'listInventoryAssets':
    module.exports = require('./lib/list-inventory.bundle.mjs');
    break;
  case 'listAreas':
    module.exports = require('./lib/list-areas.bundle.mjs');
    break;
  case 'listCampuses':
    module.exports = require('./lib/list-campuses.bundle.mjs');
    break;
  case 'listCategories':
    module.exports = require('./lib/list-categories.bundle.mjs');
    break;
  case 'listManufacturers':
    module.exports = require('./lib/list-manufacturers.bundle.mjs');
    break;
  case 'listAssetModels':
    module.exports = require('./lib/list-asset-models.bundle.mjs');
    break;
  default:
    module.exports = require('./lib/index.js');
}
