# POI Alert System - Proof of Concept

A TypeScript-based proof of concept for an independent Person of Interest (POI) alert system with automatic refresh, delta detection, and configurable actions.

## Features

- **Multiple Entry Points**: Add POIs via API with person identifiers (personId, linkedinUrl, email)
- **Configurable Refresh Frequency**: Per-POI refresh intervals with sensible defaults
- **Automatic Scheduling**: Background scheduler checks and refreshes POIs based on their frequency
- **Delta Detection**: Compares snapshots to detect changes in person data
- **Action Fan-out**: Triggers multiple actions (email, Slack, enrichment) when changes are detected
- **Extensible Architecture**: Interface-based design for easy extension and swapping of implementations
- **In-Memory Storage**: Simple in-memory repositories for POC (easily swappable with database)

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         API Layer                            │
│  Controllers → Validators → Routes → Error Handlers          │
└──────────────────────┬──────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────┐
│                      Service Layer                           │
│  POIService → DeltaDetection → ActionService                 │
│  SchedulerService → DataFetchService                         │
└──────────────────────┬──────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────┐
│                   Repository Layer                           │
│  IPOIRepository ← InMemoryPOIRepository                      │
│  ISnapshotRepository ← InMemorySnapshotRepository            │
└─────────────────────────────────────────────────────────────┘
```

## Project Structure

```
src/
├── api/
│   ├── controllers/         # Request handlers
│   ├── middleware/          # Error handling
│   ├── routes/              # Route definitions
│   └── validators.ts        # Input validation (Zod)
├── repositories/
│   ├── interfaces/          # Repository contracts
│   ├── InMemoryPOIRepository.ts
│   └── InMemorySnapshotRepository.ts
├── services/
│   ├── actions/             # Action handlers (email, Slack, enrichment)
│   ├── DeltaDetectionService.ts
│   ├── DataFetchService.ts  # Stub for fetching person data
│   ├── POIService.ts        # Core business logic
│   └── SchedulerService.ts  # Automatic refresh scheduling
├── types/                   # TypeScript type definitions
├── config/                  # Configuration management
├── utils/                   # Logger and utilities
├── app.ts                   # Application setup
└── index.ts                 # Entry point
```

## Setup

### Prerequisites

- Node.js >= 18
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Copy environment file (optional)
cp .env.example .env

# Build the project
npm run build
```

### Environment Variables

Create a `.env` file (or use defaults):

```env
PORT=3000
DEFAULT_REFRESH_FREQUENCY_MINUTES=60
LOG_LEVEL=info
```

## Running

### Development Mode

```bash
npm run dev
```

The server will start at:
- **Web UI**: http://localhost:3000/ (Interactive testing interface)
- **Swagger UI**: http://localhost:3000/api-docs (API documentation)
- **API**: http://localhost:3000/api
- **Health Check**: http://localhost:3000/api/health

### Production Mode

```bash
npm run build
npm start
```

### Running Tests

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# With coverage
npm run test:coverage
```

## Testing the POC

### Option 1: Web UI (Recommended) ⭐

Once the server is running, visit **http://localhost:3000/** for an intuitive, self-explanatory web interface:

**Features:**
- ✅ **Step-by-step guidance** - The UI walks you through adding POIs with inline help
- ✅ **Example values** - Every input field shows practical examples
- ✅ **Visual dashboard** - See all your monitored people at a glance
- ✅ **One-click actions** - Refresh, view details, or update with single clicks
- ✅ **Detailed change detection** - See exactly what changed with before/after comparison
- ✅ **Real-time feedback** - Toast notifications and action results
- ✅ **Auto-refresh** - Dashboard updates every 30 seconds automatically
- ✅ **Mobile-friendly** - Works on desktop, tablet, and mobile

**No documentation needed** - Just open http://localhost:3000/ and follow the on-screen instructions!

### Option 2: Swagger UI

Visit **http://localhost:3000/api-docs** for interactive API documentation where you can:
- View all endpoints and their schemas
- Try out API calls directly from the browser
- See request/response examples
- Test authentication and validation

### Option 3: Command Line (curl)

See the API Reference section below for curl examples.

### API Reference

Base URL: `http://localhost:3000/api`

**Available Endpoints:**
- `GET /api/health` - Health check
- `POST /api/pois` - Add new POI
- `GET /api/pois` - List all POIs
- `GET /api/pois/:id` - Get specific POI
- `PATCH /api/pois/:id` - Update POI configuration
- `POST /api/pois/:id/refresh` - Manual refresh
- `DELETE /api/pois/:id` - Delete POI

### Health Check

```http
GET /api/health
```

**Response:**
```json
{
  "success": true,
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "scheduler": {
    "running": true
  }
}
```

### Add POI

