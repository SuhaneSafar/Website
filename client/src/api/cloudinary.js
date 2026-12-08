export const ACCEPTED_IMAGE_FORMATS =
  'image/*,.jpg,.jpeg,.png,.heic,.heif,.webp,.avif,.bmp,.tiff,.tif,.gif,.svg,.jfif';

const IMAGE_EXTENSION_REGEX = /\.(jpe?g|png|gif|webp|heic|heif|bmp|tiff?|avif|svg|jfif|ico)$/i;

export const isValidImageFile = (file) => {
  if (!file) return false;
  return Boolean(file.type?.startsWith('image/') || IMAGE_EXTENSION_REGEX.test(file.name || ''));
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
