import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from '../http.js';
import { Files } from './files.js';

const fileBase = '/api/v1/organizations/org-1/files';

function createTrackedClient(
  responseBody: Record<string, unknown> = {},
  status = 200,
): { client: HttpClient; calls: Array<{ url: string; init: RequestInit }> } {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchMock = vi.fn().mockImplementation((url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      headers: new Headers(),
      json: () => Promise.resolve(responseBody),
      text: () => Promise.resolve(JSON.stringify(responseBody)),
      body: null,
    });
  });

  return {
    client: new HttpClient({
      token: 'pat_test',
      region: 'us',
      fetch: fetchMock as unknown as typeof fetch,
    }),
    calls,
  };
}

describe('Files', () => {
  describe('upload', () => {
    it('POSTs FormData to upload endpoint', async () => {
      const { client, calls } = createTrackedClient({ file: { name: 'f1' } });
      const files = new Files(client);

      const result = await files.upload({
        organizationId: 'org-1',
        file: new Blob(['hello'], { type: 'text/plain' }),
        filename: 'test.txt',
      });

      expect(calls[0].url).toContain(`${fileBase}:upload`);
      expect(calls[0].init.method).toBe('POST');
      expect(calls[0].init.body).toBeInstanceOf(FormData);
      expect(result).toEqual({ file: { name: 'f1' } });
    });

    it('uses default filename when not provided', async () => {
      const { client, calls } = createTrackedClient({});
      const files = new Files(client);

      await files.upload({ organizationId: 'org-1', file: new Blob(['data']) });

      const formData = calls[0].init.body as FormData;
      const entry = formData.get('file') as File;
      expect(entry.name).toBe('upload');
    });
  });

  describe('download', () => {
    it('calls download endpoint and returns raw Response', async () => {
      const { client, calls } = createTrackedClient();
      const files = new Files(client);

      const response = await files.download({ organizationId: 'org-1', fileId: 'file-1' });

      expect(calls[0].url).toContain(`${fileBase}/file-1:download`);
      expect(calls[0].init.method).toBe('GET');
      expect(response.status).toBe(200);
    });

    it('encodes file ID in URL', async () => {
      const { client, calls } = createTrackedClient();
      const files = new Files(client);

      await files.download({ organizationId: 'org-1', fileId: 'file/special' });

      expect(calls[0].url).toContain(`${fileBase}/file%2Fspecial:download`);
    });
  });

  describe('delete', () => {
    it('DELETEs the file', async () => {
      const { client, calls } = createTrackedClient({}, 204);
      const files = new Files(client);

      await files.delete({ organizationId: 'org-1', fileId: 'file-1' });

      expect(calls[0].url).toContain(`${fileBase}/file-1`);
      expect(calls[0].init.method).toBe('DELETE');
    });
  });

  describe('getMetadata', () => {
    it('GETs file metadata', async () => {
      const { client, calls } = createTrackedClient({ name: 'file-1', content_type: 'text/plain' });
      const files = new Files(client);

      const result = await files.getMetadata({ organizationId: 'org-1', fileId: 'file-1' });

      expect(calls[0].url).toContain(`${fileBase}/file-1/metadata`);
      expect(result).toEqual({ name: 'file-1', contentType: 'text/plain' });
    });
  });

  describe('generateUploadUrl', () => {
    it('POSTs to generate upload URL', async () => {
      const { client, calls } = createTrackedClient({ upload_uri: 'https://storage.example.com/upload' });
      const files = new Files(client);

      const result = await files.generateUploadUrl({
        organizationId: 'org-1',
        filename: 'doc.pdf',
        contentType: 'application/pdf',
      });

      expect(calls[0].url).toContain(`${fileBase}:generateUploadUrl`);
      expect(calls[0].init.method).toBe('POST');
      expect(result).toEqual({ uploadUri: 'https://storage.example.com/upload' });
    });
  });

  describe('generateDownloadUrl', () => {
    it('POSTs to generate download URL', async () => {
      const { client, calls } = createTrackedClient({ download_uri: 'https://storage.example.com/download' });
      const files = new Files(client);

      const result = await files.generateDownloadUrl({ organizationId: 'org-1', fileId: 'file-1' });

      expect(calls[0].url).toContain(`${fileBase}/file-1:generateDownloadUrl`);
      expect(calls[0].init.method).toBe('POST');
      expect(result).toEqual({ downloadUri: 'https://storage.example.com/download' });
    });
  });
});
