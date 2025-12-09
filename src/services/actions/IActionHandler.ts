import { ActionContext, ActionResult } from '../../types';

/**
 * Interface for action handlers
 * Allows easy extension with new action types
 */
export interface IActionHandler {
  execute(context: ActionContext): Promise<ActionResult>;
}

