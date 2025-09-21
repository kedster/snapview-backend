# SnapView Backend

Backend for SnapView, a serverless application using Cloudflare Workers and D1 SQL database.

## 📋 Project Overview

SnapView Backend is a serverless API built on Cloudflare's edge infrastructure, providing data management capabilities for the SnapView application. It leverages:

- **Cloudflare Workers**: Serverless compute platform for fast, global execution
- **D1 Database**: Cloudflare's native SQLite-compatible serverless SQL database
- **TypeScript**: Type-safe development with full tooling support

## 🚀 Features

- **Serverless Architecture**: Zero cold starts with Cloudflare Workers
- **Global Distribution**: Deployed to Cloudflare's edge network for low latency
- **SQL Database**: Persistent data storage with D1 SQLite-compatible database
- **Type Safety**: Full TypeScript support with generated types
- **Local Development**: Local simulation environment for development and testing
- **Automated CI/CD**: GitHub Actions for continuous integration and deployment

## 📡 API Endpoints

### `GET /`
Returns an HTML page displaying comments data from the database.

**Response**: HTML page with comments data visualization
**Content-Type**: `text/html`

**Sample Response**:
```html
<!DOCTYPE html>
<html>
  <!-- HTML page displaying comments in a formatted view -->
</html>
```

**Database Query**: `SELECT * FROM comments LIMIT 3`

### Database Schema

#### Comments Table
```sql
CREATE TABLE comments (
    id INTEGER PRIMARY KEY NOT NULL,
    author TEXT NOT NULL,
    content TEXT NOT NULL
);
```

**Sample Data**:
```sql
INSERT INTO comments (author, content) VALUES
    ('Kristian', 'Congrats!'),
    ('Serena', 'Great job!'),
    ('Max', 'Keep up the good work!');
```

## 🛠️ Development Setup

### Prerequisites

- **Node.js** (v16 or higher)
- **npm** or **yarn** package manager
- **Cloudflare Account** (for deployment)

### Local Development

1. **Clone the repository**:
   ```bash
   git clone https://github.com/kedster/snapview-backend.git
   cd snapview-backend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up local database**:
   ```bash
   npm run seedLocalD1
   ```
   This applies database migrations and seeds the local D1 database with sample data.

4. **Start development server**:
   ```bash
   npm run dev
   ```
   Server will be available at `http://localhost:8787`

5. **Verify setup**:
   Visit `http://localhost:8787` to see the comments data displayed in HTML format.

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start local development server with hot reload |
| `npm run check` | Type-check TypeScript and run deployment dry-run |
| `npm run deploy` | Deploy to Cloudflare Workers (production) |
| `npm run seedLocalD1` | Apply database migrations to local D1 instance |
| `npm run predeploy` | Apply database migrations to remote D1 instance |
| `npm run cf-typegen` | Generate TypeScript types from Cloudflare bindings |

## 🚢 Production Deployment

### Automated Deployment (Recommended)

This project includes automated CI/CD using GitHub Actions:

- **Continuous Integration**: Automatically runs type checking, linting, and security audits on every push and pull request
- **Continuous Deployment**: Automatically deploys to Cloudflare Workers when changes are pushed to the `main` branch

#### Setup Requirements

1. **Configure Cloudflare API Token**:
   - Create a token at [Cloudflare Dashboard](https://dash.cloudflare.com/profile/api-tokens)
   - Add it as a GitHub secret named `CLOUDFLARE_API_TOKEN`

2. **Database Configuration**:
   - Ensure your D1 database ID matches the one in `wrangler.json`
   - The deployment workflow will automatically apply migrations

📖 **For detailed CI/CD setup instructions, see [docs/CI_CD_SETUP.md](docs/CI_CD_SETUP.md)**

### Manual Deployment

#### Prerequisites for Manual Deployment

1. **Cloudflare Account**: Sign up at [cloudflare.com](https://cloudflare.com)
2. **Wrangler CLI**: Included in project dependencies
3. **D1 Database**: Create via Cloudflare dashboard or CLI

#### Manual Deployment Steps

1. **Authenticate with Cloudflare**:
   ```bash
   npx wrangler login
   ```

2. **Create production D1 database** (if not exists):
   ```bash
   npx wrangler d1 create snapview-db
   ```
   
3. **Update database configuration**:
   Update the `database_id` in `wrangler.json` with your database ID from step 2.

4. **Apply database migrations to production**:
   ```bash
   npm run predeploy
   ```

5. **Deploy to production**:
   ```bash
   npm run deploy
   ```

6. **Verify deployment**:
   Your worker will be deployed to `https://snapview-backend.<your-subdomain>.workers.dev`

### Configuration Files

#### `wrangler.json`
Main configuration file for Cloudflare Workers deployment:
```json
{
  "compatibility_date": "2025-04-01",
  "main": "src/index.ts",
  "name": "snapview-backend",
  "d1_databases": [
    {
      "binding": "DB",
      "database_id": "your-database-id-here",
      "database_name": "snapview-db"
    }
  ]
}
```

## 🏗️ Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   HTTP Request  │───▶│ Cloudflare Worker │───▶│   D1 Database   │
│                 │    │    (TypeScript)   │    │    (SQLite)     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌──────────────────┐
                       │   HTML Response  │
                       │  (Formatted UI)  │
                       └──────────────────┘
```

### Key Components

- **`src/index.ts`**: Main worker entry point and request handler
- **`src/renderHtml.ts`**: HTML template rendering function
- **`migrations/`**: Database schema and seed data
- **`worker-configuration.d.ts`**: Auto-generated TypeScript definitions

## 📊 Database Management

### Migrations

Database migrations are stored in the `migrations/` directory and applied automatically during deployment.

**Current Migrations**:
- `0001_create_comments_table.sql`: Creates comments table and seeds initial data

### Local Database Operations

```bash
# Apply migrations to local database
npm run seedLocalD1

# View local database location
ls -la .wrangler/state/v3/d1/

# Connect to local database (using sqlite3)
sqlite3 .wrangler/state/v3/d1/miniflare-D1DatabaseObject/01f54cd2-beef-4e15-9438-2871c9848ee6.sqlite
```

### Remote Database Operations

```bash
# Apply migrations to production
npm run predeploy

# Execute custom SQL on production
npx wrangler d1 execute snapview-db --command="SELECT * FROM comments;"

# Export production database
npx wrangler d1 export snapview-db --output=backup.sql
```

## 🔧 Development

### Type Safety

The project uses TypeScript with auto-generated types from Cloudflare bindings:

```bash
# Generate types from Cloudflare configuration
npm run cf-typegen
```

### Code Structure

```
src/
├── index.ts          # Main worker entry point
└── renderHtml.ts     # HTML template rendering

migrations/
└── 0001_create_comments_table.sql  # Database schema

worker-configuration.d.ts  # Auto-generated types
wrangler.json              # Cloudflare configuration
tsconfig.json             # TypeScript configuration
```

### Testing

```bash
# Type check and deployment validation
npm run check

# Test locally
npm run dev
curl http://localhost:8787
```

## 🌟 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make changes and test locally: `npm run check`
4. Commit changes: `git commit -m "Description of changes"`
5. Push to branch: `git push origin feature-name`
6. Create a Pull Request

## 📚 Additional Resources

- [Cloudflare Workers Documentation](https://developers.cloudflare.com/workers/)
- [D1 Database Documentation](https://developers.cloudflare.com/d1/)
- [Wrangler CLI Reference](https://developers.cloudflare.com/workers/wrangler/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)

## 📄 License

This project is part of the SnapView application suite.
