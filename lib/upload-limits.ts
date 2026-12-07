// Single source of truth for upload limits: the questionnaire page shows these
// and /api/upload enforces them.
export const MAX_UPLOAD_MB = 15;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
export const MAX_UPLOAD_FILES = 10;
export const ALLOWED_UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml", "video/mp4", "application/pdf"];
export const UPLOAD_HELP = `PNG, JPG, WebP, GIF, SVG, MP4, or PDF · up to ${MAX_UPLOAD_MB} MB each · up to ${MAX_UPLOAD_FILES} files — logos, photos, or brand guides.`;
