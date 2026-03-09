#!/usr/bin/env node

/**
 * Fetches the OpenAPI spec from kognitos/openapi.
 *
 * Usage:
 *   node scripts/fetch-openapi.mjs            # fetch latest from main
 *   node scripts/fetch-openapi.mjs <ref>       # fetch from a specific commit/tag/branch
 *
 * Environment:
 *   GITHUB_TOKEN — optional, for private repo access or higher rate limits
 *   OPENAPI_REF  — alternative to CLI arg for pinning a ref
 */

import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

const ref = process.argv[2] || process.env.OPENAPI_REF || 'main';
const outPath = '.openapi/openapi.yaml';
const url = `https://raw.githubusercontent.com/kognitos/openapi/${ref}/latest/openapi.yaml`;

const headers = { Accept: 'application/vnd.github.v3.raw' };
if (process.env.GITHUB_TOKEN) {
  headers.Authorization = `token ${process.env.GITHUB_TOKEN}`;
}

console.log(`Fetching OpenAPI spec from kognitos/openapi@${ref}...`);

const response = await fetch(url, { headers });

if (!response.ok) {
  console.error(`Failed to fetch OpenAPI spec: ${response.status} ${response.statusText}`);
  console.error(`URL: ${url}`);
  process.exit(1);
}

const body = await response.text();

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, body, 'utf-8');

console.log(`Written to ${outPath} (${(body.length / 1024).toFixed(1)} KB)`);
