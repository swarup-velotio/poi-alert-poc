import { Snapshot } from '../types';
import { ISnapshotRepository } from './interfaces/ISnapshotRepository';

/**
 * In-memory implementation of Snapshot repository
 * For POC purposes - easily swappable with database implementation
 */
export class InMemorySnapshotRepository implements ISnapshotRepository {
  private snapshots: Map<string, Snapshot> = new Map();
  private poiSnapshots: Map<string, string[]> = new Map(); // poiId -> snapshotIds

  async save(snapshot: Snapshot): Promise<Snapshot> {
    this.snapshots.set(snapshot.id, snapshot);
    
    // Track snapshot by poiId
    const poiSnapshots = this.poiSnapshots.get(snapshot.poiId) || [];
    poiSnapshots.push(snapshot.id);
    this.poiSnapshots.set(snapshot.poiId, poiSnapshots);
    
    return snapshot;
  }

  async findLatestByPoiId(poiId: string): Promise<Snapshot | null> {
    const snapshotIds = this.poiSnapshots.get(poiId);
    if (!snapshotIds || snapshotIds.length === 0) {
      return null;
    }

    // Get the last snapshot
    const lastSnapshotId = snapshotIds[snapshotIds.length - 1];
    return this.snapshots.get(lastSnapshotId) || null;
  }

  async findAll(): Promise<Snapshot[]> {
    return Array.from(this.snapshots.values());
  }

  async deleteByPoiId(poiId: string): Promise<number> {
    const snapshotIds = this.poiSnapshots.get(poiId) || [];
    let deletedCount = 0;

    for (const id of snapshotIds) {
      if (this.snapshots.delete(id)) {
        deletedCount++;
      }
    }

    this.poiSnapshots.delete(poiId);
    return deletedCount;
  }

  // Helper method for testing
  clear(): void {
    this.snapshots.clear();
    this.poiSnapshots.clear();
  }
}
