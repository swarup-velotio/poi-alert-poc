import { App } from './app';
import { config } from './config';
import { logger } from './utils/logger';

/**
 * Application entry point
 */
const app = new App();

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  app.stopScheduler();
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  app.stopScheduler();
  process.exit(0);
});

// Start server
app.listen(config.port);

