import { getStorage } from 'firebase-admin/storage';
import { onCall } from 'firebase-functions/v2/https';

import {
  createArea as createAreaRecord,
  deleteArea as deleteAreaRecord,
  getAreaCatalogs as getAreaCatalogRecords,
  reconcileAreaCounts as reconcileAreaCountRecords,
  setAreaStatus as setAreaRecordStatus,
  updateArea as updateAreaRecord,
} from './admin-areas.js';
import {
  createAssetModel as createAssetModelRecord,
  deleteAssetModel as deleteAssetModelRecord,
  getAssetModelCatalogs as getAssetModelCatalogRecords,
  setAssetModelStatus as setAssetModelRecordStatus,
  updateAssetModel as updateAssetModelRecord,
} from './admin-asset-models.js';
import {
  getAssetModelImageAccess as getAssetModelImageAccessRecord,
  removeAssetModelImage as removeAssetModelImageRecord,
  setAssetModelImage as setAssetModelImageRecord,
  type AssetModelImageDependencies,
} from './asset-model-images.js';
import {
  createCategory as createCategoryRecord,
  deleteCategory as deleteCategoryRecord,
  setCategoryStatus as setCategoryRecordStatus,
  updateCategory as updateCategoryRecord,
} from './admin-categories.js';
import {
  createCampus as createCampusRecord,
  deleteCampus as deleteCampusRecord,
  setCampusStatus as setCampusRecordStatus,
  updateCampus as updateCampusRecord,
} from './admin-campuses.js';
import {
  createManufacturer as createManufacturerRecord,
  deleteManufacturer as deleteManufacturerRecord,
  setManufacturerStatus as setManufacturerRecordStatus,
  updateManufacturer as updateManufacturerRecord,
} from './admin-manufacturers.js';
import { adminIdentity, firestore } from './authorization-runtime.js';
import { categoryDependencies, executeCategories } from './category-runtime.js';
import { areaDependencies, executeAreas } from './area-runtime.js';
import { campusDependencies, executeCampuses } from './campus-runtime.js';
import { assetModelDependencies, executeAssetModels } from './asset-model-runtime.js';
import { createAssetModelImagesService } from './firebase-asset-model-images.service.js';
import { manufacturerDependencies, executeManufacturers } from './manufacturer-runtime.js';

const assetModelImagesService = createAssetModelImagesService(firestore, getStorage().bucket());
const options = {
  invoker: 'public' as const,
  maxInstances: 20,
  region: 'us-central1' as const,
};

function assetModelImageDependencies(): AssetModelImageDependencies {
  return { ...assetModelDependencies(), images: assetModelImagesService };
}

export {
  bootstrapAuthorization,
  listAuthorizedUsers,
  createAuthorizedUser,
  updateAuthorizedUser,
  setAuthorizedUserStatus,
  setAuthorizedUserPermissions,
  deleteAuthorizedUser,
} from './users.callable.js';

export { listCategories } from './list-categories.callable.js';

export const createCategory = onCall(options, async (request) =>
  executeCategories(() =>
    createCategoryRecord(adminIdentity(request.auth), request.data, categoryDependencies()),
  ),
);

export const updateCategory = onCall(options, async (request) =>
  executeCategories(() =>
    updateCategoryRecord(adminIdentity(request.auth), request.data, categoryDependencies()),
  ),
);

export const setCategoryStatus = onCall(options, async (request) =>
  executeCategories(() =>
    setCategoryRecordStatus(adminIdentity(request.auth), request.data, categoryDependencies()),
  ),
);

export const deleteCategory = onCall(options, async (request) =>
  executeCategories(() =>
    deleteCategoryRecord(adminIdentity(request.auth), request.data, categoryDependencies()),
  ),
);

export { listCampuses } from './list-campuses.callable.js';

export const createCampus = onCall(options, async (request) =>
  executeCampuses(() =>
    createCampusRecord(adminIdentity(request.auth), request.data, campusDependencies()),
  ),
);

export const updateCampus = onCall(options, async (request) =>
  executeCampuses(() =>
    updateCampusRecord(adminIdentity(request.auth), request.data, campusDependencies()),
  ),
);

export const setCampusStatus = onCall(options, async (request) =>
  executeCampuses(() =>
    setCampusRecordStatus(adminIdentity(request.auth), request.data, campusDependencies()),
  ),
);

export const deleteCampus = onCall(options, async (request) =>
  executeCampuses(() =>
    deleteCampusRecord(adminIdentity(request.auth), request.data, campusDependencies()),
  ),
);

export {
  createInventoryAsset,
  getInventoryAssetCreateCatalogs,
} from './inventory-create.callable.js';
export { manageResponsivaSettings } from './responsiva-settings.callable.js';
export { listResponsivas } from './list-responsivas.callable.js';
export { listInventoryAssets } from './list-inventory.callable.js';
export { listAreas } from './list-areas.callable.js';

