/**
 * Comprehensive error handler for the application
 * Provides user-friendly error messages and logging
 */

export class AppError extends Error {
  constructor(message, code = 'UNKNOWN_ERROR', statusCode = 500, details = null) {
    super(message);
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    this.name = 'AppError';
  }
}

/**
 * Parse API error response and return user-friendly message
 */
export const parseApiError = (error) => {
  if (!error) {
    return {
      message: 'An unexpected error occurred',
      code: 'UNKNOWN_ERROR',
      details: null,
      type: 'error'
    };
  }

  // Handle fetch errors
  if (error instanceof TypeError) {
    return {
      message: 'Network error. Please check your connection.',
      code: 'NETWORK_ERROR',
      details: error.message,
      type: 'error'
    };
  }

  // Handle API response errors
  if (error.response && error.response.data) {
    const { error: errorMsg, code, details } = error.response.data;
    return {
      message: errorMsg || 'An error occurred',
      code: code || 'API_ERROR',
      details: details || null,
      type: 'error'
    };
  }

  // Handle JSON response
  if (typeof error === 'string') {
    try {
      const parsed = JSON.parse(error);
      return {
        message: parsed.error || 'An error occurred',
        code: parsed.code || 'ERROR',
        details: parsed.details || null,
        type: 'error'
      };
    } catch (e) {
      return {
        message: error,
        code: 'UNKNOWN_ERROR',
        details: null,
        type: 'error'
      };
    }
  }

  return {
    message: error.message || 'An unexpected error occurred',
    code: error.code || 'UNKNOWN_ERROR',
    details: error.details || null,
    type: 'error'
  };
};

/**
 * Error-specific handlers
 */
export const errorHandlers = {
  VALIDATION_ERROR: (details) => ({
    title: 'Validation Error',
    message: 'Please check the highlighted fields and try again.',
    details: details,
    type: 'warning'
  }),

  CAST_ERROR: (field, expectedType) => ({
    title: 'Invalid Data Type',
    message: `Field "${field}" has an invalid data type. Please enter a ${expectedType}.`,
    type: 'error'
  }),

  DUPLICATE_KEY: (field) => ({
    title: 'Already Exists',
    message: `A trek with this ${field} already exists. Please use a different value.`,
    type: 'warning'
  }),

  TREK_NOT_FOUND: () => ({
    title: 'Trek Not Found',
    message: 'The trek you are trying to edit does not exist or has been deleted.',
    type: 'error'
  }),

  NETWORK_ERROR: () => ({
    title: 'Network Error',
    message: 'Unable to connect to the server. Please check your internet connection and try again.',
    type: 'error'
  }),

  ITINERARY_ERROR: (details) => ({
    title: 'Itinerary Error',
    message: 'There is an issue with the itinerary data. Please check all days and fields.',
    details: details,
    type: 'error'
  }),

  ACCOMMODATION_ERROR: () => ({
    title: 'Accommodation Error',
    message: 'Invalid accommodation data. Please ensure all accommodation fields are properly filled.',
    type: 'error'
  }),

  MEALS_ERROR: () => ({
    title: 'Meals Error',
    message: 'Invalid meals data. Please ensure all meal fields are properly filled.',
    type: 'error'
  }),

  UPDATE_FAILED: () => ({
    title: 'Update Failed',
    message: 'Failed to update the trek. Please try again later.',
    type: 'error'
  }),

  SUCCESS: () => ({
    title: 'Success',
    message: 'Trek updated successfully.',
    type: 'success'
  })
};

/**
 * Log error for debugging
 */
export const logError = (error, context = '') => {
  if (process.env.NODE_ENV === 'development') {
    console.error(`[${context}]`, error);
  }
};
