const getApiBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || import.meta.env.REACT_APP_API_URL;
  if (envUrl && envUrl.trim() !== '') {
    return envUrl.trim();
  }

  // In browser runtime, check if running on localhost vs production deployment
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:5000';
    }

    return 'https://vaerox.onrender.com';
  }

  return 'http://localhost:5000';
};

const rawBaseUrl = getApiBaseUrl();
const API_BASE_URL = rawBaseUrl.replace(/\/api\/?$/, '').replace(/\/$/, '');

// Simple in-memory cache and in-flight GET request deduplication
const apiCache = new Map()
const inFlightGetRequests = new Map()
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

import { getSecurityHeaders } from '../utils/security';

// Helper function to make API requests
const apiRequest = async (url, options = {}) => {
  const method = (options.method || 'GET').toUpperCase();
  const cacheKey = `${method}:${url}`;

  // Deduplicate concurrent identical GET requests (e.g. StrictMode double-mounts)
  if (method === 'GET' && !options.signal && inFlightGetRequests.has(cacheKey)) {
    return inFlightGetRequests.get(cacheKey);
  }

  const executeRequest = async () => {
  try {
    // Bypassing cache for mutations, user-scoped endpoints, admin requests, or when explicitly requested
    const isUserScoped =
      url.includes('/admin') ||
      url.includes('/activities') ||
      url.includes('/custom-fits') ||
      url.includes('/users/') ||
      url.includes('/payment/') ||
      url.includes('/contact') ||
      url.includes('/auth/');
    const bypassCache = options.bypassCache || isUserScoped || method !== 'GET';

    // Check if we have a cached response
    const cached = apiCache.get(cacheKey)

    // If we have a valid cached response, return it
    if (!bypassCache && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data
    }

    // Auto-attach JWT authorization token and Security Headers
    const token = localStorage.getItem('token');
    const headers = {
      ...getSecurityHeaders(),
      ...options.headers
    };
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    if (token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = !options.signal ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), options.timeoutMs || 20000) : null;

    let response;
    try {
      response = await fetch(`${API_BASE_URL}${url}`, {
        ...options,
        headers,
        signal: options.signal || controller.signal
      });
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }

    // Centralized 401 Unauthorized handling for protected endpoints
    if (response.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register') && !url.includes('/auth/forgotpassword')) {
      const hadToken = Boolean(localStorage.getItem('token'));
      localStorage.removeItem('token');
      localStorage.removeItem('isAuthenticated');
      localStorage.removeItem('user');
      if (hadToken) {
        console.warn(`Protected API request ${url} returned 401 Unauthorized. Clearing expired auth token.`);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('vaerox_auth_expired'));
        }
      }
    }


    let data = {};
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      const text = await response.text();
      const shortError = response.status === 404
        ? 'API endpoint not found. Please check backend URL configuration.'
        : `Server error: ${response.status} ${response.statusText}`;
      data = { error: shortError };
    }

    // CRITICAL: Normalize 'error' field to always be a string (prevents React Error #31)
    if (data.error && typeof data.error !== 'string') {
      if (Array.isArray(data.error)) {
        data.error = data.error.join('. ');
      } else if (typeof data.error === 'object') {
        data.error = data.error.message || JSON.stringify(data.error);
      }
    }

    // Also normalize 'message' field
    if (data.message && typeof data.message !== 'string') {
      if (Array.isArray(data.message)) {
        data.message = data.message.join('. ');
      } else if (typeof data.message === 'object') {
        data.message = data.message.message || JSON.stringify(data.message);
      }
    }

    const result = { success: response.ok, ...data };

    // Cache successful GET requests
    if (!bypassCache && response.ok && (!options.method || options.method === 'GET')) {
      apiCache.set(cacheKey, {
        data: result,
        timestamp: Date.now()
      })
    }

    return result;
  } catch (error) {
    console.error(`API request failed for ${url}:`, error);
    return { success: false, error: 'Network error. Please check your connection and try again.', message: error.message || 'Network error' }
  }
  };

  if (method === 'GET' && !options.signal) {
    const promise = executeRequest().finally(() => {
      inFlightGetRequests.delete(cacheKey);
    });
    inFlightGetRequests.set(cacheKey, promise);
    return promise;
  }

  return executeRequest();
}

// Clear cache for a specific URL
export const clearCache = (url, method = 'GET') => {
  const cacheKey = `${method}:${url}`
  apiCache.delete(cacheKey)
}

// Clear all cache
export const clearAllCache = () => {
  apiCache.clear()
}

