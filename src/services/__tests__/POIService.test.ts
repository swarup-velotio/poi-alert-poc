import { POIService } from '../POIService';
import { InMemoryPOIRepository } from '../../repositories/InMemoryPOIRepository';
import { InMemorySnapshotRepository } from '../../repositories/InMemorySnapshotRepository';
import { DeltaDetectionService } from '../DeltaDetectionService';
import { ActionService } from '../actions/ActionService';
import { DataFetchService } from '../DataFetchService';

describe('POIService', () => {
  let service: POIService;
  let poiRepository: InMemoryPOIRepository;
  let snapshotRepository: InMemorySnapshotRepository;
  let deltaDetectionService: DeltaDetectionService;
  let actionService: ActionService;
  let dataFetchService: DataFetchService;

  beforeEach(() => {
    poiRepository = new InMemoryPOIRepository();
    snapshotRepository = new InMemorySnapshotRepository();
    deltaDetectionService = new DeltaDetectionService();
    actionService = new ActionService();
    dataFetchService = new DataFetchService();

    service = new POIService(
      poiRepository,
      snapshotRepository,
      deltaDetectionService,
      actionService,
      dataFetchService
    );
  });

  afterEach(() => {
    poiRepository.clear();
    snapshotRepository.clear();
  });

  describe('addPOI', () => {
    it('should apply default frequency when none provided', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });

      expect(poi.config.frequencyMinutes).toBe(60); // Default from config
    });

    it('should apply custom frequency when provided', async () => {
      const poi = await service.addPOI(
        { email: 'test@example.com' },
        { frequencyMinutes: 30 }
      );

      expect(poi.config.frequencyMinutes).toBe(30);
    });

    it('should reject frequency <= 0', async () => {
      await expect(
        service.addPOI({ email: 'test@example.com' }, { frequencyMinutes: 0 })
      ).rejects.toThrow('Frequency must be greater than 0');
    });

    it('should require at least one identifier', async () => {
      await expect(service.addPOI({})).rejects.toThrow();
    });

    it('should set nextRefreshAt based on frequency', async () => {
      const beforeAdd = Date.now();
      const poi = await service.addPOI(
        { email: 'test@example.com' },
        { frequencyMinutes: 60 }
      );
      const afterAdd = Date.now();

      expect(poi.nextRefreshAt).toBeDefined();
      const nextRefreshTime = poi.nextRefreshAt!.getTime();
      const expectedMin = beforeAdd + 60 * 60 * 1000;
      const expectedMax = afterAdd + 60 * 60 * 1000;

      expect(nextRefreshTime).toBeGreaterThanOrEqual(expectedMin);
      expect(nextRefreshTime).toBeLessThanOrEqual(expectedMax);
    });

    it('should assign unique ID', async () => {
      const poi1 = await service.addPOI({ email: 'test1@example.com' });
      const poi2 = await service.addPOI({ email: 'test2@example.com' });

      expect(poi1.id).not.toBe(poi2.id);
    });

    it('should upsert when adding duplicate and override config', async () => {
      const first = await service.addPOI(
        { email: 'test@example.com' },
        { frequencyMinutes: 30, channels: ['email'] }
      );

      const second = await service.addPOI(
        { email: 'test@example.com' },
        { frequencyMinutes: 120, channels: ['slack'] }
      );

      expect(second.id).toBe(first.id);
      expect(second.config.frequencyMinutes).toBe(120);
      expect(second.config.channels).toEqual(['slack']);
    });
  });

  describe('listPOIs', () => {
    it('should return newly added POI', async () => {
      const added = await service.addPOI({ email: 'test@example.com' });
      const pois = await service.listPOIs();

      expect(pois).toHaveLength(1);
      expect(pois[0].id).toBe(added.id);
    });

    it('should return empty array when no POIs', async () => {
      const pois = await service.listPOIs();

      expect(pois).toEqual([]);
    });
  });

  describe('updatePOI', () => {
    it('should update frequency', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });
      const updated = await service.updatePOI(poi.id, { frequencyMinutes: 120 });

      expect(updated.config.frequencyMinutes).toBe(120);
    });

    it('should update channels', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });
      const updated = await service.updatePOI(poi.id, { channels: ['slack'] });

      expect(updated.config.channels).toEqual(['slack']);
    });

    it('should throw when POI not found', async () => {
      await expect(
        service.updatePOI('non-existent', { frequencyMinutes: 120 })
      ).rejects.toThrow('POI not found');
    });

    it('should recalculate nextRefreshAt when frequency changes', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' }, { frequencyMinutes: 60 });
      const originalNext = poi.nextRefreshAt!.getTime();

      const updated = await service.updatePOI(poi.id, { frequencyMinutes: 30 });

      expect(updated.nextRefreshAt!.getTime()).not.toBe(originalNext);
    });
  });

  describe('refreshPOI', () => {
    it('should store first snapshot', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });
      await service.refreshPOI(poi.id);

      const snapshot = await snapshotRepository.findLatestByPoiId(poi.id);

      expect(snapshot).not.toBeNull();
      expect(snapshot!.data).toBeDefined();
    });

    it('should trigger actions on first snapshot', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });
      const result = await service.refreshPOI(poi.id);

      expect(result.actionResults.length).toBeGreaterThan(0);
    });

    it('should detect no changes with identical data', async () => {
      // Mock data fetch to return consistent data
      jest.spyOn(dataFetchService, 'fetchPersonData').mockResolvedValue({
        name: 'Test User',
        title: 'Engineer'
      });

      const poi = await service.addPOI({ email: 'test@example.com' });
      
      // First refresh
      await service.refreshPOI(poi.id);
      
      // Second refresh with same data
      const result = await service.refreshPOI(poi.id);

      expect(result.actionResults).toHaveLength(0); // No actions on no changes
    });

    it('should detect changes and trigger actions', async () => {
      let callCount = 0;
      jest.spyOn(dataFetchService, 'fetchPersonData').mockImplementation(async () => {
        callCount++;
        return {
          name: 'Test User',
          title: callCount === 1 ? 'Engineer' : 'Senior Engineer' // Change on second call
        };
      });

      const poi = await service.addPOI({ email: 'test@example.com' });
      
      // First refresh
      await service.refreshPOI(poi.id);
      
      // Second refresh with changed data
      const result = await service.refreshPOI(poi.id);

      expect(result.actionResults.length).toBeGreaterThan(0);
    });

    it('should update lastRefreshAt', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });
      expect(poi.lastRefreshAt).toBeUndefined();

      const result = await service.refreshPOI(poi.id);

      expect(result.poi.lastRefreshAt).toBeDefined();
    });

    it('should update nextRefreshAt', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' }, { frequencyMinutes: 60 });
      const originalNext = poi.nextRefreshAt!.getTime();

      await service.refreshPOI(poi.id);
      const updated = await service.getPOI(poi.id);

      expect(updated!.nextRefreshAt!.getTime()).toBeGreaterThan(originalNext);
    });
  });

  describe('getPOIsDueForRefresh', () => {
    it('should return POIs never refreshed', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });
      
      // Manually clear nextRefreshAt to simulate never-refreshed state
      await poiRepository.update(poi.id, { nextRefreshAt: undefined });

      const due = await service.getPOIsDueForRefresh();

      expect(due).toHaveLength(1);
      expect(due[0].id).toBe(poi.id);
    });

    it('should return POIs past nextRefreshAt', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });
      
      // Set nextRefreshAt to past
      const pastDate = new Date(Date.now() - 1000);
      await poiRepository.update(poi.id, { nextRefreshAt: pastDate });

      const due = await service.getPOIsDueForRefresh();

      expect(due).toHaveLength(1);
      expect(due[0].id).toBe(poi.id);
    });

    it('should not return POIs with future nextRefreshAt', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });
      
      // Set nextRefreshAt to future
      const futureDate = new Date(Date.now() + 10000000);
      await poiRepository.update(poi.id, { nextRefreshAt: futureDate });

      const due = await service.getPOIsDueForRefresh();

      expect(due).toHaveLength(0);
    });
  });

  describe('addPOI - duplicate prevention', () => {
    it('should return existing POI when adding duplicate by email (same id)', async () => {
      const first = await service.addPOI({ email: 'test@example.com' });
      const second = await service.addPOI({ email: 'test@example.com' });

      expect(second.id).toBe(first.id);
    });

    it('should return existing POI when adding duplicate by linkedinUrl', async () => {
      const first = await service.addPOI({ linkedinUrl: 'https://linkedin.com/in/testuser' });
      const second = await service.addPOI({ linkedinUrl: 'https://linkedin.com/in/testuser' });

      expect(second.id).toBe(first.id);
    });

    it('should return existing POI when adding duplicate by personId', async () => {
      const first = await service.addPOI({ personId: 'person-123' });
      const second = await service.addPOI({ personId: 'person-123' });

      expect(second.id).toBe(first.id);
    });

    it('should override config when duplicate add provides new config', async () => {
      const first = await service.addPOI(
        { email: 'test@example.com' },
        { frequencyMinutes: 30, channels: ['email'] }
      );
      const second = await service.addPOI(
        { email: 'test@example.com' },
        { frequencyMinutes: 90, channels: ['slack'] }
      );

      expect(second.id).toBe(first.id);
      expect(second.config.frequencyMinutes).toBe(90);
      expect(second.config.channels).toEqual(['slack']);
    });

    it('should allow different emails as separate POIs', async () => {
      const first = await service.addPOI({ email: 'test1@example.com' });
      const second = await service.addPOI({ email: 'test2@example.com' });

      expect(second.id).not.toBe(first.id);
    });
  });

  describe('deletePOI', () => {
    it('should delete existing POI', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });
      
      const result = await service.deletePOI(poi.id);

      expect(result).toBe(true);
    });

    it('should remove POI from list after deletion', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });
      await service.deletePOI(poi.id);

      const pois = await service.listPOIs();
      expect(pois).toHaveLength(0);
    });

    it('should return null when getting deleted POI', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });
      await service.deletePOI(poi.id);

      const found = await service.getPOI(poi.id);
      expect(found).toBeNull();
    });

    it('should throw error when deleting non-existent POI', async () => {
      await expect(service.deletePOI('non-existent-id')).rejects.toThrow('POI not found');
    });

    it('should delete associated snapshots', async () => {
      const poi = await service.addPOI({ email: 'test@example.com' });
      await snapshotRepository.save({
        id: 'snapshot-1',
        poiId: poi.id,
        data: { name: 'John Doe' },
        capturedAt: new Date()
      });

      await service.deletePOI(poi.id);

      expect(await snapshotRepository.findLatestByPoiId(poi.id)).toBeNull();
    });
  });
});
