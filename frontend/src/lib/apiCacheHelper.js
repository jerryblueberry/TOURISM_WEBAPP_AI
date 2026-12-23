/**
 * API Route Caching Helper
 * Provides consistent caching headers for all API routes
 */

import { getCacheHeaders, CACHE_CONFIG } from './cache';

/**
 * Create a cached API response
 * @param {Object} data - Response data
 * @param {Object} options - Cache options
 * @returns {NextResponse} Cached response
 */
export function createCachedResponse(data, options = {}) {
  const { NextResponse } = require('next/server');
  
  const {
    maxAge = CACHE_CONFIG.SHORT.revalidate,
    staleWhileRevalidate = 600,
    public: isPublic = true,
    status = 200
  } = options;

  const response = NextResponse.json(data, { status });
  
  const cacheHeaders = getCacheHeaders({
    maxAge,
    staleWhileRevalidate,
    public: isPublic
  });
  
  Object.entries(cacheHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  
  return response;
}

/**
 * Create an error response with no caching
 * @param {string} message - Error message
 * @param {number} status - HTTP status code
 * @returns {NextResponse} Error response
 */
export function createErrorResponse(message, status = 500) {
  const { NextResponse } = require('next/server');
  
  const response = NextResponse.json(
    { success: false, error: message },
    { status }
  );
  
  // No caching for errors
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  
  return response;
}

