import { InMemoryPOIRepository } from '../InMemoryPOIRepository';
import { POI } from '../../types';

describe('InMemoryPOIRepository', () => {
  let repository: InMemoryPOIRepository;

  beforeEach(() => {
    repository = new InMemoryPOIRepository();
  });

  afterEach(() => {
    repository.clear();
  });

  const createMockPOI = (): POI => ({
    id: 'test-id',
    identifier: { email: 'test@example.com' },
    config: {
      frequencyMinutes: 60,
      channels: ['email']
    },
    createdAt: new Date(),
    updatedAt: new Date()
  });

  describe('save', () => {
    it('should save a POI and return it', async () => {
      const poi = createMockPOI();
      const result = await repository.save(poi);

      expect(result).toEqual(poi);
    });

    it('should be async', () => {
      const poi = createMockPOI();
      const result = repository.save(poi);

      expect(result).toBeInstanceOf(Promise);
    });
  });

  describe('findById', () => {
    it('should return POI when found', async () => {
      const poi = createMockPOI();
      await repository.save(poi);

      const result = await repository.findById('test-id');

      expect(result).toEqual(poi);
    });

    it('should return null when not found', async () => {
      const result = await repository.findById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return empty array when no POIs', async () => {
      const result = await repository.findAll();

      expect(result).toEqual([]);
    });

    it('should return all saved POIs', async () => {
      const poi1 = createMockPOI();
      const poi2 = { ...createMockPOI(), id: 'test-id-2' };

      await repository.save(poi1);
      await repository.save(poi2);

      const result = await repository.findAll();

      expect(result).toHaveLength(2);
      expect(result).toContainEqual(poi1);
      expect(result).toContainEqual(poi2);
    });
  });

  describe('update', () => {
    it('should update existing POI', async () => {
      const poi = createMockPOI();
      await repository.save(poi);

      const updates = { config: { frequencyMinutes: 120, channels: ['slack'] } };
      const result = await repository.update('test-id', updates);

      expect(result).not.toBeNull();
      expect(result?.config.frequencyMinutes).toBe(120);
      expect(result?.config.channels).toEqual(['slack']);
    });

    it('should return null when POI not found', async () => {
      const result = await repository.update('non-existent', {});

      expect(result).toBeNull();
    });

    it('should update updatedAt timestamp', async () => {
      const poi = createMockPOI();
      const originalUpdatedAt = poi.updatedAt;
      await repository.save(poi);

      // Small delay to ensure timestamp changes
      await new Promise((resolve) => setTimeout(resolve, 10));

      const result = await repository.update('test-id', { config: poi.config });

      expect(result?.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
    });
  });

  describe('delete', () => {
    it('should delete existing POI and return true', async () => {
      const poi = createMockPOI();
      await repository.save(poi);

      const result = await repository.delete('test-id');

      expect(result).toBe(true);

      const found = await repository.findById('test-id');
      expect(found).toBeNull();
    });

    it('should return false when POI not found', async () => {
      const result = await repository.delete('non-existent');

      expect(result).toBe(false);
    });
  });
});

