<?php

namespace App\Services;

use App\Models\MediaFile;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\ImageManager;
use Intervention\Image\Drivers\Gd\Driver;

class MediaProcessingService
{
    private ImageManager $imageManager;

    public function __construct()
    {
        $this->imageManager = new ImageManager(new Driver());
    }

    public function processUploadedFile(UploadedFile $file, $userId, $contentId = null): MediaFile
    {
        // Get file information
        $originalName = $file->getClientOriginalName();
        $extension = $file->getClientOriginalExtension();
        $fileType = MediaFile::getTypeFromExtension($extension);
        $filename = $this->generateUniqueFilename($originalName, $userId);
        $filePath = $this->getStoragePath($fileType, $userId, $filename);

        // Store the file
        $storedPath = $file->storeAs(
            dirname($filePath),
            basename($filePath),
            'private'
        );

        // Create MediaFile record
        $mediaFile = MediaFile::create([
            'user_id' => $userId,
            'content_id' => $contentId,
            'filename' => $filename,
            'original_filename' => $originalName,
            'mime_type' => $file->getMimeType(),
            'file_type' => $fileType,
            'file_size' => $file->getSize(),
            'file_path' => $storedPath,
            'upload_status' => MediaFile::STATUS_PENDING,
        ]);

        // Process the file asynchronously
        $this->processMediaFile($mediaFile);

        return $mediaFile;
    }

    public function processMediaFile(MediaFile $mediaFile): void
    {
        try {
            $mediaFile->update(['upload_status' => MediaFile::STATUS_PROCESSING]);

            switch ($mediaFile->file_type) {
                case MediaFile::TYPE_IMAGE:
                    $this->processImage($mediaFile);
                    break;
                case MediaFile::TYPE_VIDEO:
                    $this->processVideo($mediaFile);
                    break;
                case MediaFile::TYPE_AUDIO:
                    $this->processAudio($mediaFile);
                    break;
                case MediaFile::TYPE_DOCUMENT:
                    $this->processDocument($mediaFile);
                    break;
            }

            $mediaFile->update([
                'upload_status' => MediaFile::STATUS_COMPLETED,
                'processed_at' => now(),
            ]);

        } catch (\Exception $e) {
            $mediaFile->update([
                'upload_status' => MediaFile::STATUS_FAILED,
                'processing_error' => $e->getMessage(),
            ]);
        }
    }

    private function processImage(MediaFile $mediaFile): void
    {
        $filePath = Storage::path($mediaFile->file_path);
        
        try {
            $image = $this->imageManager->read($filePath);
            
            // Extract metadata
            $metadata = [
                'width' => $image->width(),
                'height' => $image->height(),
            ];

            // Generate thumbnail
            $thumbnailPath = $this->generateThumbnail($mediaFile, $image);
            
            // Generate variants (different sizes)
            $variants = $this->generateImageVariants($mediaFile, $image);

            $mediaFile->update([
                'metadata' => $metadata,
                'thumbnail_path' => $thumbnailPath,
                'variants' => $variants,
            ]);

        } catch (\Exception $e) {
            throw new \Exception("Image processing failed: " . $e->getMessage());
        }
    }

    private function processVideo(MediaFile $mediaFile): void
    {
        // For video processing, you would typically use FFmpeg
        // This is a simplified version that extracts basic metadata
        
        $filePath = Storage::path($mediaFile->file_path);
        $metadata = [];

        // Try to get video information using getimagesize for basic info
        // In production, you'd use FFmpeg or similar
        try {
            if (function_exists('getimagesize')) {
                $info = getimagesize($filePath);
                if ($info) {
                    $metadata['width'] = $info[0] ?? null;
                    $metadata['height'] = $info[1] ?? null;
                }
            }

            // Placeholder for duration - would use FFmpeg in production
            $metadata['duration'] = 0; // seconds

            // Generate video thumbnail (would use FFmpeg in production)
            $thumbnailPath = $this->generateVideoThumbnail($mediaFile);

            $mediaFile->update([
                'metadata' => $metadata,
                'thumbnail_path' => $thumbnailPath,
            ]);

        } catch (\Exception $e) {
            throw new \Exception("Video processing failed: " . $e->getMessage());
        }
    }

