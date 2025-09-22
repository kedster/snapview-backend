# CI/CD Setup Guide

This document describes the continuous integration and deployment setup for the SnapView Backend project.

## Overview

The project uses GitHub Actions for CI/CD with two main workflows:

1. **CI Workflow** (`ci.yml`): Runs on every push and pull request to validate code quality
2. **Deploy Workflow** (`deploy.yml`): Automatically deploys to Cloudflare Workers on main branch pushes

## Workflows

### CI Workflow (`.github/workflows/ci.yml`)

**Triggers:**
- Pull requests to `main` branch
- Pushes to `main` branch

**Jobs:**
- **Code Validation**: TypeScript compilation and deployment dry-run
- **Security Check**: NPM vulnerability audit 
- **Dependency Check**: Verifies package-lock.json is up to date

### Deploy Workflow (`.github/workflows/deploy.yml`)

**Triggers:**
- Pushes to `main` branch (automatic)
- Manual dispatch (workflow_dispatch)

**Jobs:**
- **Pre-deployment**: Type checking and validation
- **Database Migration**: Applies migrations to production D1 database
- **Deployment**: Deploys code to Cloudflare Workers
- **Post-deployment**: Basic validation check

## Required Secrets

To enable automated deployment, the following secrets must be configured in your GitHub repository:

### `CLOUDFLARE_API_TOKEN`

This token is required for deployment and database operations.

**To create the token:**

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/profile/api-tokens)
2. Click "Create Token"
3. Use the "Custom token" template
4. Set the following permissions:
   - **Account**: `Cloudflare Workers:Edit`
   - **Zone**: `Zone:Read` (if using custom domains)
   - **Account**: `Account:Read`
   - **Zone**: `Zone:Edit` (for D1 database access)

**To add the secret to GitHub:**

1. Go to your repository settings
2. Navigate to "Secrets and variables" → "Actions"
3. Click "New repository secret"
4. Name: `CLOUDFLARE_API_TOKEN`
5. Value: Your Cloudflare API token

## Environment Configuration

The deploy workflow uses the `production` environment. To configure this:

1. Go to repository Settings → Environments
2. Create a new environment named `production`
3. Optionally add protection rules:
   - Required reviewers
   - Wait timer
   - Deployment branches (restrict to `main`)

## Workflow Features

### CI Features
- ✅ TypeScript type checking
- ✅ Build validation with deployment dry-run
- ✅ Security vulnerability scanning
- ✅ Package-lock.json consistency check
- ✅ Cloudflare Worker configuration validation

### CD Features
- ✅ Automatic deployment on main branch pushes
- ✅ Manual deployment trigger
- ✅ Database migration application
- ✅ Pre-deployment validation
- ✅ Post-deployment verification
- ✅ Environment protection

## Database Migrations

The deployment workflow automatically runs database migrations before deploying code:

```bash
npm run predeploy  # Applies migrations to remote D1 database
```

This ensures that database schema changes are applied before code that depends on them is deployed.

## Manual Deployment

You can trigger a manual deployment through the GitHub Actions interface:

1. Go to the "Actions" tab in your repository
2. Select "Deploy to Cloudflare Workers" workflow
3. Click "Run workflow"
4. Select the branch (typically `main`)
5. Click "Run workflow"

## Monitoring Deployments

### GitHub Actions
- View deployment status in the "Actions" tab
- Each deployment creates a detailed log of all steps
- Failed deployments will show specific error messages

### Cloudflare Dashboard
- Monitor worker performance and analytics
- View deployment history and rollback if needed
- Monitor D1 database usage and performance

## Troubleshooting

### Common Issues

**❌ Authentication Failed**
- Verify `CLOUDFLARE_API_TOKEN` is correctly set
- Ensure the token has sufficient permissions
- Check token expiration date

**❌ Migration Failed**
- Verify D1 database exists and ID matches `wrangler.json`
- Check migration files syntax
- Ensure database binding is correctly configured

**❌ Type Generation Failed**
- Verify `wrangler.json` configuration
- Ensure all required bindings are defined
- Check for syntax errors in configuration

**❌ Deployment Failed**
- Check worker code for runtime errors
- Verify all environment variables are set
- Ensure no syntax errors in TypeScript

### Getting Help

1. Check the GitHub Actions logs for detailed error messages
2. Verify Cloudflare dashboard for service status
3. Review the [Cloudflare Workers documentation](https://developers.cloudflare.com/workers/)
4. Check [Wrangler CLI documentation](https://developers.cloudflare.com/workers/wrangler/) for deployment issues

## Best Practices

- **Always test locally** before pushing to main
- **Use feature branches** for development
- **Keep migrations small** and backwards compatible
- **Monitor deployment logs** for any warnings or errors
- **Use semantic versioning** for releases when applicable