import { ActionContext, ActionResult } from '../../types';
import { IActionHandler } from './IActionHandler';
import { logger } from '../../utils/logger';

/**
 * Stub implementation for Slack notifications
 */
export class SlackActionHandler implements IActionHandler {
  async execute(context: ActionContext): Promise<ActionResult> {
    logger.info('Slack action triggered', {
      poiId: context.poi.id,
      changeCount: context.delta.changes.length
    });

    // STUB: In production, integrate with Slack API
    const message = this.buildSlackMessage(context);
    logger.debug('Slack message prepared', { message });

    return {
      action: 'slack',
      success: true,
      message: `Slack notification sent with ${context.delta.changes.length} changes`
    };
  }

  private buildSlackMessage(context: ActionContext): object {
    return {
      text: `POI Alert: Changes detected`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*POI:* ${context.poi.identifier.email || context.poi.identifier.linkedinUrl || context.poi.identifier.personId}`
          }
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*Changes:* ${context.delta.changes.length} field(s) updated`
          }
        }
      ]
    };
  }
}

