import { DeltaDetectionService } from '../DeltaDetectionService';

describe('DeltaDetectionService', () => {
  let service: DeltaDetectionService;

  beforeEach(() => {
    service = new DeltaDetectionService();
  });

  describe('detectChanges', () => {
    it('should detect first snapshot as changes', () => {
      const newData = {
        name: 'John Doe',
        title: 'Engineer'
      };

      const delta = service.detectChanges(null, newData);

      expect(delta.hasChanges).toBe(true);
      expect(delta.changes).toHaveLength(2);
      expect(delta.changes).toContainEqual({
        field: 'name',
        oldValue: null,
        newValue: 'John Doe'
      });
    });

    it('should detect no changes when data is identical', () => {
      const oldData = {
        name: 'John Doe',
        title: 'Engineer'
      };
      const newData = {
        name: 'John Doe',
        title: 'Engineer'
      };

      const delta = service.detectChanges(oldData, newData);

      expect(delta.hasChanges).toBe(false);
      expect(delta.changes).toHaveLength(0);
    });

    it('should detect modified fields', () => {
      const oldData = {
        name: 'John Doe',
        title: 'Engineer'
      };
      const newData = {
        name: 'John Doe',
        title: 'Senior Engineer'
      };

      const delta = service.detectChanges(oldData, newData);

      expect(delta.hasChanges).toBe(true);
      expect(delta.changes).toHaveLength(1);
      expect(delta.changes[0]).toEqual({
        field: 'title',
        oldValue: 'Engineer',
        newValue: 'Senior Engineer'
      });
    });

    it('should detect new fields', () => {
      const oldData = {
        name: 'John Doe'
      };
      const newData = {
        name: 'John Doe',
        title: 'Engineer'
      };

      const delta = service.detectChanges(oldData, newData);

      expect(delta.hasChanges).toBe(true);
      expect(delta.changes).toHaveLength(1);
      expect(delta.changes[0]).toEqual({
        field: 'title',
        oldValue: undefined,
        newValue: 'Engineer'
      });
    });

    it('should detect deleted fields', () => {
      const oldData = {
        name: 'John Doe',
        title: 'Engineer'
      };
      const newData = {
        name: 'John Doe'
      };

      const delta = service.detectChanges(oldData, newData);

      expect(delta.hasChanges).toBe(true);
      expect(delta.changes).toHaveLength(1);
      expect(delta.changes[0]).toEqual({
        field: 'title',
        oldValue: 'Engineer',
        newValue: undefined
      });
    });

    it('should detect multiple changes', () => {
      const oldData = {
        name: 'John Doe',
        title: 'Engineer',
        company: 'TechCorp'
      };
      const newData = {
        name: 'Jane Doe',
        title: 'Senior Engineer',
        company: 'TechCorp'
      };

      const delta = service.detectChanges(oldData, newData);

      expect(delta.hasChanges).toBe(true);
      expect(delta.changes).toHaveLength(2);
    });

    it('should handle nested objects', () => {
      const oldData = {
        user: { name: 'John', age: 30 }
      };
      const newData = {
        user: { name: 'John', age: 31 }
      };

      const delta = service.detectChanges(oldData, newData);

      expect(delta.hasChanges).toBe(true);
    });
  });
});

