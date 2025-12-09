import { Request, Response, NextFunction } from 'express';
import { POIService } from '../../services/POIService';
import { AddPOIRequestSchema, UpdatePOIRequestSchema } from '../validators';
import { logger } from '../../utils/logger';

/**
 * Controller for POI endpoints
 */
export class POIController {
  constructor(private poiService: POIService) {}

  /**
   * POST /api/pois
   * Add a new POI
   */
  addPOI = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validated = AddPOIRequestSchema.parse(req.body);
      
      const poi = await this.poiService.addPOI(
        validated.identifier,
        validated.config
      );

      logger.info('POI created via API', { poiId: poi.id });

      res.status(201).json({
        success: true,
        data: poi
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/pois
   * List all POIs
   */
  listPOIs = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const pois = await this.poiService.listPOIs();

      res.status(200).json({
        success: true,
        data: pois,
        count: pois.length
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/pois/:id
   * Get a specific POI
   */
  getPOI = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const poi = await this.poiService.getPOI(id);

      if (!poi) {
        res.status(404).json({
          success: false,
          error: `POI not found: ${id}`
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: poi
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/pois/:id
   * Update POI configuration
   */
  updatePOI = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const validated = UpdatePOIRequestSchema.parse(req.body);

      const poi = await this.poiService.updatePOI(id, validated);

      logger.info('POI updated via API', { poiId: poi.id });

      res.status(200).json({
        success: true,
        data: poi
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/pois/:id/refresh
   * Manually trigger refresh for a POI
   */
  refreshPOI = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const result = await this.poiService.refreshPOI(id);

      logger.info('Manual refresh triggered via API', { poiId: id });

      res.status(200).json({
        success: true,
        data: {
          poi: result.poi,
          actionResults: result.actionResults,
          delta: result.delta
        }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * DELETE /api/pois/:id
   * Delete a POI
   */
  deletePOI = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      await this.poiService.deletePOI(id);

      logger.info('POI deleted via API', { poiId: id });

      res.status(200).json({
        success: true,
        message: `POI ${id} deleted`
      });
    } catch (error) {
      next(error);
    }
  };
}