    private function processAudio(MediaFile $mediaFile): void
    {
        $metadata = [];
        
        // Extract audio metadata (duration, bitrate, etc.)
        // This would typically use getID3 or similar library
        try {
            // Placeholder metadata
            $metadata['duration'] = 0; // seconds
            $metadata['bitrate'] = null;
            $metadata['sample_rate'] = null;

            $mediaFile->update([
                'metadata' => $metadata,
            ]);

        } catch (\Exception $e) {
            throw new \Exception("Audio processing failed: " . $e->getMessage());
        }
    }

    private function processDocument(MediaFile $mediaFile): void
    {
        $metadata = [];
        
        try {
            // Extract document metadata (page count for PDFs, word count, etc.)
            $metadata['pages'] = 1; // placeholder

            // Generate document thumbnail (first page)
            $thumbnailPath = $this->generateDocumentThumbnail($mediaFile);

            $mediaFile->update([
                'metadata' => $metadata,
                'thumbnail_path' => $thumbnailPath,
            ]);

        } catch (\Exception $e) {
            throw new \Exception("Document processing failed: " . $e->getMessage());
        }
    }

    private function generateThumbnail(MediaFile $mediaFile, $image): string
    {
        $thumbnailSize = 300;
        $thumbnail = $image->scale(width: $thumbnailSize);
        
        $thumbnailFilename = 'thumb_' . $mediaFile->filename;
        $thumbnailPath = $this->getStoragePath('thumbnails', $mediaFile->user_id, $thumbnailFilename);
        
        // Save thumbnail
        Storage::put($thumbnailPath, $thumbnail->encode());
        
        return $thumbnailPath;
    }

    private function generateImageVariants(MediaFile $mediaFile, $image): array
    {
        $variants = [];
        $variantSizes = [
            'small' => 400,
            'medium' => 800,
            'large' => 1200,
        ];

        foreach ($variantSizes as $name => $maxWidth) {
            if ($image->width() > $maxWidth) {
                $variant = $image->scale(width: $maxWidth);
                $variantFilename = "{$name}_{$mediaFile->filename}";
                $variantPath = $this->getStoragePath('variants', $mediaFile->user_id, $variantFilename);
                
                Storage::put($variantPath, $variant->encode());
                
                $variants[$name] = [
                    'path' => $variantPath,
                    'width' => $variant->width(),
                    'height' => $variant->height(),
                ];
            }
        }

        return $variants;
    }

    private function generateVideoThumbnail(MediaFile $mediaFile): ?string
    {
        // This would use FFmpeg to extract a frame from the video
        // For now, return a placeholder
        
        try {
            // Create a placeholder image for video thumbnail
            $image = $this->imageManager->create(320, 240)->fill('cccccc');
            
            $thumbnailFilename = 'video_thumb_' . pathinfo($mediaFile->filename, PATHINFO_FILENAME) . '.jpg';
            $thumbnailPath = $this->getStoragePath('thumbnails', $mediaFile->user_id, $thumbnailFilename);
            
            Storage::put($thumbnailPath, $image->encode());
            
            return $thumbnailPath;
        } catch (\Exception $e) {
            return null;
        }
    }

    private function generateDocumentThumbnail(MediaFile $mediaFile): ?string
    {
        // This would use ImageMagick or similar to generate PDF thumbnails
        // For now, create a placeholder
        
        try {
            $image = $this->imageManager->create(240, 320)->fill('f0f0f0');
            
            $thumbnailFilename = 'doc_thumb_' . pathinfo($mediaFile->filename, PATHINFO_FILENAME) . '.jpg';
            $thumbnailPath = $this->getStoragePath('thumbnails', $mediaFile->user_id, $thumbnailFilename);
            
            Storage::put($thumbnailPath, $image->encode());
            
            return $thumbnailPath;
        } catch (\Exception $e) {
            return null;
        }
    }

