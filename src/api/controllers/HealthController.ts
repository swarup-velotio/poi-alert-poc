import { Request, Response } from 'express';
import { SchedulerService } from '../../services/SchedulerService';

/**
 * Controller for health check endpoints
 */
export class HealthController {
  constructor(private schedulerService: SchedulerService) {}

  /**
   * GET /api/health
   * Health check endpoint
   */
  health = (_req: Request, res: Response): void => {
    res.status(200).json({
      success: true,
      status: 'healthy',
      timestamp: new Date().toISOString(),
      scheduler: {
        running: this.schedulerService.isRunning()
      }
    });
  };
}

