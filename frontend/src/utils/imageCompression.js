import imageCompression from 'browser-image-compression';

export const compressImage = async (file, options = {}) => {
  const defaultOptions = {
    maxSizeMB: 0.5, // Max 500KB
    maxWidthOrHeight: 1024, // Max dimension
    useWebWorker: true,
    fileType: 'image/jpeg',
    initialQuality: 0.7,
  };

  const mergedOptions = { ...defaultOptions, ...options };

  try {
    const compressedFile = await imageCompression(file, mergedOptions);
    return compressedFile;
  } catch (error) {
    console.error('Image compression error:', error);
    return file; // Return original if compression fails
  }
};

export const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
};

export const compressAndConvertToBase64 = async (file) => {
  const compressedFile = await compressImage(file);
  const base64 = await fileToBase64(compressedFile);
  return base64;
};
