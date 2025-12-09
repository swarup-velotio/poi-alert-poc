# POI Alert System - Architecture

## Design Principles

1. **Interface-Based Design** - All critical components are defined through interfaces for easy swapping
2. **Dependency Injection** - Dependencies are injected through constructors for testability
3. **Single Responsibility** - Each service has a focused responsibility

## Data Flow

### Adding a POI
```
Client Request → Validator (Zod) → POIController → POIService
  ├── Validate identifier
  ├── Apply defaults
  ├── Calculate nextRefreshAt
  └── Save to POIRepository
```

### Automatic Refresh (Scheduler)
```
SchedulerService (every minute)
  ↓
POIService.getPOIsDueForRefresh()
  ↓
For each due POI:
  ├── DataFetchService.fetchPersonData()
  ├── SnapshotRepository.findLatestByPoiId()
  ├── DeltaDetectionService.detectChanges()
  ├── SnapshotRepository.save()
  ├── IF changes: ActionService.executeActions()
  │   └── For each channel: ActionHandler.execute()
  └── POIRepository.update() (timestamps)
```

## Extension Points

### 1. Custom Action Handlers
```typescript
export class CustomHandler implements IActionHandler {
  async execute(context: ActionContext): Promise<ActionResult> {
    // Your logic
    return { action: 'custom', success: true };
  }
}

// Register in ActionService
actionService.registerHandler('custom', new CustomHandler());
```

### 2. Database Integration
```typescript
export class PostgresPOIRepository implements IPOIRepository {
  constructor(private db: Pool) {}
  
  async save(poi: POI): Promise<POI> {
    const result = await this.db.query(
      'INSERT INTO pois (...) VALUES (...) RETURNING *',
      [...]
    );
    return mapToPOI(result.rows[0]);
  }
}
```

### 3. External Data Sources
```typescript
export class LinkedInDataFetchService extends DataFetchService {
  async fetchPersonData(identifier: PersonIdentifier): Promise<Record<string, any>> {
    const data = await this.linkedinClient.getProfile(identifier.linkedinUrl);
    return this.normalizeData(data);
  }
}
```

### 4. Distributed Scheduler
```typescript
// Replace SchedulerService with Bull queue
const refreshQueue = new Queue('poi-refresh', redisConfig);

refreshQueue.process(async (job) => {
  await poiService.refreshPOI(job.data.poiId);
});

await refreshQueue.add({ poiId }, { 
  repeat: { every: poi.config.frequencyMinutes * 60 * 1000 } 
});
```

## Production Checklist

### Scalability
- [ ] Database instead of in-memory storage
- [ ] Job queue for refresh operations
- [ ] Distributed scheduler

### Reliability
- [ ] Retry logic for failed refreshes
- [ ] Dead letter queue for failed actions
- [ ] Circuit breaker for external services

### Observability
- [ ] Structured logging (JSON)
- [ ] Metrics collection (Prometheus)
- [ ] Distributed tracing

### Security
- [ ] API authentication
- [ ] Rate limiting
- [ ] Input sanitization
