import { HttpClient, type HttpClientConfig } from './http.js';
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

export type KognitosConfig = HttpClientConfig;

export class Kognitos {
  readonly organizations: Organizations;
  readonly workspaces: Workspaces;
  readonly automations: Automations;
  readonly runs: Runs;
  readonly agents: Agents;
  readonly books: Books;
  readonly connections: Connections;
  readonly files: Files;
  readonly exceptions: Exceptions;
  readonly triggers: Triggers;
  readonly analytics: Analytics;

  constructor(config: KognitosConfig) {
    if (!config.token) {
      throw new Error('A Kognitos API token is required. Pass { token: "pat_..." }');
    }
    if (!config.region) {
      throw new Error('A region is required. Pass { region: "us" | "eu" | "uk" }');
    }

    const client = new HttpClient(config);

    this.organizations = new Organizations(client);
    this.workspaces = new Workspaces(client);
    this.automations = new Automations(client);
    this.runs = new Runs(client);
    this.agents = new Agents(client);
    this.books = new Books(client);
    this.connections = new Connections(client);
    this.files = new Files(client);
    this.exceptions = new Exceptions(client);
    this.triggers = new Triggers(client);
    this.analytics = new Analytics(client);
  }
}
