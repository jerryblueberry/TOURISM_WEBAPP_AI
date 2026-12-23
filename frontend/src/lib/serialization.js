/**
 * Production-ready serialization utility for MongoDB objects
 * Converts ObjectIds, Dates, Maps, and other special types to plain JavaScript objects
 * Optimized for performance with early returns and efficient type checking
 * 
 * @param {any} obj - The object to serialize
 * @returns {any} - Serialized plain JavaScript object
 */
export function serializeForClient(obj) {
  // Early return for null/undefined
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  // Handle arrays - use map for better performance
  if (Array.isArray(obj)) {
    return obj.map(item => serializeForClient(item));
  }
  
  // Handle primitives early
  if (typeof obj !== 'object') {
    return obj;
  }
  
  // Handle Date objects (check before other object types)
  if (obj instanceof Date) {
    return obj.toISOString();
  }
  
  // Handle Buffer objects
  if (Buffer.isBuffer(obj)) {
    return obj.toString('base64');
  }
  
  // Handle Map objects (like translations Map from Mongoose)
  if (obj instanceof Map) {
    const plainObj = {};
    for (const [key, value] of obj.entries()) {
      plainObj[key] = serializeForClient(value);
    }
    return plainObj;
  }
  
  // Handle MongoDB ObjectId (check multiple ways for compatibility)
  if (
    (obj.constructor && obj.constructor.name === 'ObjectId') ||
    (obj._bsontype === 'ObjectId') ||
    (typeof obj.toHexString === 'function')
  ) {
    return obj.toString();
  }
  
  // Handle regular objects - use Object.keys for better performance
  const serialized = {};
  const keys = Object.keys(obj);
  
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    // Include _id and id fields (critical for MongoDB documents)
    // Skip internal methods and toJSON to avoid circular references
    if (key !== 'toJSON' && key !== 'toObject' && (key === '_id' || key === 'id' || !key.startsWith('_'))) {
      try {
        serialized[key] = serializeForClient(obj[key]);
      } catch (error) {
        // Skip properties that can't be serialized
        console.warn(`Failed to serialize property ${key}:`, error);
      }
    }
  }
  
  // Ensure _id exists - use id if _id is missing (Mongoose sometimes uses id instead of _id)
  if (!serialized._id && serialized.id) {
    serialized._id = serialized.id;
  }
  
  return serialized;
}

/**
 * Batch serialize multiple objects for better performance
 * @param {any[]} objects - Array of objects to serialize
 * @returns {any[]} - Array of serialized objects
 */
export function serializeBatch(objects) {
  if (!Array.isArray(objects)) {
    return serializeForClient(objects);
  }
  
  return objects.map(obj => serializeForClient(obj));
}

