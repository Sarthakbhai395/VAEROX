const ImageKit = require('@imagekit/nodejs').default;
const { toFile } = require('@imagekit/nodejs');

let imagekitInstance = null;

const getImageKit = () => {
  if (imagekitInstance) return imagekitInstance;

  const { IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT } = process.env;

  if (!IMAGEKIT_PUBLIC_KEY || !IMAGEKIT_PRIVATE_KEY || !IMAGEKIT_URL_ENDPOINT) {
    throw new Error(
      'ImageKit configuration is incomplete. Ensure IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT are set.'
    );
  }

  imagekitInstance = new ImageKit({
    publicKey: IMAGEKIT_PUBLIC_KEY,
    privateKey: IMAGEKIT_PRIVATE_KEY,
    urlEndpoint: IMAGEKIT_URL_ENDPOINT,
  });

  return imagekitInstance;
};

const uploadToImageKit = async (fileBuffer, fileName, folder = '/products') => {
  const imagekit = getImageKit();

  const sanitizedName = `${Date.now()}_${fileName.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '')}`;

  const response = await imagekit.files.upload({
    file: await toFile(fileBuffer, sanitizedName),
    fileName: sanitizedName,
    folder,
    useUniqueFileName: true,
  });

  return {
    url: response.url,
    fileId: response.fileId,
    thumbnailUrl: response.thumbnailUrl,
  };
};

const deleteFromImageKit = async (fileId) => {
  const imagekit = getImageKit();
  await imagekit.files.deleteFile(fileId);
};

module.exports = { uploadToImageKit, deleteFromImageKit, getImageKit };
