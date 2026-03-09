# @kognitos/sdk

Kognitos JavaScript/TypeScript SDK, generated from the [OpenAPI spec](https://github.com/kognitos/openapi).

## Installation

```bash
npm install @kognitos/sdk
```

## Usage

```typescript
import { Configuration, OrganizationsApi } from '@kognitos/sdk';

const config = new Configuration({
  basePath: 'https://app.kognitos.com',
  headers: { Authorization: `Bearer ${YOUR_TOKEN}` },
});

const orgs = new OrganizationsApi(config);
const response = await orgs.getOrganization({ organizationId: '...' });
```

## Development

```bash
npm install
npm run generate   # Regenerate from OpenAPI spec
npm run build      # Compile TypeScript
npm test           # Run tests
```

## How it works

The SDK is auto-generated from `kognitos/openapi` using [openapi-generator-cli](https://github.com/OpenAPITools/openapi-generator) with the `typescript-fetch` generator. When the OpenAPI spec is updated and released, a GitHub Actions workflow triggers regeneration.
