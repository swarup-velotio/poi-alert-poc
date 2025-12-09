import { ActionContext, ActionResult } from '../../types';
import { IActionHandler } from './IActionHandler';
import { logger } from '../../utils/logger';

/**
 * Stub implementation for triggering enrichment pipeline
 */
export class EnrichmentActionHandler implements IActionHandler {
  async execute(context: ActionContext): Promise<ActionResult> {
    logger.info('Enrichment action triggered', {
      poiId: context.poi.id,
      changeCount: context.delta.changes.length
    });

    // STUB: In production, trigger enrichment pipeline
    // This could be a queue message, API call, etc.
    const enrichmentPayload = this.buildEnrichmentPayload(context);
    logger.debug('Enrichment payload prepared', { enrichmentPayload });

    return {
      action: 'enrichment',
      success: true,
      message: `Enrichment pipeline triggered for POI ${context.poi.id}`
    };
  }

  private buildEnrichmentPayload(context: ActionContext): object {
    return {
      poiId: context.poi.id,
      identifier: context.poi.identifier,
      changedFields: context.delta.changes.map((c) => c.field),
      timestamp: new Date().toISOString()
    };
  }
}

