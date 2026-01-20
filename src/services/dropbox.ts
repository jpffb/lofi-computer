import { Dropbox } from 'dropbox';
import * as fs from 'fs';
import * as path from 'path';
import { config } from '../config';
import { logger } from '../utils/logger';

export interface UploadResult {
  path: string;
  sharedLink?: string;
  size: number;
}

export class DropboxService {
  private client: Dropbox;
  private folder: string;

  constructor() {
    this.client = new Dropbox({
      accessToken: config.dropbox.accessToken,
    });
    this.folder = config.dropbox.folder;
  }

  /**
   * Upload a file to Dropbox
   */
  async uploadFile(localPath: string, fileName?: string): Promise<UploadResult> {
    const name = fileName || path.basename(localPath);
    const dropboxPath = `${this.folder}/${name}`;

    logger.info('Uploading file to Dropbox', { localPath, dropboxPath });

    try {
      const fileContent = fs.readFileSync(localPath);
      const stats = fs.statSync(localPath);

      const response = await this.client.filesUpload({
        path: dropboxPath,
        contents: fileContent,
        mode: { '.tag': 'overwrite' },
        autorename: true,
      });

      logger.info('File uploaded successfully', {
        dropboxPath: response.result.path_display,
        size: stats.size,
      });

      // Try to create a shared link
      let sharedLink: string | undefined;
      try {
        sharedLink = await this.createSharedLink(response.result.path_display || dropboxPath);
      } catch (linkError) {
        logger.warn('Could not create shared link', linkError);
      }

      return {
        path: response.result.path_display || dropboxPath,
        sharedLink,
        size: stats.size,
      };
    } catch (error) {
      logger.error('Dropbox upload failed', error);
      throw new Error(`Failed to upload to Dropbox: ${error}`);
    }
  }

  /**
   * Create a shared link for a file
   */
  async createSharedLink(dropboxPath: string): Promise<string> {
    try {
      // First try to get existing shared link
      const existingLinks = await this.client.sharingListSharedLinks({
        path: dropboxPath,
        direct_only: true,
      });

      if (existingLinks.result.links.length > 0) {
        return existingLinks.result.links[0].url;
      }

      // Create new shared link
      const response = await this.client.sharingCreateSharedLinkWithSettings({
        path: dropboxPath,
        settings: {
          requested_visibility: { '.tag': 'public' },
        },
      });

      return response.result.url;
    } catch (error: any) {
      // If error is because link already exists, try to get it
      if (error?.error?.error?.['.tag'] === 'shared_link_already_exists') {
        const existingLinks = await this.client.sharingListSharedLinks({
          path: dropboxPath,
          direct_only: true,
        });
        if (existingLinks.result.links.length > 0) {
          return existingLinks.result.links[0].url;
        }
      }
      throw error;
    }
  }

  /**
   * List files in the lofi music folder
   */
  async listFiles(): Promise<string[]> {
    try {
      const response = await this.client.filesListFolder({
        path: this.folder,
      });

      return response.result.entries
        .filter(entry => entry['.tag'] === 'file')
        .map(entry => entry.path_display || entry.name);
    } catch (error: any) {
      // If folder doesn't exist, return empty array
      if (error?.error?.error?.['.tag'] === 'path' &&
          error?.error?.error?.path?.['.tag'] === 'not_found') {
        return [];
      }
      throw error;
    }
  }

  /**
   * Delete a file from Dropbox
   */
  async deleteFile(dropboxPath: string): Promise<void> {
    await this.client.filesDeleteV2({ path: dropboxPath });
    logger.info('File deleted from Dropbox', { path: dropboxPath });
  }

  /**
   * Ensure the music folder exists
   */
  async ensureFolderExists(): Promise<void> {
    try {
      await this.client.filesGetMetadata({ path: this.folder });
    } catch (error: any) {
      if (error?.error?.error?.['.tag'] === 'path' &&
          error?.error?.error?.path?.['.tag'] === 'not_found') {
        await this.client.filesCreateFolderV2({ path: this.folder });
        logger.info('Created Dropbox folder', { path: this.folder });
      } else {
        throw error;
      }
    }
  }
}
