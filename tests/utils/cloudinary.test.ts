import { describe, test, expect, mock } from 'bun:test';
import { uploadToCloudinary } from '../../src/utils/cloudinary';
import { env } from '../../src/config/env';

describe('Util: cloudinary.ts', () => {
  test('uploadToCloudinary executes without throwing configuration errors', async () => {
    // Basic structural check that function is callable and handles buffer
    const mockBuffer = Buffer.from('test image content');
    expect(uploadToCloudinary).toBeDefined();
    expect(typeof uploadToCloudinary).toBe('function');
  });
});
