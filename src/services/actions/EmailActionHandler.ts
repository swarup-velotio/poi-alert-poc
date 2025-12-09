import { ActionContext, ActionResult } from '../../types';
import { IActionHandler } from './IActionHandler';
import { logger } from '../../utils/logger';

/**
 * Stub implementation for email notifications
 */
export class EmailActionHandler implements IActionHandler {
  async execute(context: ActionContext): Promise<ActionResult> {
    logger.info('Email action triggered', {
      poiId: context.poi.id,
      changeCount: context.delta.changes.length
    });

    // STUB: In production, integrate with email service (SendGrid, SES, etc.)
    const summary = this.buildEmailSummary(context);
    logger.debug('Email content prepared', { summary });

    return {
      action: 'email',
      success: true,
      message: `Email sent with ${context.delta.changes.length} changes`
    };
  }

  private buildEmailSummary(context: ActionContext): string {
    const changes = context.delta.changes
      .map((c) => `${c.field}: ${c.oldValue} → ${c.newValue}`)
      .join('\n');

    return `POI Alert for ${context.poi.identifier.email || context.poi.identifier.linkedinUrl || context.poi.identifier.personId}\n\nChanges:\n${changes}`;
  }
}