export const getAreaCatalogs = onCall(options, async (request) =>
  executeAreas(() =>
    getAreaCatalogRecords(adminIdentity(request.auth), request.data, areaDependencies()),
  ),
);

export const createArea = onCall(options, async (request) =>
  executeAreas(() =>
    createAreaRecord(adminIdentity(request.auth), request.data, areaDependencies()),
  ),
);

export const updateArea = onCall(options, async (request) =>
  executeAreas(() =>
    updateAreaRecord(adminIdentity(request.auth), request.data, areaDependencies()),
  ),
);

export const setAreaStatus = onCall(options, async (request) =>
  executeAreas(() =>
    setAreaRecordStatus(adminIdentity(request.auth), request.data, areaDependencies()),
  ),
);

export const deleteArea = onCall(options, async (request) =>
  executeAreas(() =>
    deleteAreaRecord(adminIdentity(request.auth), request.data, areaDependencies()),
  ),
);

export const reconcileAreaCounts = onCall(options, async (request) =>
  executeAreas(() =>
    reconcileAreaCountRecords(adminIdentity(request.auth), request.data, areaDependencies()),
  ),
);

export { listManufacturers } from './list-manufacturers.callable.js';

export const createManufacturer = onCall(options, async (request) =>
  executeManufacturers(() =>
    createManufacturerRecord(adminIdentity(request.auth), request.data, manufacturerDependencies()),
  ),
);

export const updateManufacturer = onCall(options, async (request) =>
  executeManufacturers(() =>
    updateManufacturerRecord(adminIdentity(request.auth), request.data, manufacturerDependencies()),
  ),
);

export const setManufacturerStatus = onCall(options, async (request) =>
  executeManufacturers(() =>
    setManufacturerRecordStatus(
      adminIdentity(request.auth),
      request.data,
      manufacturerDependencies(),
    ),
  ),
);

export const deleteManufacturer = onCall(options, async (request) =>
  executeManufacturers(() =>
    deleteManufacturerRecord(adminIdentity(request.auth), request.data, manufacturerDependencies()),
  ),
);

export { listAssetModels } from './list-asset-models.callable.js';

export const getAssetModelCatalogs = onCall(options, async (request) =>
  executeAssetModels(() =>
    getAssetModelCatalogRecords(adminIdentity(request.auth), assetModelDependencies()),
  ),
);

export const createAssetModel = onCall(options, async (request) =>
  executeAssetModels(() =>
    createAssetModelRecord(adminIdentity(request.auth), request.data, assetModelDependencies()),
  ),
);

export const updateAssetModel = onCall(options, async (request) =>
  executeAssetModels(() =>
    updateAssetModelRecord(adminIdentity(request.auth), request.data, assetModelDependencies()),
  ),
);

export const setAssetModelStatus = onCall(options, async (request) =>
  executeAssetModels(() =>
    setAssetModelRecordStatus(adminIdentity(request.auth), request.data, assetModelDependencies()),
  ),
);

export const deleteAssetModel = onCall(options, async (request) =>
  executeAssetModels(async () => {
    const result = await deleteAssetModelRecord(
      adminIdentity(request.auth),
      request.data,
      assetModelDependencies(),
    );
    await assetModelImagesService.cleanupDeleted(result.documentId);
    return { documentId: result.documentId, status: 'completed' as const };
  }),
);

export const setAssetModelImage = onCall(options, async (request) =>
  executeAssetModels(() =>
    setAssetModelImageRecord(
      adminIdentity(request.auth),
      request.data,
      assetModelImageDependencies(),
    ),
  ),
);

export const removeAssetModelImage = onCall(options, async (request) =>
  executeAssetModels(() =>
    removeAssetModelImageRecord(
      adminIdentity(request.auth),
      request.data,
      assetModelImageDependencies(),
    ),
  ),
);

export const getAssetModelImageAccess = onCall(options, async (request) =>
  executeAssetModels(() =>
    getAssetModelImageAccessRecord(
      adminIdentity(request.auth),
      request.data,
      assetModelImageDependencies(),
    ),
  ),
);

export { manageInventoryCustody } from './inventory-custody.callable.js';
export { updateInventoryAssetStatus } from './inventory-status.callable.js';

export { getInventoryAssetThumbnails } from './inventory-thumbnails.callable.js';
export { manageResponsivaPdf } from './responsiva-pdf.callable.js';

export { manageMaintenanceSchedule } from './maintenance-schedule.callable.js';

export { listMaintenanceVisits } from './list-maintenance-visits.callable.js';

export { manageMaintenanceSettings } from './maintenance-settings.callable.js';
