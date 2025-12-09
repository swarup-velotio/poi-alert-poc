import { Delta, FieldChange } from '../types';
import { logger } from '../utils/logger';

/**
 * Service to detect changes between two data snapshots
 */
export class DeltaDetectionService {
  /**
   * Compare two data objects and produce a delta
   */
  detectChanges(
    oldData: Record<string, any> | null,
    newData: Record<string, any>
  ): Delta {
    if (!oldData) {
      // First snapshot - treat as changes for action trigger
      const changes = Object.keys(newData).map((field) => ({
        field,
        oldValue: null,
        newValue: newData[field]
      }));

      logger.debug('First snapshot detected', { changeCount: changes.length });
      
      return {
        hasChanges: true,
        changes
      };
    }

    const changes: FieldChange[] = [];

    // Check for modified and new fields
    for (const field of Object.keys(newData)) {
      const oldValue = oldData[field];
      const newValue = newData[field];

      if (!this.isEqual(oldValue, newValue)) {
        changes.push({
          field,
          oldValue,
          newValue
        });
      }
    }

    // Check for deleted fields
    for (const field of Object.keys(oldData)) {
      if (!(field in newData)) {
        changes.push({
          field,
          oldValue: oldData[field],
          newValue: undefined
        });
      }
    }

    logger.debug('Delta detection completed', { changeCount: changes.length });

    return {
      hasChanges: changes.length > 0,
      changes
    };
  }

  /**
   * Deep equality check for values
   */
  private isEqual(a: any, b: any): boolean {
    if (a === b) return true;
    if (a == null || b == null) return false;
    if (typeof a !== typeof b) return false;

    if (typeof a === 'object') {
      return JSON.stringify(a) === JSON.stringify(b);
    }

    return false;
  }
}

