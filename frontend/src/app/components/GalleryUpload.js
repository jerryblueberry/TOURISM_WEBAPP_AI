"use client";
import { useState, useRef, useCallback } from 'react';
import Image from '@/components/SiteImage';
import { 
  Upload, 
  X, 
  Loader2, 
  ImageIcon, 
  Star, 
  Edit3, 
  Trash2, 
  Eye,
  GripVertical,
  Plus,
  AlertCircle
} from 'lucide-react';

export default function GalleryUpload({ 
  galleryId,
  entityType,
  entityId,
  entityName = '', // Entity name for dynamic folder path (e.g., "Everest Region", "Nepal")
  category = 'gallery',
  title = 'Gallery',
  maxImages = 50,
  maxSize = 15 * 1024 * 1024, // 15MB (server limit)
  accept = "image/*,.heic,.heif,.webp,.avif,.tiff,.tif",
  className = "",
  onGalleryUpdate,
  initialImages = [],
  showSettings = true,
  skipDatabaseSave = false, // New prop to skip database operations
  maxWidth = 3000, // only applied to originals over 6MB
  maxHeight = 3000,
  quality = 0.95 // used only for originals over 6MB
}) {
  const [images, setImages] = useState(initialImages);
  const [uploading, setUploading] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState(null);
  const [editingImage, setEditingImage] = useState(null);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [uploadProgress, setUploadProgress] = useState({}); // Track progress per file
  const [uploadingFiles, setUploadingFiles] = useState(new Set()); // Track which files are uploading
  const fileInputRef = useRef(null);

  const validateFile = (file) => {
    // Check if it's an image by MIME type
    const isImageByMime = file.type.startsWith('image/');
    
    // Check by extension for formats that browsers might not recognize
    const fileName = file.name.toLowerCase();
    const supportedExtensions = [
      '.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif',
      '.heic', '.heif', '.tiff', '.tif', '.bmp', '.svg'
    ];
    const isSupportedExtension = supportedExtensions.some(ext => fileName.endsWith(ext));
    
    // Check for HEIC/HEIF MIME types
    const isHeicMime = file.type === 'image/heic' || 
                       file.type === 'image/heif' ||
                       file.type === 'image/heic-sequence' ||
                       file.type === 'image/heif-sequence';
    
    if (!isImageByMime && !isSupportedExtension && !isHeicMime) {
      throw new Error('Please select an image file (JPEG, PNG, HEIC, HEIF, WebP, AVIF, TIFF, etc.)');
    }
    
    // Check file size
    if (file.size > maxSize) {
      throw new Error(`File size must be less than ${(maxSize / (1024 * 1024)).toFixed(1)}MB`);
    }
    
    return true;
  };

  /**
   * Compress and optimize image for production
   * Maintains high quality while reducing file size
   * Uses progressive quality adjustment for best results
   */
  const compressImage = (file, onProgress) => {
    return new Promise((resolve, reject) => {
      // For HEIC/HEIF files, skip compression (the server will handle conversion)
      const fileName = file.name.toLowerCase();
      const isHeic = fileName.endsWith('.heic') || fileName.endsWith('.heif');
      const isHeicMime = file.type === 'image/heic' || 
                         file.type === 'image/heif' ||
                         file.type === 'image/heic-sequence' ||
                         file.type === 'image/heif-sequence';
      
      // For WebP/AVIF, check if browser supports, otherwise convert
      const isWebP = fileName.endsWith('.webp') || file.type === 'image/webp';
      const isAVIF = fileName.endsWith('.avif') || file.type === 'image/avif';
      
      if (isHeic || isHeicMime) {
        // HEIC files will be converted by the server
        if (onProgress) onProgress(100);
        resolve(file);
        return;
      }

      // Skip compression if file is already small and optimized
      if (file.size < 6 * 1024 * 1024) { // the server compresses to WebP
        if (onProgress) onProgress(100);
        resolve(file);
        return;
      }

      if (onProgress) onProgress(10); // Started

      const reader = new FileReader();
      reader.readAsDataURL(file);
      
      reader.onload = (event) => {
        if (onProgress) onProgress(30); // File read
        
        const img = new window.Image();
        img.src = event.target.result;
        
        img.onload = () => {
          if (onProgress) onProgress(50); // Image loaded
          
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          
          // Calculate new dimensions maintaining aspect ratio
          // Use smart resizing: only resize if significantly larger
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          
          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext('2d');
          
          // Use high-quality image rendering
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          
          // Fill with white background for transparency (better for JPEG)
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          
          // Draw image to canvas
          ctx.drawImage(img, 0, 0, width, height);
          
          if (onProgress) onProgress(70); // Canvas ready
          
          // Progressive quality compression
          const compressWithQuality = (targetQuality) => {
            return new Promise((resolveBlob) => {
              canvas.toBlob(
                (blob) => {
                  if (!blob) {
                    resolveBlob(null);
                    return;
                  }
                  
                  const compressedFile = new File(
                    [blob],
                    file.name.replace(/\.[^/.]+$/, '.jpg'),
                    {
                      type: 'image/jpeg',
                      lastModified: Date.now()
                    }
                  );
                  
                  // If still too large and quality can be reduced, try again
                  if (compressedFile.size > maxSize && targetQuality > 0.75) {
                    compressWithQuality(Math.max(0.75, targetQuality - 0.05))
                      .then(resolveBlob);
                  } else {
                    resolveBlob(compressedFile);
                  }
                },
                'image/jpeg',
                targetQuality
              );
            });
          };
          
          compressWithQuality(quality).then((compressedFile) => {
            if (!compressedFile) {
              reject(new Error('Image compression failed'));
              return;
            }
            
            if (onProgress) onProgress(100);
            resolve(compressedFile);
          });
        };
        
        img.onerror = () => {
          reject(new Error('Failed to load image'));
        };
      };
      
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };
    });
  };

  const uploadFile = async (file, fileId = null) => {
    const uniqueId = fileId || `${file.name}-${Date.now()}-${Math.random()}`;
    
    try {
      setError(null);
      
      // Mark file as uploading
      setUploadingFiles(prev => new Set(prev).add(uniqueId));
      setUploadProgress(prev => ({ ...prev, [uniqueId]: { stage: 'validating', progress: 0 } }));
      
      // Validate file
      validateFile(file);
      setUploadProgress(prev => ({ ...prev, [uniqueId]: { stage: 'compressing', progress: 0 } }));
      
      // Compress image before upload (production optimization)
      setCompressing(true);
      const compressedFile = await compressImage(file, (progress) => {
        setUploadProgress(prev => ({ 
          ...prev, 
          [uniqueId]: { stage: 'compressing', progress: Math.min(progress, 50) } 
        }));
      });
      setCompressing(false);
      
      // Show compression stats in console (for debugging)
      if (compressedFile.size < file.size) {
        const reduction = ((1 - compressedFile.size / file.size) * 100).toFixed(1);
        console.log(`Image optimized: ${(file.size / 1024 / 1024).toFixed(2)}MB → ${(compressedFile.size / 1024 / 1024).toFixed(2)}MB (${reduction}% reduction)`);
      }
      
      setUploading(true);
      setUploadProgress(prev => ({ ...prev, [uniqueId]: { stage: 'uploading', progress: 50 } }));
      
      // Create form data
      const formData = new FormData();
      formData.append('file', compressedFile);
      
      // Build dynamic folder path based on entity type and name
      let folderPath = `${entityType}`;
      if (entityName && entityName.trim()) {
        const sanitizedName = entityName.trim().replace(/[^a-zA-Z0-9\s-]/g, '').replace(/\s+/g, ' ');
        folderPath += `/${sanitizedName}`;
      }
      folderPath += `/${category}`;
      
      formData.append('folder', folderPath);

      const { ensureCsrfToken } = await import('@/lib/csrf');
      const csrfToken = await ensureCsrfToken({ force: true });
      
      // Upload to our API endpoint with progress tracking
      const xhr = new XMLHttpRequest();
      
      const uploadPromise = new Promise((resolve, reject) => {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const uploadProgress = 50 + (e.loaded / e.total) * 40; // 50-90% for upload
            setUploadProgress(prev => ({ 
              ...prev, 
              [uniqueId]: { stage: 'uploading', progress: uploadProgress } 
            }));
          }
        });
        
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const result = JSON.parse(xhr.responseText);
              resolve(result);
            } catch (e) {
              reject(new Error('Invalid response from server'));
            }
          } else {
            let detail = '';
            try {
              detail = JSON.parse(xhr.responseText)?.error || '';
            } catch {
              /* ignore */
            }
            reject(new Error(detail || `Upload failed with status ${xhr.status}`));
          }
        });
        
        xhr.addEventListener('error', () => {
          reject(new Error('Upload failed'));
        });
        
        xhr.open('POST', '/api/upload');
        xhr.withCredentials = true;
        if (csrfToken) xhr.setRequestHeader('x-csrf-token', csrfToken);
        xhr.send(formData);
      });
      
      setUploadProgress(prev => ({ ...prev, [uniqueId]: { stage: 'uploading', progress: 50 } }));
      const result = await uploadPromise;
      
      if (!result.success) {
        const errorMessage = result.error || 'Upload failed';
        const errorDetails = result.details ? ` - ${result.details}` : '';
        throw new Error(`${errorMessage}${errorDetails}`);
      }
      
      setUploadProgress(prev => ({ ...prev, [uniqueId]: { stage: 'processing', progress: 90 } }));
      
      // Add image to gallery
      const payload = result.data || result;
      const imageData = {
        url: payload.url,
        publicId: payload.publicId || payload.public_id || result.publicId,
        alt: file.name.split('.')[0],
        caption: '',
        width: payload.width ?? null,
        height: payload.height ?? null,
        format: payload.format,
        bytes: payload.bytes || payload.size,
        folder: payload.folder,
        isPrimary: images.length === 0, // First image is primary
        order: images.length,
        sortOrder: images.length,
      };

      // Only save to database if not skipping (for edit mode or when galleryId exists)
      if (!skipDatabaseSave && galleryId) {
        const addResponse = await fetch(`/api/gallery/${galleryId}/images`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(imageData),
        });

        const addResult = await addResponse.json();
        if (!addResult.success) {
          throw new Error(addResult.error || 'Failed to add image to gallery');
        }
      }

      setUploadProgress(prev => ({ ...prev, [uniqueId]: { stage: 'complete', progress: 100 } }));
      
      // Update local state
      const newImages = [...images, imageData];
      setImages(newImages);
      
      // Notify parent component
      if (onGalleryUpdate) {
        onGalleryUpdate(newImages);
      }
      
      // Clean up progress after a delay
      setTimeout(() => {
        setUploadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[uniqueId];
          return newProgress;
        });
        setUploadingFiles(prev => {
          const newSet = new Set(prev);
          newSet.delete(uniqueId);
          return newSet;
        });
      }, 1000);
      
    } catch (error) {
      console.error('Upload error:', error);
      setError(error.message);
      setUploadProgress(prev => ({ 
        ...prev, 
        [uniqueId]: { stage: 'error', progress: 0, error: error.message } 
      }));
    } finally {
      // Only set uploading to false if no files are uploading
      setTimeout(() => {
        setUploadingFiles(prev => {
          const newSet = new Set(prev);
          newSet.delete(uniqueId);
          if (newSet.size === 0) {
            setUploading(false);
            setCompressing(false);
          }
          return newSet;
        });
      }, 500);
    }
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    // Upload files in parallel (up to 3 at a time for better performance)
    const maxConcurrent = 3;
    let currentIndex = 0;
    
    const uploadNext = () => {
      if (currentIndex < files.length) {
        const file = files[currentIndex];
        const fileId = `${file.name}-${currentIndex}`;
        uploadFile(file, fileId).finally(() => {
          currentIndex++;
          uploadNext();
        });
      }
    };
    
    // Start initial batch
    for (let i = 0; i < Math.min(maxConcurrent, files.length); i++) {
      uploadNext();
      currentIndex++;
    }
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    // Upload files in parallel (up to 3 at a time for better performance)
    const maxConcurrent = 3;
    let currentIndex = 0;
    
    const uploadNext = () => {
      if (currentIndex < files.length) {
        const file = files[currentIndex];
        const fileId = `${file.name}-${currentIndex}`;
        uploadFile(file, fileId).finally(() => {
          currentIndex++;
          uploadNext();
        });
      }
    };
    
    // Start initial batch
    for (let i = 0; i < Math.min(maxConcurrent, files.length); i++) {
      uploadNext();
      currentIndex++;
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const removeImage = async (publicId) => {
    try {
      // Delete from the server first
      try {
        const { csrfHeadersAsync } = await import('@/lib/csrf');
        const cloudinaryResponse = await fetch('/api/upload', {
          method: 'DELETE',
          credentials: 'include',
          headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ publicId }),
        });

        const cloudinaryResult = await cloudinaryResponse.json();
        if (!cloudinaryResult.success) {
          console.warn('Photo deletion warning:', cloudinaryResult.error);
          // Continue anyway - the image might already be deleted
        }
      } catch (cloudinaryError) {
        console.warn('Photo deletion error:', cloudinaryError);
        // Continue anyway
      }

      // Remove from database gallery if not skipping and galleryId exists
      if (!skipDatabaseSave && galleryId) {
        const response = await fetch(`/api/gallery/${galleryId}/images?publicId=${publicId}`, {
          method: 'DELETE',
        });

        const result = await response.json();
        if (!result.success) {
          throw new Error(result.error || 'Failed to remove image from gallery');
        }
      }

      const newImages = images.filter(img => img.publicId !== publicId);
      
      // If removed image was primary, make first image primary
      const removedImage = images.find(img => img.publicId === publicId);
      if (removedImage?.isPrimary && newImages.length > 0) {
        newImages[0].isPrimary = true;
      }

      setImages(newImages);
      
      if (onGalleryUpdate) {
        onGalleryUpdate(newImages);
      }
    } catch (error) {
      console.error('Remove error:', error);
      setError(error.message);
    }
  };

  const setPrimaryImage = async (publicId) => {
    try {
      // Update in database only if not skipping and galleryId exists
      if (!skipDatabaseSave && galleryId) {
        const response = await fetch(`/api/gallery/${galleryId}/images`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ publicId, isPrimary: true }),
        });

        const result = await response.json();
        if (!result.success) {
          throw new Error(result.error || 'Failed to set primary image');
        }
      }

      const newImages = images.map(img => ({
        ...img,
        isPrimary: img.publicId === publicId
      }));

      setImages(newImages);
      
      if (onGalleryUpdate) {
        onGalleryUpdate(newImages);
      }
    } catch (error) {
      console.error('Set primary error:', error);
      setError(error.message);
    }
  };

  const updateImage = async (publicId, updates) => {
    try {
      // Update in database only if not skipping and galleryId exists
      if (!skipDatabaseSave && galleryId) {
        const response = await fetch(`/api/gallery/${galleryId}/images`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ publicId, ...updates }),
        });

        const result = await response.json();
        if (!result.success) {
          throw new Error(result.error || 'Failed to update image');
        }
      }

      const newImages = images.map(img => 
        img.publicId === publicId ? { ...img, ...updates } : img
      );

      setImages(newImages);
      
      if (onGalleryUpdate) {
        onGalleryUpdate(newImages);
      }
    } catch (error) {
      console.error('Update error:', error);
      setError(error.message);
    }
  };

  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleImageDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleImageDrop = (e, dropIndex) => {
    e.preventDefault();
    
    if (draggedIndex === null || draggedIndex === dropIndex) return;

    const newImages = [...images];
    const draggedImage = newImages[draggedIndex];
    
    // Remove dragged image
    newImages.splice(draggedIndex, 1);
    
    // Insert at new position
    newImages.splice(dropIndex, 0, draggedImage);
    
    // Update order
    newImages.forEach((img, index) => {
      img.order = index;
    });

    setImages(newImages);
    setDraggedIndex(null);
    
    if (onGalleryUpdate) {
      onGalleryUpdate(newImages);
    }
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-600">
            {images.length} / {maxImages} images
          </p>
        </div>
        {images.length > 0 && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add More
          </button>
        )}
      </div>

      {/* Upload Area */}
      {images.length === 0 && (
        <div
          className={`
            relative w-full h-48 border-2 border-dashed rounded-lg cursor-pointer transition-all
            ${dragOver ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
            ${uploading ? 'pointer-events-none opacity-50' : ''}
          `}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="flex flex-col items-center justify-center h-full p-6 text-gray-500">
            {uploadingFiles.size > 0 ? (
              <div className="w-full space-y-3">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-blue-600" />
                <p className="text-sm font-medium text-center text-gray-700">
                  Uploading {uploadingFiles.size} {uploadingFiles.size === 1 ? 'image' : 'images'}...
                </p>
                {Array.from(uploadingFiles).map((fileId) => {
                  const progress = uploadProgress[fileId] || { stage: 'starting', progress: 0 };
                  const stageLabels = {
                    validating: 'Validating...',
                    compressing: 'Optimizing...',
                    uploading: 'Uploading...',
                    processing: 'Processing...',
                    complete: 'Complete!',
                    error: 'Error'
                  };
                  
                  return (
                    <div key={fileId} className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-blue-600 h-full transition-all duration-300 ease-out"
                        style={{ width: `${progress.progress}%` }}
                      />
                      <p className="text-xs text-gray-600 mt-1 text-center">
                        {stageLabels[progress.stage] || 'Processing...'} {Math.round(progress.progress)}%
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <>
                <ImageIcon className="w-12 h-12 mb-4 text-gray-400" />
                <p className="text-lg font-medium text-gray-700 mb-2">Upload Images</p>
                <p className="text-sm text-gray-500 text-center">
                  Drag and drop images here, or click to select
                </p>
                <p className="text-xs text-gray-400 mt-2 text-center">
                  Supports: JPEG, PNG, HEIC, HEIF, WebP, AVIF, TIFF<br />
                  Max size: {maxSize / (1024 * 1024)}MB per image • Auto-optimized
                </p>
              </>
            )}
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            multiple
            onChange={handleFileSelect}
            className="hidden"
            disabled={uploading}
          />
        </div>
      )}

      {/* Images Grid */}
      {(images.length > 0 || uploadingFiles.size > 0) && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* Uploading Cards */}
          {Array.from(uploadingFiles).map((fileId) => {
            const progress = uploadProgress[fileId] || { stage: 'starting', progress: 0 };
            const stageLabels = {
              validating: 'Validating...',
              compressing: 'Optimizing...',
              uploading: 'Uploading...',
              processing: 'Processing...',
              complete: 'Complete!',
              error: 'Error'
            };
            
            return (
              <div
                key={fileId}
                className="relative bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg overflow-hidden aspect-square"
              >
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-3" />
                  <p className="text-xs font-medium text-gray-700 mb-2 text-center">
                    {stageLabels[progress.stage] || 'Processing...'}
                  </p>
                  <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                    <div 
                      className="bg-blue-600 h-full transition-all duration-300 ease-out"
                      style={{ width: `${progress.progress}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {Math.round(progress.progress)}%
                  </p>
                  {progress.error && (
                    <p className="text-xs text-red-600 mt-1 text-center">
                      {progress.error}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
          
          {/* Uploaded Images */}
          {images.map((image, index) => (
            <div
              key={`${index}-${image.publicId || image.url || ''}`}
              className="relative group bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow"
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={handleImageDragOver}
              onDrop={(e) => handleImageDrop(e, index)}
            >
              {/* Image */}
              <div className="relative aspect-square">
                <Image
                  src={image.url}
                  alt={image.alt || image.caption || 'Gallery image'}
                  fill
                  className="object-cover"
                />
                
                {/* Primary Badge */}
                {image.isPrimary && (
                  <div className="absolute top-2 left-2">
                    <span className="px-2 py-1 bg-yellow-500 text-white text-xs font-medium rounded-full flex items-center">
                      <Star className="w-3 h-3 mr-1 fill-current" />
                      Primary
                    </span>
                  </div>
                )}

                {/* Order Badge */}
                <div className="absolute top-2 right-2">
                  <span className="px-2 py-1 bg-black/70 text-white text-xs font-medium rounded">
                    {index + 1}
                  </span>
                </div>

                {/* Overlay Actions */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setPrimaryImage(image.publicId)}
                    className="p-2 bg-white/20 text-white rounded-full hover:bg-white/30 transition-colors"
                    title="Set as primary"
                  >
                    <Star className={`w-4 h-4 ${image.isPrimary ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingImage(image)}
                    className="p-2 bg-white/20 text-white rounded-full hover:bg-white/30 transition-colors"
                    title="Edit image"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(image.publicId)}
                    className="p-2 bg-red-500/80 text-white rounded-full hover:bg-red-500 transition-colors"
                    title="Remove image"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Drag Handle */}
                <div className="absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <GripVertical className="w-4 h-4 text-white" />
                </div>
              </div>

              {/* Image Info */}
              <div className="p-3">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {image.alt || 'Untitled'}
                </p>
                {image.caption && (
                  <p className="text-xs text-gray-600 truncate">
                    {image.caption}
                  </p>
                )}
                <p className="text-xs text-gray-500">
                  {image.width} × {image.height}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add More Button */}
      {images.length > 0 && images.length < maxImages && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center px-6 py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-gray-400 hover:text-gray-700 transition-colors disabled:opacity-50"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add More Images
          </button>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple
        onChange={handleFileSelect}
        className="hidden"
        disabled={uploading}
      />

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
            <p className="text-sm text-red-600">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
}
