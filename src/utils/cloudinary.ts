import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
});

export interface CloudinaryUploadResult {
  fileUrl: string;
  cloudinaryPublicId: string;
}

export async function uploadToCloudinary(
  fileBuffer: Buffer,
  folderPath: string = 'interview-nodewave'
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    const uploadOptions: Record<string, any> = {
      folder: folderPath,
      resource_type: 'auto',
    };

    if (env.CLOUDINARY_UPLOAD_PRESET) {
      uploadOptions.upload_preset = env.CLOUDINARY_UPLOAD_PRESET;
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error || !result) {
          return reject(error || new Error('Cloudinary upload failed'));
        }
        resolve({
          fileUrl: result.secure_url,
          cloudinaryPublicId: result.public_id,
        });
      }
    );

    uploadStream.end(fileBuffer);
  });
}

export async function deleteFromCloudinary(publicId: string): Promise<boolean> {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result.result === 'ok';
  } catch (error) {
    console.error(`Failed to delete asset ${publicId} from Cloudinary:`, error);
    return false;
  }
}
