import { Snapshot } from '../../types';

/**
 * Repository interface for Snapshot persistence
 * All methods are async to allow easy swapping to database implementation
 */
export interface ISnapshotRepository {
  save(snapshot: Snapshot): Promise<Snapshot>;
  findLatestByPoiId(poiId: string): Promise<Snapshot | null>;
  findAll(): Promise<Snapshot[]>;
  deleteByPoiId(poiId: string): Promise<number>;
}
