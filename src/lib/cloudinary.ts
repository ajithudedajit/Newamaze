import { v2 as cloudinary } from "cloudinary";

// Server-only Cloudinary configuration. The API secret never leaves the server;
// the browser only ever receives short-lived signed parameters.
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export { cloudinary };

// Allowed upload constraints, enforced server-side at signing and on persist.
export const ALLOWED_MIME_TYPES = ["application/pdf"] as const;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const UPLOAD_FOLDER = "ascend/documents";

export interface SignedUploadParams {
  signature: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: string;
}

/**
 * Produces signed parameters for a direct browser-to-Cloudinary upload.
 * Signing only the timestamp + folder keeps the secret server-side; the
 * resulting asset is persisted only after the server re-validates the result.
 */
export function createSignedUploadParams(): SignedUploadParams {
  const timestamp = Math.round(Date.now() / 1000);
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder: UPLOAD_FOLDER },
    process.env.CLOUDINARY_API_SECRET!,
  );

  return {
    signature,
    timestamp,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
    folder: UPLOAD_FOLDER,
  };
}

/**
 * Deletes a Cloudinary asset by its stored publicId. Used for secure cleanup
 * and future migrations. `resource_type` is `raw` because PDFs are uploaded as
 * raw assets.
 */
export async function deleteAsset(publicId: string): Promise<void> {
  await cloudinary.uploader.destroy(publicId, { resource_type: "raw" });
}
