export const getBackendUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || import.meta.env.REACT_APP_API_URL;
  if (envUrl && envUrl.trim() !== '') {
    return envUrl.trim().replace(/\/api\/?$/, '').replace(/\/$/, '');
  }

  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:5000';
    }
    return 'https://vaerox.onrender.com';
  }

  return 'http://localhost:5000';
};

export const getProductImageUrl = (imagePath) => {
  if (!imagePath || imagePath === 'no-photo.jpg' || imagePath === '/uploads/no-photo.jpg') {
    return null;
  }

  if (
    imagePath.startsWith('data:') ||
    imagePath.startsWith('blob:') ||
    imagePath.startsWith('http://') ||
    imagePath.startsWith('https://')
  ) {
    if (imagePath.includes('images.unsplash.com')) {
      try {
        const url = new URL(imagePath);
        url.searchParams.set('w', '500');
        url.searchParams.set('q', '75');
        url.searchParams.set('auto', 'format');
        return url.toString();
      } catch (e) {
        return imagePath;
      }
    }
    return imagePath;
  }

  const baseUrl = getBackendUrl();

  if (imagePath.startsWith('/uploads/')) {
    return `${baseUrl}${imagePath}`;
  }

  return `${baseUrl}/uploads/${imagePath}`;
};
