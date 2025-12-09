import { v4 as uuidv4 } from 'uuid';
import { POI, PersonIdentifier, POIConfig, Snapshot, ActionResult, Delta } from '../types';
import { IPOIRepository } from '../repositories/interfaces/IPOIRepository';
import { ISnapshotRepository } from '../repositories/interfaces/ISnapshotRepository';
import { DeltaDetectionService } from './DeltaDetectionService';
import { ActionService } from './actions/ActionService';
import { DataFetchService } from './DataFetchService';
import { config } from '../config';
import { logger } from '../utils/logger';

/**
 * Core service for POI management and refresh logic
 */
export class POIService {
  constructor(
    private poiRepository: IPOIRepository,
    private snapshotRepository: ISnapshotRepository,
    private deltaDetectionService: DeltaDetectionService,
    private actionService: ActionService,
    private dataFetchService: DataFetchService
  ) {}

  /**
   * Add a new POI (upserts when duplicate identifier found)
   */
  async addPOI(
    identifier: PersonIdentifier,
    configOverrides?: Partial<POIConfig>
  ): Promise<POI> {
    this.validateIdentifier(identifier);

    const existing = await this.findByIdentifier(identifier);

    // Validate frequency if provided
    if (configOverrides?.frequencyMinutes !== undefined && configOverrides.frequencyMinutes <= 0) {
      throw new Error('Frequency must be greater than 0');
    }

    const now = new Date();
    const resolvedConfig: POIConfig = {
      frequencyMinutes:
        configOverrides?.frequencyMinutes ??
        existing?.config.frequencyMinutes ??
        config.defaultRefreshFrequencyMinutes,
      channels: configOverrides?.channels ?? existing?.config.channels ?? config.defaultChannels
    };

    if (existing) {
      const updated = await this.poiRepository.update(existing.id, {
        config: resolvedConfig,
        nextRefreshAt: new Date(now.getTime() + resolvedConfig.frequencyMinutes * 60 * 1000)
      });
      logger.info('POI already exists, updated via add', {
        poiId: existing.id,
        frequency: resolvedConfig.frequencyMinutes
      });
      return updated!;
    }

    const poi: POI = {
      id: uuidv4(),
      identifier,
      config: resolvedConfig,
      lastRefreshAt: undefined,
      nextRefreshAt: new Date(now.getTime() + resolvedConfig.frequencyMinutes * 60 * 1000),
      createdAt: now,
      updatedAt: now
    };

    const saved = await this.poiRepository.save(poi);
    logger.info('POI added', { poiId: saved.id, frequency: saved.config.frequencyMinutes });

    return saved;
  }

  /**
   * List all POIs
   */
  async listPOIs(): Promise<POI[]> {
    return await this.poiRepository.findAll();
  }

  /**
   * Get POI by ID
   */
  async getPOI(id: string): Promise<POI | null> {
    return await this.poiRepository.findById(id);
  }

  /**
   * Update POI configuration
   */
  async updatePOI(id: string, updates: Partial<POIConfig>): Promise<POI> {
    const existing = await this.poiRepository.findById(id);
    if (!existing) {
      throw new Error(`POI not found: ${id}`);
    }

    const updatedConfig = {
      ...existing.config,
      ...updates
    };

    if (updatedConfig.frequencyMinutes <= 0) {
      throw new Error('Frequency must be greater than 0');
    }

    const now = new Date();
    const updated = await this.poiRepository.update(id, {
      config: updatedConfig,
      // Recalculate next refresh if frequency changed
      nextRefreshAt: updates.frequencyMinutes
        ? new Date(now.getTime() + updatedConfig.frequencyMinutes * 60 * 1000)
        : existing.nextRefreshAt
    });

    logger.info('POI updated', { poiId: id, newConfig: updatedConfig });

    return updated!;
  }

  /**
   * Execute refresh for a POI
   */
  async refreshPOI(poiId: string): Promise<{ poi: POI; actionResults: ActionResult[]; delta: Delta }> {
    const poi = await this.poiRepository.findById(poiId);
    if (!poi) {
      throw new Error(`POI not found: ${poiId}`);
    }

    logger.info('Starting POI refresh', { poiId });

    // Fetch current data
    const currentData = await this.dataFetchService.fetchPersonData(poi.identifier);

    // Get last snapshot
    const lastSnapshot = await this.snapshotRepository.findLatestByPoiId(poiId);

    // Detect changes
    const delta = this.deltaDetectionService.detectChanges(
      lastSnapshot?.data || null,
      currentData
    );

    // Save new snapshot
    const newSnapshot: Snapshot = {
      id: uuidv4(),
      poiId,
      data: currentData,
      capturedAt: new Date()
    };
    await this.snapshotRepository.save(newSnapshot);

    // Execute actions if changes detected
    let actionResults: ActionResult[] = [];
    if (delta.hasChanges) {
      actionResults = await this.actionService.executeActions({
        poi,
        delta,
        snapshot: newSnapshot
      });
    }

    // Update POI refresh timestamps
    const now = new Date();
    const updatedPOI = await this.poiRepository.update(poiId, {
      lastRefreshAt: now,
      nextRefreshAt: new Date(now.getTime() + poi.config.frequencyMinutes * 60 * 1000)
    });

    logger.info('POI refresh completed', {
      poiId,
      hasChanges: delta.hasChanges,
      changeCount: delta.changes.length,
      actionsExecuted: actionResults.length
    });

    return {
      poi: updatedPOI!,
      actionResults,
      delta
    };
  }

  /**
   * Get POIs that are due for refresh
   */
  async getPOIsDueForRefresh(): Promise<POI[]> {
    const allPOIs = await this.poiRepository.findAll();
    const now = new Date();

    return allPOIs.filter((poi) => {
      if (!poi.nextRefreshAt) return true; // Never refreshed
      return poi.nextRefreshAt <= now;
    });
  }

  /**
   * Delete a POI
   */
  async deletePOI(id: string): Promise<boolean> {
    const existing = await this.poiRepository.findById(id);
    if (!existing) {
      throw new Error(`POI not found: ${id}`);
    }

    await this.snapshotRepository.deleteByPoiId(id);
    const deleted = await this.poiRepository.delete(id);
    logger.info('POI deleted', { poiId: id });

    return deleted;
  }

  /**
   * Find POI by any identifier (prevents duplicates)
   */
  private async findByIdentifier(identifier: PersonIdentifier): Promise<POI | null> {
    const allPOIs = await this.poiRepository.findAll();

    return (
      allPOIs.find((poi) => {
        if (identifier.personId && poi.identifier.personId === identifier.personId) return true;
        if (identifier.linkedinUrl && poi.identifier.linkedinUrl === identifier.linkedinUrl)
          return true;
        if (identifier.email && poi.identifier.email === identifier.email) return true;
        return false;
      }) || null
    );
  }

  private validateIdentifier(identifier: PersonIdentifier): void {
    if (!identifier.personId && !identifier.linkedinUrl && !identifier.email) {
      throw new Error('At least one identifier (personId, linkedinUrl, email) must be provided');
    }
  }
}