```http
POST /api/pois
Content-Type: application/json

{
  "identifier": {
    "email": "john.doe@example.com"
    // OR "linkedinUrl": "https://linkedin.com/in/johndoe"
    // OR "personId": "12345"
  },
  "config": {
    "frequencyMinutes": 30,        // optional, defaults to 60
    "channels": ["email", "slack"]  // optional, defaults to ["email", "slack"]
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "identifier": { "email": "john.doe@example.com" },
    "config": {
      "frequencyMinutes": 30,
      "channels": ["email", "slack"]
    },
    "lastRefreshAt": null,
    "nextRefreshAt": "2024-01-01T00:30:00.000Z",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### List All POIs

```http
GET /api/pois
```

**Response:**
```json
{
  "success": true,
  "data": [...],
  "count": 5
}
```

### Get POI by ID

```http
GET /api/pois/:id
```

### Update POI Configuration

```http
PATCH /api/pois/:id
Content-Type: application/json

{
  "frequencyMinutes": 120,
  "channels": ["slack"]
}
```

### Manual Refresh

```http
POST /api/pois/:id/refresh
```

**Response:**
```json
{
  "success": true,
  "data": {
    "poi": {...},
    "actionResults": [
      {
        "action": "email",
        "success": true,
        "message": "Email sent with 3 changes"
      },
      {
        "action": "slack",
        "success": true,
        "message": "Slack notification sent with 3 changes"
      }
    ]
  }
}
```

### Delete POI

```http
DELETE /api/pois/:id
```

**Response:**
```json
{
  "success": true,
  "message": "POI deleted successfully"
}
```

**Note:** This will:
- Stop all automatic refreshes for this POI
- Delete all associated snapshots
- Permanently remove the POI (cannot be undone)

## How It Works

### 1. Adding a POI

When you add a POI:
- The system validates the identifier (at least one of personId/linkedinUrl/email required)
- Applies default or custom configuration
- Calculates `nextRefreshAt` based on frequency
- Stores the POI in the repository

### 2. Automatic Refresh

The scheduler runs every minute and:
- Queries for POIs where `nextRefreshAt <= now`
- For each due POI:
  - Fetches current person data
  - Compares with last snapshot (delta detection)
  - If changes detected, triggers actions
  - Saves new snapshot
  - Updates `lastRefreshAt` and `nextRefreshAt`

### 3. Delta Detection

The delta detection service:
- On first snapshot: treats all fields as "new" and triggers actions
- On subsequent refreshes: compares field-by-field
- Detects: modified fields, new fields, deleted fields
- Returns a delta with `hasChanges` flag and list of changes

### 4. Action Execution

When changes are detected:
- Actions are executed based on POI's configured channels
- Default actions: email, slack, enrichment (all stubbed)
- Each action receives the POI, delta, and snapshot
- Actions return success/failure results

## Testing

The project includes comprehensive test coverage:

- **Repository Tests**: Verify async interface and CRUD operations
- **Delta Detection Tests**: Test change detection logic
- **POI Service Tests**: Cover all TDD requirements
  - ✅ Default frequency application
  - ✅ Custom frequency storage
  - ✅ List POIs returns added POIs
  - ✅ First snapshot triggers actions
  - ✅ Identical data produces no-op
  - ✅ Changed data triggers actions
  - ✅ Frequency updates affect scheduling

Run tests with:
```bash
npm test
```

## Extending the System

### Adding a New Action Handler

1. Create a class implementing `IActionHandler`:

```typescript
export class CustomActionHandler implements IActionHandler {
  async execute(context: ActionContext): Promise<ActionResult> {
    // Your custom logic here
    return {
      action: 'custom',
      success: true,
      message: 'Custom action executed'
    };
  }
}
```

2. Register it in `ActionService`:

```typescript
actionService.registerHandler('custom', new CustomActionHandler());
```

### Swapping Repository to Database

1. Implement `IPOIRepository` and `ISnapshotRepository` with your database:

```typescript
export class PostgresPOIRepository implements IPOIRepository {
  async save(poi: POI): Promise<POI> {
    // Database implementation
  }
  // ... other methods
}
```

2. Replace in `app.ts`:

```typescript
const poiRepository = new PostgresPOIRepository();
```

### Changing Data Source

Modify `DataFetchService.fetchPersonData()` to integrate with your actual data sources:

```typescript
async fetchPersonData(identifier: PersonIdentifier): Promise<Record<string, any>> {
  // Call LinkedIn API, internal database, etc.
  const data = await yourApiClient.fetchPerson(identifier);
  return data;
}
```

## Production Considerations

This is a POC. For production:

1. **Persistence**: Replace in-memory repositories with database (PostgreSQL, MongoDB, etc.)
2. **Queue System**: Use job queues (Bull, BullMQ) for refresh and action execution
3. **Data Source**: Integrate real data fetching (APIs, databases)
4. **Action Handlers**: Implement actual email (SendGrid, SES), Slack (Webhook), enrichment
5. **Authentication**: Add API authentication and authorization
6. **Rate Limiting**: Protect endpoints from abuse
7. **Monitoring**: Add metrics, tracing, and alerting
8. **Error Recovery**: Implement retry logic and dead letter queues
9. **Scalability**: Consider distributed scheduling (agenda, bull, etc.)
10. **Documentation**: Add OpenAPI/Swagger documentation

## License

ISC

