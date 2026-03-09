import { describe, it, expect } from 'vitest';
import { Kognitos } from './kognitos.js';
import { Organizations } from './resources/organizations.js';
import { Workspaces } from './resources/workspaces.js';
import { Automations } from './resources/automations.js';
import { Runs } from './resources/runs.js';
import { Agents } from './resources/agents.js';
import { Books } from './resources/books.js';
import { Connections } from './resources/connections.js';
import { Files } from './resources/files.js';
import { Exceptions } from './resources/exceptions.js';
import { Triggers } from './resources/triggers.js';
import { Analytics } from './resources/analytics.js';

describe('Kognitos', () => {
  it('throws when token is missing', () => {
    expect(() => new Kognitos({ token: '', region: 'us' })).toThrow('token is required');
  });

  it('throws when region is missing', () => {
    expect(() => new Kognitos({ token: 'pat_test', region: '' as 'us' })).toThrow('region is required');
  });

  it('exposes all resource namespaces', () => {
    const client = new Kognitos({
      token: 'pat_test',
      region: 'us',
      fetch: (() => {}) as unknown as typeof fetch,
    });

    expect(client.organizations).toBeInstanceOf(Organizations);
    expect(client.workspaces).toBeInstanceOf(Workspaces);
    expect(client.automations).toBeInstanceOf(Automations);
    expect(client.runs).toBeInstanceOf(Runs);
    expect(client.agents).toBeInstanceOf(Agents);
    expect(client.books).toBeInstanceOf(Books);
    expect(client.connections).toBeInstanceOf(Connections);
    expect(client.files).toBeInstanceOf(Files);
    expect(client.exceptions).toBeInstanceOf(Exceptions);
    expect(client.triggers).toBeInstanceOf(Triggers);
    expect(client.analytics).toBeInstanceOf(Analytics);
  });

  it('accepts optional env and az config', () => {
    const client = new Kognitos({
      token: 'pat_test',
      region: 'eu',
      env: 'dev',
      az: '2',
      fetch: (() => {}) as unknown as typeof fetch,
    });

    expect(client).toBeDefined();
    expect(client.organizations).toBeInstanceOf(Organizations);
  });
});
