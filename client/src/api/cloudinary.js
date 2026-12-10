export const ACCEPTED_IMAGE_FORMATS =
  'image/*,.jpg,.jpeg,.png,.heic,.heif,.webp,.avif,.bmp,.tiff,.tif,.gif,.svg,.jfif';

export const ACCEPTED_VIDEO_FORMATS = 'video/*,.mp4,.mov,.webm,.m4v';

export const ACCEPTED_MEDIA_FORMATS =
  `${ACCEPTED_IMAGE_FORMATS},${ACCEPTED_VIDEO_FORMATS}`;

const IMAGE_EXTENSION_REGEX = /\.(jpe?g|png|gif|webp|heic|heif|bmp|tiff?|avif|svg|jfif|ico)$/i;
const VIDEO_EXTENSION_REGEX = /\.(mp4|mov|webm|m4v|avi|mkv)$/i;

export const isValidImageFile = (file) => {
  if (!file) return false;
  return Boolean(file.type?.startsWith('image/') || IMAGE_EXTENSION_REGEX.test(file.name || ''));
};

export const isVideoFile = (file) => {
  if (!file) return false;
  return Boolean(file.type?.startsWith('video/') || VIDEO_EXTENSION_REGEX.test(file.name || ''));
};

export const validateImageFile = (file, { maxMb = 15, label = 'Image' } = {}) => {
  if (!file) return { valid: false, error: `${label} is required` };
  if (!isValidImageFile(file)) {
    return {
      valid: false,
      error: `Please upload a valid ${label} file (JPG, PNG, HEIC, WEBP, etc.)`,
    };
  }
  if (file.size > maxMb * 1024 * 1024) {
    return { valid: false, error: `${label} must be less than ${maxMb}MB` };
  }
  return { valid: true, error: null };
};

const injectCloudinaryTransform = (url, transform) => {
  if (!url || typeof url !== 'string') return url || '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;

  const [prefix, rest] = url.split('/upload/');
  if (/^(?:f_|q_|w_|h_|c_|dpr_|e_)/.test(rest)) {
    if (transform.startsWith('f_jpg') && !rest.startsWith('f_jpg')) {
      return `${prefix}/upload/${rest.replace(/^(?:w_[^,/]+,)?(?:c_[^,/]+,)?f_[^,/]+(?:,q_[^,/]+)?/, transform)}`;
    }
    return url;
  }
  return `${prefix}/upload/${transform}/${rest}`;
};

/**
 * Ensures Cloudinary URLs (including .heic / .heif) are delivered in a browser-supported,
 * width-capped format so huge camera photos don't lag the UI.
 */
export const getBrowserSafeImageUrl = (url, { width = 900 } = {}) => {
  const safeWidth = Number.isFinite(width) && width > 0 ? Math.round(width) : 900;
  return injectCloudinaryTransform(url, `w_${safeWidth},c_limit,f_auto,q_auto:good`);
};

/**
 * Ensures Cloudinary URLs are converted to JPEG for jsPDF embedding.
 */
export const getPdfSafeImageUrl = (url) => injectCloudinaryTransform(url, 'w_1400,c_limit,f_jpg,q_85');

/**
 * Ensures Cloudinary video URLs stream smoothly as width-capped H.264 MP4 without browser lag.
 */
export const getBrowserSafeVideoUrl = (url, { width = 900 } = {}) => {
  if (!url || typeof url !== 'string') return url || '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/video/upload/')) return url;
  const safeWidth = Number.isFinite(width) && width > 0 ? Math.round(width) : 900;
  return injectCloudinaryTransform(url, `w_${safeWidth},c_limit,f_mp4,q_auto:good`);
};

/**
 * Compresses oversized browser-decodable images (JPG/PNG/WebP) before upload while
 * leaving HEIC/HEIF, GIF, SVG, and small files untouched. Always falls back safely to the original file.
 */
const prepareImageForUpload = (file, { maxDim = 1920, minSizeBytes = 1.5 * 1024 * 1024 } = {}) =>
  new Promise((resolve) => {
    if (!file || file.size <= minSizeBytes) return resolve(file);

    const isBypassType =
      /\.(heic|heif|gif|svg)$/i.test(file.name || '') ||
      /image\/(hei[cf]|gif|svg\+xml)/i.test(file.type || '');
    if (isBypassType) return resolve(file);

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (!w || !h) {
          URL.revokeObjectURL(objectUrl);
          return resolve(file);
        }

        if (w > h && w > maxDim) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else if (h >= w && h > maxDim) {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        const isPng = /png/i.test(file.type) || /\.png$/i.test(file.name || '');
        const outputType = isPng ? 'image/webp' : 'image/jpeg';
        const outputExt = isPng ? 'webp' : 'jpg';

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob || blob.size >= file.size) return resolve(file);
            const baseName = (file.name || 'image').replace(/\.[^.]+$/, '');
            resolve(new File([blob], `${baseName}.${outputExt}`, { type: outputType }));
          },
          outputType,
          0.85
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });

