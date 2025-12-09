import { POI } from '../../types';

/**
 * Repository interface for POI persistence
 * All methods are async to allow easy swapping to database implementation
 */
export interface IPOIRepository {
  save(poi: POI): Promise<POI>;
  findById(id: string): Promise<POI | null>;
  findAll(): Promise<POI[]>;
  update(id: string, updates: Partial<POI>): Promise<POI | null>;
  delete(id: string): Promise<boolean>;
}