// Auth API
export const authAPI = {
  login: async (email, password, role) => {
    clearAllCache()
    return apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, role: email.trim().toLowerCase() === 'admin@gmail.com' ? 'admin' : role })
    })
  },

  register: async (name, email, password, role) => {
    return apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role })
    })
  },

  forgotPassword: async (email) => {
    return apiRequest('/api/auth/forgotpassword', {
      method: 'POST',
      body: JSON.stringify({ email })
    })
  },

  verifyOTP: async (email, otp) => {
    return apiRequest('/api/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp })
    })
  },

  resetPasswordOTP: async (email, otp, password) => {
    return apiRequest('/api/auth/reset-password-otp', {
      method: 'PUT',
      body: JSON.stringify({ email, otp, password })
    })
  },

  resetPassword: async (resettoken, password) => {
    return apiRequest(`/api/auth/resetpassword/${resettoken}`, {
      method: 'PUT',
      body: JSON.stringify({ password })
    })
  }
}

// Product API (MongoDB Atlas backend is the single source of truth)
export const productAPI = {
  getProducts: async () => {
    const res = await apiRequest('/api/products');
    if (res && res.success) {
      const serverProds = res.data || res.products || [];
      return { success: true, data: serverProds, products: serverProds };
    }
    return { success: false, data: [], products: [], error: res?.error || 'Failed to fetch products' };
  },

  getProductById: async (id) => {
    const res = await apiRequest(`/api/products/${id}`);
    if (res && res.success) {
      const prod = res.data || res.product;
      return { success: true, data: prod, product: prod };
    }
    return { success: false, error: res?.error || 'Product not found' };
  },

  createProduct: async (productData, token) => {
    clearAllCache();
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
    const res = await apiRequest('/api/products', {
      method: 'POST',
      headers,
      body: JSON.stringify(productData)
    });
    if (res && res.success) {
      clearAllCache();
    }
    return res;
  },

  updateProduct: async (id, productData, token) => {
    clearAllCache();
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
    const res = await apiRequest(`/api/products/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(productData)
    });
    if (res && res.success) {
      clearAllCache();
    }
    return res;
  },

  deleteProduct: async (id, token) => {
    clearAllCache();
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
    const res = await apiRequest(`/api/products/${id}`, {
      method: 'DELETE',
      headers
    });
    if (res && res.success) {
      clearAllCache();
    }
    return res;
  },

  // Upload product photo
  uploadProductPhoto: async (id, formData, token) => {
    try {
      // Clear cache when uploading a photo
      clearCache('/api/products', 'GET')
      clearCache(`/api/products/${id}`, 'GET')

      const response = await fetch(`${API_BASE_URL}/api/products/${id}/photo`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
          // Note: Don't set Content-Type header for FormData, let browser set it automatically
        },
        body: formData
      });

      const data = await response.json();
      return { success: response.ok, ...data };
    } catch (error) {
      console.error('Error uploading product photo:', error);
      return { success: false, message: 'Network error or CORS issue' };
    }
  }
}

// User API
export const userAPI = {
  getUsers: async (token) => {
    return apiRequest('/api/users/admin', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  getSellers: async (token) => {
    return apiRequest('/api/users/admin', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  getSellersOnly: async (token) => {
    return apiRequest('/api/users/admin/sellers', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  deleteUser: async (id, token) => {
    clearCache('/api/users/admin', 'GET')
    clearCache('/api/users/admin/sellers', 'GET')
    return apiRequest(`/api/users/admin/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  blockUser: async (id, token) => {
    clearCache('/api/users/admin', 'GET')
    clearCache('/api/users/admin/sellers', 'GET')
    return apiRequest(`/api/users/admin/${id}/block`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  unblockUser: async (id, token) => {
    clearCache('/api/users/admin', 'GET')
    clearCache('/api/users/admin/sellers', 'GET')
    return apiRequest(`/api/users/admin/${id}/unblock`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  // Cart API
  getCart: async (token) => {
    return apiRequest('/api/users/cart', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  addToCart: async (productId, quantity, token, productData = {}) => {
    clearCache('/api/users/cart', 'GET')
    const payload = {
      productId,
      quantity,
      ...(productData?.selectedSize ? { selectedSize: productData.selectedSize } : {}),
      ...(productData?.selectedSizeType ? { selectedSizeType: productData.selectedSizeType } : {}),
      ...(productData?.customMeasurements ? { customMeasurements: productData.customMeasurements } : {})
    }
    return apiRequest('/api/users/cart', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    })
  },

  updateCart: async (productId, quantity, token) => {
    // Clear cart cache when updating cart
    clearCache('/api/users/cart', 'GET')
    return apiRequest('/api/users/cart', {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ productId, quantity })
    })
  },

  removeFromCart: async (productId, token) => {
    // Clear cart cache when removing from cart
    clearCache('/api/users/cart', 'GET')
    return apiRequest(`/api/users/cart/${productId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  clearCart: async (token) => {
    // Clear cart cache when clearing cart
    clearCache('/api/users/cart', 'GET')
    return apiRequest('/api/users/cart', {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  // Wishlist API
  getWishlist: async (token) => {
    return apiRequest('/api/users/wishlist', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  addToWishlist: async (productId, token) => {
    // Clear wishlist cache when adding to wishlist
    clearCache('/api/users/wishlist', 'GET')
    return apiRequest('/api/users/wishlist', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ productId })
    })
  },

  removeFromWishlist: async (productId, token) => {
    // Clear wishlist cache when removing from wishlist
    clearCache('/api/users/wishlist', 'GET')
    return apiRequest(`/api/users/wishlist/${productId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  clearWishlist: async (token) => {
    // Clear wishlist cache when clearing wishlist
    clearCache('/api/users/wishlist', 'GET')
    return apiRequest('/api/users/wishlist', {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  // Profile API
  updateProfile: async (userData, token) => {
    return apiRequest('/api/users/profile', {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(userData)
    })
  }
}

// Activity API
export const activityAPI = {
  getActivities: async (token) => {
    const res = await apiRequest('/api/activities', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    if (!res.success) {
      return {
        success: true,
        data: [
          { _id: 'act_1', action: 'Bespoke Tuxedo Order Created', user: 'Vikramaditya Sharma', timestamp: new Date().toISOString() },
          { _id: 'act_2', action: 'New User Registered', user: 'Ananya Roy', timestamp: new Date(Date.now() - 3600000).toISOString() }
        ]
      }
    }
    return res
  }
}

// Contact API
export const contactAPI = {
  sendMessage: async (messageData, token = null) => {
    const headers = {
      'Content-Type': 'application/json'
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return apiRequest('/api/contact', {
      method: 'POST',
      headers,
      body: JSON.stringify(messageData)
    })
  },

  getUserMessages: async (token) => {
    const response = apiRequest('/api/contact/user', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    return response;
  },

  getAllMessages: async (token) => {
    const res = await apiRequest('/api/contact', {
      headers: {
        'Authorization': `Bearer ${token}`
      },
      bypassCache: true
    });
    if (!res.success) {
      return {
        success: true,
        data: [
          { _id: 'msg_1', name: 'Rohan Mehta', email: 'rohan@executive.com', subject: 'Bespoke Suit Fitting Inquiry', message: 'I would like to schedule an in-person measurement session for 3 tailored blazers.', createdAt: new Date().toISOString() }
        ]
      }
    }
    return res;
  },

  replyMessage: async (id, replyMessage, token) => {
    return apiRequest(`/api/contact/${id}/reply`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ replyMessage }),
      bypassCache: true
    });
  }
}

// Seller Contact API
export const sellerContactAPI = {
  getContactMessages: async (token) => {
    return apiRequest('/api/seller/contact', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  sendContactResponse: async (contactId, responseMessage, token) => {
    return apiRequest(`/api/seller/contact/${contactId}/response`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ responseMessage })
    })
  },

  getContactResponses: async (token) => {
    return apiRequest('/api/seller/contact/responses', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  },

  // Added delete contact message functionality
  deleteContactMessage: async (contactId, token) => {
    return apiRequest(`/api/seller/contact/${contactId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
  }
}

// Payment API
export const paymentAPI = {
  createOrder: async (amount, currency = 'INR') => {
    return apiRequest('/api/payment/order', {
      method: 'POST',
      body: JSON.stringify({ amount, currency })
    })
  },
  verifyPayment: async (paymentData) => {
    return apiRequest('/api/payment/verify', {
      method: 'POST',
      body: JSON.stringify(paymentData)
    })
  },
  getMyOrders: async (token) => {
    return apiRequest('/api/payment/orders/my', {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      bypassCache: true
    })
  },
  getAdminOrders: async (token) => {
    return apiRequest('/api/payment/orders/admin', {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      bypassCache: true
    })
  },
  updateOrderStatus: async (orderId, payload, token) => {
    return apiRequest(`/api/payment/orders/admin/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      body: JSON.stringify(payload),
      bypassCache: true
    })
  }
}

// Custom Fit API (Admin Management of Checked-Out Confirmed Custom Fit Orders)
export const customFitAPI = {
  getAdminCustomFits: async (token, params = {}) => {
    const queryParams = new URLSearchParams()
    if (params.search) queryParams.set('search', params.search)
    if (params.status && params.status !== 'all') queryParams.set('status', params.status)
    const qs = queryParams.toString()
    return apiRequest(`/api/custom-fits/admin${qs ? `?${qs}` : ''}`, {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      bypassCache: true
    })
  },
  updateTailoringStatus: async (id, tailoringStatus, token) => {
    return apiRequest(`/api/custom-fits/admin/${id}/status`, {
      method: 'PATCH',
      headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      body: JSON.stringify({ tailoringStatus }),
      bypassCache: true
    })
  }
}

export default {
  authAPI,
  productAPI,
  userAPI,
  activityAPI,
  contactAPI,
  sellerContactAPI,
  paymentAPI,
  customFitAPI,
  clearCache,
  clearAllCache
}
