import * as cron from 'node-cron';
import { POIService } from './POIService';
import { logger } from '../utils/logger';

/**
 * Service to schedule automatic POI refreshes
 */
export class SchedulerService {
  private tasks: Map<string, cron.ScheduledTask> = new Map();
  private running = false;

  constructor(private poiService: POIService) {}

  /**
   * Start the scheduler
   * Runs every minute to check for POIs due for refresh
   */
  start(): void {
    if (this.running) {
      logger.warn('Scheduler already running');
      return;
    }

    // Run every minute
    const task = cron.schedule('* * * * *', async () => {
      await this.checkAndRefreshPOIs();
    });

    this.tasks.set('main', task);
    this.running = true;
    logger.info('Scheduler started');
  }

  /**
   * Stop the scheduler
   */
  stop(): void {
    if (!this.running) {
      return;
    }

    for (const [name, task] of this.tasks.entries()) {
      task.stop();
      logger.info(`Stopped scheduler task: ${name}`);
    }

    this.tasks.clear();
    this.running = false;
    logger.info('Scheduler stopped');
  }

  /**
   * Check for POIs due for refresh and execute them
   */
  private async checkAndRefreshPOIs(): Promise<void> {
    try {
      const duePOIs = await this.poiService.getPOIsDueForRefresh();

      if (duePOIs.length === 0) {
        logger.debug('No POIs due for refresh');
        return;
      }

      logger.info(`Found ${duePOIs.length} POIs due for refresh`);

      // Process each POI
      for (const poi of duePOIs) {
        try {
          await this.poiService.refreshPOI(poi.id);
        } catch (error) {
          logger.error(`Failed to refresh POI ${poi.id}`, error);
        }
      }
    } catch (error) {
      logger.error('Error in scheduler check', error);
    }
  }

  isRunning(): boolean {
    return this.running;
  }
}