/**
 * Utility to upload an image to Cloudinary using their unsigned REST API.
 * 
 * @param {File} file - Image file to upload
 * @param {string} [folder='adventures'] - Optional folder name to store the image in Cloudinary
 * @returns {Promise<string>} - Returns the secure URL string on success
 */
export const uploadImageToCloudinary = async (file, folder = 'adventures') => {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error('Cloudinary environment variables missing');
  }

  const { valid, error } = validateImageFile(file, { maxMb: 15, label: 'Image' });
  if (!valid) {
    throw new Error(error);
  }

  const uploadFile = await prepareImageForUpload(file);

  const formData = new FormData();
  formData.append('file', uploadFile);
  formData.append('upload_preset', uploadPreset);

  // Set the folder if provided
  if (folder) {
    formData.append('folder', folder);
  }

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('Cloudinary Error:', errorData);
    throw new Error(errorData.error?.message || 'Failed to upload image to Cloudinary');
  }

  const data = await response.json();
  return data.secure_url;
};

const CHUNK_SIZE_BYTES = 20 * 1024 * 1024;
export const MAX_VIDEO_UPLOAD_MB = 150;

const uploadMediaChunkedOrDirect = async ({
  cloudName,
  uploadPreset,
  uploadFile,
  folder,
  resourceType = 'auto',
  onProgress,
}) => {
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

  const formatUploadError = async (response) => {
    const errorData = await response.json().catch(() => ({}));
    const rawMsg = errorData.error?.message || 'Failed to upload media to Cloudinary';
    if (/file size too large|maximum/i.test(rawMsg) || response.status === 413) {
      return new Error(
        'Cloudinary rejected this file because it exceeds your Cloudinary plan limit (100 MiB / ~104.8 MB on Free plan). Please compress or trim it under 95 MB and retry.'
      );
    }
    return new Error(rawMsg);
  };

  if (uploadFile.size <= CHUNK_SIZE_BYTES) {
    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('upload_preset', uploadPreset);
    if (folder) formData.append('folder', folder);

    const response = await fetch(endpoint, { method: 'POST', body: formData });
    if (!response.ok) throw await formatUploadError(response);
    onProgress?.(100);
    return response.json();
  }

  const uniqueUploadId = `ss_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const totalSize = uploadFile.size;
  let start = 0;
  let lastData = null;

  while (start < totalSize) {
    const end = Math.min(start + CHUNK_SIZE_BYTES, totalSize);
    const chunk = uploadFile.slice(start, end);

    const formData = new FormData();
    formData.append('file', chunk, uploadFile.name || 'media.mp4');
    formData.append('upload_preset', uploadPreset);
    if (folder) formData.append('folder', folder);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'X-Unique-Upload-Id': uniqueUploadId,
        'Content-Range': `bytes ${start}-${end - 1}/${totalSize}`,
      },
      body: formData,
    });

    if (!response.ok) throw await formatUploadError(response);
    lastData = await response.json();
    start = end;
    onProgress?.(Math.round((end / totalSize) * 100));
  }

  return lastData;
};

/**
 * Uploads either an image or a video/reel to Cloudinary (chunked automatically above 20 MiB).
 */
export const uploadMediaToCloudinary = async (
  file,
  folder = 'carnival_memories',
  { onProgress } = {}
) => {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error('Cloudinary environment variables missing');
  }

  if (!file) {
    throw new Error('Media file is required');
  }

  const isVideo = isVideoFile(file);
  if (!isVideo && !isValidImageFile(file)) {
    throw new Error('Please upload a valid image (JPG, PNG, HEIC, etc.) or video (MP4, MOV, WebM)');
  }

  const maxBytes = (isVideo ? MAX_VIDEO_UPLOAD_MB : 15) * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      `${isVideo ? 'Video' : 'Image'} must be less than ${isVideo ? `${MAX_VIDEO_UPLOAD_MB}MB` : '15MB'}`
    );
  }

  const uploadFile = isVideo ? file : await prepareImageForUpload(file);
  const data = await uploadMediaChunkedOrDirect({
    cloudName,
    uploadPreset,
    uploadFile,
    folder,
    resourceType: isVideo ? 'video' : 'auto',
    onProgress,
  });

  return {
    url: data.secure_url,
    mediaType: data.resource_type === 'video' || isVideo ? 'video' : 'photo',
  };
};