    private function generateUniqueFilename(string $originalName, int $userId): string
    {
        $extension = pathinfo($originalName, PATHINFO_EXTENSION);
        $basename = pathinfo($originalName, PATHINFO_FILENAME);
        
        // Sanitize filename
        $basename = Str::slug($basename);
        
        // Add timestamp and random string for uniqueness
        $timestamp = now()->format('YmdHis');
        $random = Str::random(8);
        
        return "{$basename}_{$timestamp}_{$random}.{$extension}";
    }

    private function getStoragePath(string $type, int $userId, string $filename): string
    {
        $userFolder = 'user_' . $userId;
        
        switch ($type) {
            case MediaFile::TYPE_IMAGE:
                return "media/{$userFolder}/images/{$filename}";
            case MediaFile::TYPE_VIDEO:
                return "media/{$userFolder}/videos/{$filename}";
            case MediaFile::TYPE_AUDIO:
                return "media/{$userFolder}/audio/{$filename}";
            case MediaFile::TYPE_DOCUMENT:
                return "media/{$userFolder}/documents/{$filename}";
            case 'thumbnails':
                return "media/{$userFolder}/thumbnails/{$filename}";
            case 'variants':
                return "media/{$userFolder}/variants/{$filename}";
            default:
                return "media/{$userFolder}/misc/{$filename}";
        }
    }

    public function deleteMediaFile(MediaFile $mediaFile): void
    {
        try {
            // Delete main file
            if (Storage::exists($mediaFile->file_path)) {
                Storage::delete($mediaFile->file_path);
            }

            // Delete thumbnail
            if ($mediaFile->thumbnail_path && Storage::exists($mediaFile->thumbnail_path)) {
                Storage::delete($mediaFile->thumbnail_path);
            }

            // Delete variants
            if ($mediaFile->variants) {
                foreach ($mediaFile->variants as $variant) {
                    if (isset($variant['path']) && Storage::exists($variant['path'])) {
                        Storage::delete($variant['path']);
                    }
                }
            }

            // Delete database record
            $mediaFile->delete();

        } catch (\Exception $e) {
            throw new \Exception("Failed to delete media file: " . $e->getMessage());
        }
    }

    public function validateFile(UploadedFile $file): array
    {
        $errors = [];
        $extension = strtolower($file->getClientOriginalExtension());
        $fileType = MediaFile::getTypeFromExtension($extension);

        // Check if file type is supported
        if (!$fileType) {
            $errors[] = 'File type not supported. Supported types: ' . implode(', ', MediaFile::getSupportedExtensions());
            return $errors;
        }

        // Check file size
        $maxSize = MediaFile::getMaxFileSize($fileType);
        if ($file->getSize() > $maxSize) {
            $maxSizeMB = round($maxSize / (1024 * 1024), 1);
            $errors[] = "File size exceeds limit. Maximum size for {$fileType} files: {$maxSizeMB}MB";
        }

        // Check MIME type
        $allowedMimes = $this->getAllowedMimeTypes();
        if (!in_array($file->getMimeType(), $allowedMimes)) {
            $errors[] = 'Invalid file type based on content.';
        }

        return $errors;
    }

    private function getAllowedMimeTypes(): array
    {
        return [
            // Images
            'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
            // Videos
            'video/mp4', 'video/webm', 'video/ogg', 'video/avi', 'video/quicktime',
            // Audio
            'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/aac', 'audio/mp4', 'audio/flac',
            // Documents
            'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'text/plain', 'application/rtf', 'application/vnd.oasis.opendocument.text',
        ];
    }
}