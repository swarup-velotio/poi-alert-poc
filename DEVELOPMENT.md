# Development Guide

## Setup

```bash
npm install
npm run build
npm test
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server with auto-reload |
| `npm test` | Run all tests |
| `npm run test:watch` | Watch mode |
| `npm run test:coverage` | Coverage report |
| `npm run build` | Production build |
| `npm run lint` | Run linter |

## Adding a New Action Handler

1. Create handler implementing `IActionHandler`:

```typescript
// src/services/actions/CustomActionHandler.ts
export class CustomActionHandler implements IActionHandler {
  async execute(context: ActionContext): Promise<ActionResult> {
    // Your logic
    return { action: 'custom', success: true, message: 'Done' };
  }
}
```

2. Register in `ActionService` constructor:

```typescript
this.registerHandler('custom', new CustomActionHandler());
```

## Adding a Database Repository

1. Implement the interface:

```typescript
// src/repositories/PostgresPOIRepository.ts
export class PostgresPOIRepository implements IPOIRepository {
  constructor(private pool: Pool) {}

  async save(poi: POI): Promise<POI> {
    const result = await this.pool.query(
      'INSERT INTO pois (id, identifier, config, created_at, updated_at) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [poi.id, poi.identifier, poi.config, poi.createdAt, poi.updatedAt]
    );
    return this.mapRow(result.rows[0]);
  }
  // ... other methods
}
```

2. Swap in `app.ts`:

```typescript
const poiRepository = new PostgresPOIRepository(pool);
```

## Testing

```bash
# Run specific test file
npm test -- POIService.test.ts

# Run tests matching pattern
npm test -- --testNamePattern="addPOI"
```

## Debugging

### VS Code
Create `.vscode/launch.json`:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Dev",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["run", "dev"],
      "console": "integratedTerminal"
    }
  ]
}
```

## Troubleshooting

**Port in use:** `PORT=3001 npm run dev`

**TypeScript errors:** `rm -rf dist/ && npm run build`

**Test cache issues:** `npm test -- --clearCache`
