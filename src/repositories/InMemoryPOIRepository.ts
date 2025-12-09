import { POI } from '../types';
import { IPOIRepository } from './interfaces/IPOIRepository';

/**
 * In-memory implementation of POI repository
 * For POC purposes - easily swappable with database implementation
 */
export class InMemoryPOIRepository implements IPOIRepository {
  private pois: Map<string, POI> = new Map();

  async save(poi: POI): Promise<POI> {
    this.pois.set(poi.id, poi);
    return poi;
  }

  async findById(id: string): Promise<POI | null> {
    return this.pois.get(id) || null;
  }

  async findAll(): Promise<POI[]> {
    return Array.from(this.pois.values());
  }

  async update(id: string, updates: Partial<POI>): Promise<POI | null> {
    const existing = this.pois.get(id);
    if (!existing) {
      return null;
    }

    const updated = {
      ...existing,
      ...updates,
      id, // Ensure ID doesn't change
      updatedAt: new Date()
    };

    this.pois.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.pois.delete(id);
  }

  // Helper method for testing
  clear(): void {
    this.pois.clear();
  }
}

