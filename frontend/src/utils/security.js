export const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<\/?script[^>]*>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/\bon\w+\s*=/gi, '');
};

export const sanitizeObject = (data) => {
  if (!data) return data;
  if (typeof data === 'string') return sanitizeInput(data);
  if (Array.isArray(data)) return data.map(sanitizeObject);
  if (typeof data === 'object') {
    const clean = {};
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {

        if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
        clean[key] = sanitizeObject(data[key]);
      }
    }
    return clean;
  }
  return data;
};

export const hasSQLInjectionPattern = (input) => {
  if (typeof input !== 'string') return false;
  const sqliRegex = /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|EXEC|UNION)\b|--|\/\*|\*\/|' OR '1'='1'|' OR 1=1|;)/gi;
  return sqliRegex.test(input);
};

export const checkRateLimit = (actionKey = 'login_attempt', maxAttempts = 5, windowMs = 300000) => {
  try {
    const storageKey = `vaerox_sec_ratelimit_${actionKey}`;
    const raw = sessionStorage.getItem(storageKey);
    const now = Date.now();
    let records = raw ? JSON.parse(raw) : [];

    records = records.filter(timestamp => now - timestamp < windowMs);

    if (records.length >= maxAttempts) {
      const oldestAttempt = records[0];
      const lockoutMs = windowMs - (now - oldestAttempt);
      return { allowed: false, remaining: 0, lockoutMs: Math.max(lockoutMs, 1000) };
    }

    records.push(now);
    sessionStorage.setItem(storageKey, JSON.stringify(records));
    return { allowed: true, remaining: maxAttempts - records.length, lockoutMs: 0 };
  } catch (e) {

    return { allowed: true, remaining: maxAttempts, lockoutMs: 0 };
  }
};

export const resetRateLimit = (actionKey = 'login_attempt') => {
  try {
    sessionStorage.removeItem(`vaerox_sec_ratelimit_${actionKey}`);
  } catch (e) {

  }
};

export const safeStorage = {
  getItem: (key) => {
    try {
      const item = localStorage.getItem(key);
      if (!item) return null;

      return JSON.parse(item);
    } catch (e) {
      localStorage.removeItem(key);
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      const sanitized = sanitizeObject(value);
      localStorage.setItem(key, JSON.stringify(sanitized));
    } catch (e) {
      console.error('SafeStorage set error:', e);
    }
  },
  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
    } catch (e) {

    }
  }
};

export const getSecurityHeaders = () => {
  return {
    'Accept': 'application/json',
  };
};
