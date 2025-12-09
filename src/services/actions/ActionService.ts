import { ActionContext, ActionResult } from '../../types';
import { IActionHandler } from './IActionHandler';
import { EmailActionHandler } from './EmailActionHandler';
import { SlackActionHandler } from './SlackActionHandler';
import { EnrichmentActionHandler } from './EnrichmentActionHandler';
import { logger } from '../../utils/logger';

/**
 * Service to coordinate action execution
 * Fans out to registered action handlers
 */
export class ActionService {
  private handlers: Map<string, IActionHandler> = new Map();

  constructor() {
    // Register default handlers
    this.registerHandler('email', new EmailActionHandler());
    this.registerHandler('slack', new SlackActionHandler());
    this.registerHandler('enrichment', new EnrichmentActionHandler());
  }

  registerHandler(channel: string, handler: IActionHandler): void {
    this.handlers.set(channel, handler);
  }

  async executeActions(context: ActionContext): Promise<ActionResult[]> {
    const { poi, delta } = context;

    if (!delta.hasChanges) {
      logger.debug('No changes detected, skipping actions', { poiId: poi.id });
      return [];
    }

    logger.info('Executing actions for POI', {
      poiId: poi.id,
      channels: poi.config.channels,
      changeCount: delta.changes.length
    });

    const results: ActionResult[] = [];

    for (const channel of poi.config.channels) {
      const handler = this.handlers.get(channel);
      if (!handler) {
        logger.warn(`No handler registered for channel: ${channel}`);
        results.push({
          action: channel,
          success: false,
          message: `No handler found for channel: ${channel}`
        });
        continue;
      }

      try {
        const result = await handler.execute(context);
        results.push(result);
      } catch (error) {
        logger.error(`Action failed for channel: ${channel}`, error);
        results.push({
          action: channel,
          success: false,
          message: `Failed: ${(error as Error).message}`
        });
      }
    }

    return results;
  }
}

