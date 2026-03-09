import type { RequestOptions } from '../http.js';
import type { File as KogFile } from '../types.js';
import { Resource, orgPath } from './base.js';

export interface FileScope {
  organizationId: string;
  fileId: string;
}

export interface UploadFileParams {
  organizationId: string;
  file: Blob | Buffer;
  filename?: string;
}

export interface GenerateUploadUrlParams {
  organizationId: string;
  filename: string;
  contentType?: string;
}

export interface GenerateUploadUrlResponse {
  uploadUri?: string;
}

export interface GenerateDownloadUrlResponse {
  downloadUri?: string;
}

export interface FileUploadResponse {
  file?: KogFile;
}

export class Files extends Resource {
  async upload(params: UploadFileParams, opts?: RequestOptions): Promise<FileUploadResponse> {
    const formData = new FormData();
    const blob = params.file instanceof Blob ? params.file : new Blob([params.file]);
    formData.append('file', blob, params.filename ?? 'upload');

    const response = await this.client.rawFetch(`${orgPath(params.organizationId)}/files:upload`, {
      method: 'POST',
      body: formData,
      headers: { Accept: 'application/json' },
      signal: opts?.signal,
    });
    return (await response.json()) as FileUploadResponse;
  }

  async download(params: FileScope, opts?: RequestOptions): Promise<Response> {
    return this.client.rawFetch(
      `${orgPath(params.organizationId)}/files/${encodeURIComponent(params.fileId)}:download`,
      {
        method: 'GET',
        headers: { Accept: '*/*' },
        signal: opts?.signal,
      },
    );
  }

  async delete(params: FileScope, opts?: RequestOptions): Promise<void> {
    await this.client.delete(
      `${orgPath(params.organizationId)}/files/${encodeURIComponent(params.fileId)}`,
      undefined,
      opts,
    );
  }

  async getMetadata(params: FileScope, opts?: RequestOptions): Promise<KogFile> {
    return this.client.get<KogFile>(
      `${orgPath(params.organizationId)}/files/${encodeURIComponent(params.fileId)}/metadata`,
      undefined,
      opts,
    );
  }

  async generateUploadUrl(
    params: GenerateUploadUrlParams,
    opts?: RequestOptions,
  ): Promise<GenerateUploadUrlResponse> {
    return this.client.post<GenerateUploadUrlResponse>(
      `${orgPath(params.organizationId)}/files:generateUploadUrl`,
      { filename: params.filename, contentType: params.contentType },
      undefined,
      opts,
    );
  }

  async generateDownloadUrl(params: FileScope, opts?: RequestOptions): Promise<GenerateDownloadUrlResponse> {
    return this.client.post<GenerateDownloadUrlResponse>(
      `${orgPath(params.organizationId)}/files/${encodeURIComponent(params.fileId)}:generateDownloadUrl`,
      {},
      undefined,
      opts,
    );
  }
}
