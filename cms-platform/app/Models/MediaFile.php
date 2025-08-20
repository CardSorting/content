<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class MediaFile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'content_id',
        'filename',
        'original_filename',
        'mime_type',
        'file_type',
        'file_size',
        'file_path',
        'public_url',
        'thumbnail_path',
        'metadata',
        'upload_status',
        'processing_error',
        'variants',
        'is_public',
        'processed_at',
    ];

    protected $casts = [
        'metadata' => 'array',
        'variants' => 'array',
        'is_public' => 'boolean',
        'processed_at' => 'datetime',
        'file_size' => 'integer',
    ];

    // File types
    const TYPE_IMAGE = 'image';
    const TYPE_VIDEO = 'video';
    const TYPE_AUDIO = 'audio';
    const TYPE_DOCUMENT = 'document';

    // Upload statuses
    const STATUS_PENDING = 'pending';
    const STATUS_PROCESSING = 'processing';
    const STATUS_COMPLETED = 'completed';
    const STATUS_FAILED = 'failed';

    // Supported file types
    const SUPPORTED_TYPES = [
        'image' => ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'],
        'video' => ['mp4', 'webm', 'ogg', 'avi', 'mov', 'wmv'],
        'audio' => ['mp3', 'wav', 'ogg', 'aac', 'm4a', 'flac'],
        'document' => ['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt'],
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function content(): BelongsTo
    {
        return $this->belongsTo(Content::class);
    }

    public function getPublicUrl(): string
    {
        if ($this->public_url) {
            return $this->public_url;
        }

        if ($this->is_public) {
            return Storage::url($this->file_path);
        }

        return route('media.serve', ['mediaFile' => $this->id]);
    }

    public function getThumbnailUrl(): ?string
    {
        if (!$this->thumbnail_path) {
            return null;
        }

        if ($this->is_public) {
            return Storage::url($this->thumbnail_path);
        }

        return route('media.thumbnail', ['mediaFile' => $this->id]);
    }

    public function getFormattedFileSize(): string
    {
        $bytes = $this->file_size;
        $units = ['B', 'KB', 'MB', 'GB', 'TB'];
        
        for ($i = 0; $bytes > 1024; $i++) {
            $bytes /= 1024;
        }

        return round($bytes, 2) . ' ' . $units[$i];
    }

    public function getDurationFormatted(): ?string
    {
        if (!isset($this->metadata['duration'])) {
            return null;
        }

        $seconds = $this->metadata['duration'];
        $hours = floor($seconds / 3600);
        $minutes = floor(($seconds % 3600) / 60);
        $seconds = $seconds % 60;

        if ($hours > 0) {
            return sprintf('%d:%02d:%02d', $hours, $minutes, $seconds);
        }

        return sprintf('%d:%02d', $minutes, $seconds);
    }

    public function getDimensions(): ?array
    {
        if ($this->file_type !== self::TYPE_IMAGE && $this->file_type !== self::TYPE_VIDEO) {
            return null;
        }

        $width = $this->metadata['width'] ?? null;
        $height = $this->metadata['height'] ?? null;

        if (!$width || !$height) {
            return null;
        }

        return [
            'width' => $width,
            'height' => $height,
            'aspect_ratio' => round($width / $height, 2),
        ];
    }

    public function hasVariant($variant): bool
    {
        return isset($this->variants[$variant]);
    }

    public function getVariantUrl($variant): ?string
    {
        if (!$this->hasVariant($variant)) {
            return null;
        }

        $variantPath = $this->variants[$variant]['path'];
        
        if ($this->is_public) {
            return Storage::url($variantPath);
        }

        return route('media.variant', ['mediaFile' => $this->id, 'variant' => $variant]);
    }

    public function isImage(): bool
    {
        return $this->file_type === self::TYPE_IMAGE;
    }

    public function isVideo(): bool
    {
        return $this->file_type === self::TYPE_VIDEO;
    }

    public function isAudio(): bool
    {
        return $this->file_type === self::TYPE_AUDIO;
    }

    public function isDocument(): bool
    {
        return $this->file_type === self::TYPE_DOCUMENT;
    }

    public function isPending(): bool
    {
        return $this->upload_status === self::STATUS_PENDING;
    }

    public function isProcessing(): bool
    {
        return $this->upload_status === self::STATUS_PROCESSING;
    }

    public function isCompleted(): bool
    {
        return $this->upload_status === self::STATUS_COMPLETED;
    }

    public function isFailed(): bool
    {
        return $this->upload_status === self::STATUS_FAILED;
    }

    // Scopes
    public function scopeCompleted($query)
    {
        return $query->where('upload_status', self::STATUS_COMPLETED);
    }

    public function scopeByType($query, $type)
    {
        return $query->where('file_type', $type);
    }

    public function scopePublic($query)
    {
        return $query->where('is_public', true);
    }

    public function scopePrivate($query)
    {
        return $query->where('is_public', false);
    }

    public static function getSupportedExtensions(): array
    {
        return array_merge(...array_values(self::SUPPORTED_TYPES));
    }

    public static function getTypeFromExtension($extension): ?string
    {
        $extension = strtolower($extension);
        
        foreach (self::SUPPORTED_TYPES as $type => $extensions) {
            if (in_array($extension, $extensions)) {
                return $type;
            }
        }

        return null;
    }

    public static function getMaxFileSize($type = null): int
    {
        // Return max file size in bytes
        $limits = [
            'image' => 10 * 1024 * 1024, // 10MB
            'video' => 500 * 1024 * 1024, // 500MB
            'audio' => 50 * 1024 * 1024, // 50MB
            'document' => 25 * 1024 * 1024, // 25MB
        ];

        if ($type && isset($limits[$type])) {
            return $limits[$type];
        }

        return max($limits); // Return largest limit if no type specified
    }
}
