import { Router } from 'express';
import { POIController } from '../controllers/POIController';
import { HealthController } from '../controllers/HealthController';

/**
 * API Routes configuration
 */
export function createRoutes(
  poiController: POIController,
  healthController: HealthController
): Router {
  const router = Router();

  // Health check
  router.get('/health', healthController.health);

  // POI routes
  router.post('/pois', poiController.addPOI);
  router.get('/pois', poiController.listPOIs);
  router.get('/pois/:id', poiController.getPOI);
  router.patch('/pois/:id', poiController.updatePOI);
  router.delete('/pois/:id', poiController.deletePOI);
  router.post('/pois/:id/refresh', poiController.refreshPOI);

  return router;
}

