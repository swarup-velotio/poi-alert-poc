import express, { Application } from 'express';
import swaggerUi from 'swagger-ui-express';
import path from 'path';
import { InMemoryPOIRepository } from './repositories/InMemoryPOIRepository';
import { InMemorySnapshotRepository } from './repositories/InMemorySnapshotRepository';
import { DeltaDetectionService } from './services/DeltaDetectionService';
import { ActionService } from './services/actions/ActionService';
import { DataFetchService } from './services/DataFetchService';
import { POIService } from './services/POIService';
import { SchedulerService } from './services/SchedulerService';
import { POIController } from './api/controllers/POIController';
import { HealthController } from './api/controllers/HealthController';
import { createRoutes } from './api/routes';
import { errorHandler } from './api/middleware/errorHandler';
import { swaggerSpec } from './swagger/swagger';
import { config } from './config';
import { logger } from './utils/logger';

/**
 * Application setup with dependency injection
 */
export class App {
  public app: Application;
  private schedulerService: SchedulerService;

  constructor() {
    this.app = express();
    this.setupMiddleware();

    // Initialize repositories
    const poiRepository = new InMemoryPOIRepository();
    const snapshotRepository = new InMemorySnapshotRepository();

    // Initialize services
    const deltaDetectionService = new DeltaDetectionService();
    const actionService = new ActionService();
    const dataFetchService = new DataFetchService();
    const poiService = new POIService(
      poiRepository,
      snapshotRepository,
      deltaDetectionService,
      actionService,
      dataFetchService
    );
    this.schedulerService = new SchedulerService(poiService);

    // Initialize controllers
    const poiController = new POIController(poiService);
    const healthController = new HealthController(this.schedulerService);

    // Setup routes
    this.setupRoutes(poiController, healthController);

    // Error handling
    this.app.use(errorHandler);
  }

  private setupMiddleware(): void {
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));

    // Serve static files from public directory
    const publicPath = path.join(__dirname, '../public');
    this.app.use(express.static(publicPath));

    // Request logging
    this.app.use((req, _res, next) => {
      logger.info(`${req.method} ${req.path}`);
      next();
    });
  }

  private setupRoutes(
    poiController: POIController,
    healthController: HealthController
  ): void {
    // Swagger UI
    this.app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
      customCss: '.swagger-ui .topbar { display: none }',
      customSiteTitle: 'POI Alert API Documentation'
    }));

    // API routes
    const apiRouter = createRoutes(poiController, healthController);
    this.app.use('/api', apiRouter);
  }

  public startScheduler(): void {
    this.schedulerService.start();
  }

  public stopScheduler(): void {
    this.schedulerService.stop();
  }

  public listen(port: number = config.port): void {
    this.app.listen(port, () => {
      logger.info(`🚀 POI Alert Service running on port ${port}`);
      logger.info(`🌐 Web UI: http://localhost:${port}/`);
      logger.info(`📚 API Documentation: http://localhost:${port}/api-docs`);
      logger.info(`🔍 Health Check: http://localhost:${port}/api/health`);
      logger.info(`Default refresh frequency: ${config.defaultRefreshFrequencyMinutes} minutes`);
    });

    this.startScheduler();
  }
}

