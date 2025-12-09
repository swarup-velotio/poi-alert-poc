import { InMemorySnapshotRepository } from '../InMemorySnapshotRepository';
import { Snapshot } from '../../types';

describe('InMemorySnapshotRepository', () => {
  let repository: InMemorySnapshotRepository;

  beforeEach(() => {
    repository = new InMemorySnapshotRepository();
  });

  afterEach(() => {
    repository.clear();
  });

  const createMockSnapshot = (poiId: string, id: string = 'snapshot-1'): Snapshot => ({
    id,
    poiId,
    data: { name: 'John Doe', title: 'Engineer' },
    capturedAt: new Date()
  });

  describe('save', () => {
    it('should save a snapshot and return it', async () => {
      const snapshot = createMockSnapshot('poi-1');
      const result = await repository.save(snapshot);

      expect(result).toEqual(snapshot);
    });

    it('should be async', () => {
      const snapshot = createMockSnapshot('poi-1');
      const result = repository.save(snapshot);

      expect(result).toBeInstanceOf(Promise);
    });
  });

  describe('findLatestByPoiId', () => {
    it('should return null when no snapshots exist', async () => {
      const result = await repository.findLatestByPoiId('poi-1');

      expect(result).toBeNull();
    });

    it('should return the only snapshot for a POI', async () => {
      const snapshot = createMockSnapshot('poi-1');
      await repository.save(snapshot);

      const result = await repository.findLatestByPoiId('poi-1');

      expect(result).toEqual(snapshot);
    });

    it('should return the latest snapshot when multiple exist', async () => {
      const snapshot1 = createMockSnapshot('poi-1', 'snapshot-1');
      const snapshot2 = createMockSnapshot('poi-1', 'snapshot-2');
      const snapshot3 = createMockSnapshot('poi-1', 'snapshot-3');

      await repository.save(snapshot1);
      await repository.save(snapshot2);
      await repository.save(snapshot3);

      const result = await repository.findLatestByPoiId('poi-1');

      expect(result).toEqual(snapshot3);
    });

    it('should return correct snapshot for specific POI', async () => {
      const snapshot1 = createMockSnapshot('poi-1', 'snapshot-1');
      const snapshot2 = createMockSnapshot('poi-2', 'snapshot-2');

      await repository.save(snapshot1);
      await repository.save(snapshot2);

      const result = await repository.findLatestByPoiId('poi-2');

      expect(result).toEqual(snapshot2);
    });
  });

  describe('findAll', () => {
    it('should return empty array when no snapshots', async () => {
      const result = await repository.findAll();

      expect(result).toEqual([]);
    });

    it('should return all saved snapshots', async () => {
      const snapshot1 = createMockSnapshot('poi-1', 'snapshot-1');
      const snapshot2 = createMockSnapshot('poi-2', 'snapshot-2');

      await repository.save(snapshot1);
      await repository.save(snapshot2);

      const result = await repository.findAll();

      expect(result).toHaveLength(2);
      expect(result).toContainEqual(snapshot1);
      expect(result).toContainEqual(snapshot2);
    });
  });

  describe('deleteByPoiId', () => {
    it('should delete all snapshots for a POI and return count', async () => {
      await repository.save(createMockSnapshot('poi-1', 'snapshot-1'));
      await repository.save(createMockSnapshot('poi-1', 'snapshot-2'));
      await repository.save(createMockSnapshot('poi-2', 'snapshot-3'));

      const deletedCount = await repository.deleteByPoiId('poi-1');

      expect(deletedCount).toBe(2);
      expect(await repository.findLatestByPoiId('poi-1')).toBeNull();
      expect(await repository.findLatestByPoiId('poi-2')).not.toBeNull();
    });

    it('should be safe when no snapshots exist', async () => {
      const deletedCount = await repository.deleteByPoiId('missing');

      expect(deletedCount).toBe(0);
    });
  });
});
