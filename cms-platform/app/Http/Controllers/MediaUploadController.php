<?php

namespace App\Http\Controllers;

use App\Models\MediaFile;
use App\Services\MediaProcessingService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class MediaUploadController extends Controller
{
    private MediaProcessingService $mediaProcessingService;

    public function __construct(MediaProcessingService $mediaProcessingService)
    {
        $this->mediaProcessingService = $mediaProcessingService;
    }

    public function upload(Request $request)
    {
        $request->validate([
            'file' => 'required|file',
            'content_id' => 'nullable|exists:contents,id',
        ]);

        $file = $request->file('file');
        
        // Validate file
        $validationErrors = $this->mediaProcessingService->validateFile($file);
        if (!empty($validationErrors)) {
            return response()->json([
                'success' => false,
                'message' => 'File validation failed',
                'errors' => $validationErrors
            ], 422);
        }

        try {
            $mediaFile = $this->mediaProcessingService->processUploadedFile(
                $file,
                Auth::id(),
                $request->input('content_id')
            );

            return response()->json([
                'success' => true,
                'message' => 'File uploaded successfully',
                'media_file' => [
                    'id' => $mediaFile->id,
                    'filename' => $mediaFile->filename,
                    'original_filename' => $mediaFile->original_filename,
                    'file_type' => $mediaFile->file_type,
                    'file_size' => $mediaFile->getFormattedFileSize(),
                    'upload_status' => $mediaFile->upload_status,
                    'thumbnail_url' => $mediaFile->getThumbnailUrl(),
                    'public_url' => $mediaFile->getPublicUrl(),
                ]
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Upload failed: ' . $e->getMessage()
            ], 500);
        }
    }

    public function index(Request $request)
    {
        $query = MediaFile::where('user_id', Auth::id())
            ->with('content')
            ->orderBy('created_at', 'desc');

        // Filter by file type
        if ($request->has('type')) {
            $query->byType($request->input('type'));
        }

        // Filter by upload status
        if ($request->has('status')) {
            $query->where('upload_status', $request->input('status'));
        }

        // Search by filename
        if ($request->has('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('filename', 'like', "%{$search}%")
                  ->orWhere('original_filename', 'like', "%{$search}%");
            });
        }

        $mediaFiles = $query->paginate(20);

        return Inertia::render('Media/Index', [
            'mediaFiles' => $mediaFiles->through(function ($file) {
                return [
                    'id' => $file->id,
                    'filename' => $file->filename,
                    'original_filename' => $file->original_filename,
                    'file_type' => $file->file_type,
                    'file_size' => $file->getFormattedFileSize(),
                    'upload_status' => $file->upload_status,
                    'thumbnail_url' => $file->getThumbnailUrl(),
                    'public_url' => $file->getPublicUrl(),
                    'created_at' => $file->created_at->format('M j, Y'),
                    'dimensions' => $file->getDimensions(),
                    'duration' => $file->getDurationFormatted(),
                    'content' => $file->content ? [
                        'id' => $file->content->id,
                        'title' => $file->content->title,
                    ] : null,
                ];
            }),
            'filters' => $request->only(['type', 'status', 'search']),
        ]);
    }

    public function show(MediaFile $mediaFile)
    {
        $this->authorize('view', $mediaFile);

        return Inertia::render('Media/Show', [
            'mediaFile' => [
                'id' => $mediaFile->id,
                'filename' => $mediaFile->filename,
                'original_filename' => $mediaFile->original_filename,
                'file_type' => $mediaFile->file_type,
                'file_size' => $mediaFile->getFormattedFileSize(),
                'upload_status' => $mediaFile->upload_status,
                'processing_error' => $mediaFile->processing_error,
                'thumbnail_url' => $mediaFile->getThumbnailUrl(),
                'public_url' => $mediaFile->getPublicUrl(),
                'metadata' => $mediaFile->metadata,
                'variants' => $mediaFile->variants,
                'is_public' => $mediaFile->is_public,
                'created_at' => $mediaFile->created_at->format('M j, Y H:i'),
                'processed_at' => $mediaFile->processed_at?->format('M j, Y H:i'),
                'dimensions' => $mediaFile->getDimensions(),
                'duration' => $mediaFile->getDurationFormatted(),
                'content' => $mediaFile->content ? [
                    'id' => $mediaFile->content->id,
                    'title' => $mediaFile->content->title,
                ] : null,
            ]
        ]);
    }

    public function serve(MediaFile $mediaFile)
    {
        $this->authorize('view', $mediaFile);

        if (!Storage::exists($mediaFile->file_path)) {
            abort(404, 'File not found');
        }

        $headers = [
            'Content-Type' => $mediaFile->mime_type,
            'Content-Disposition' => 'inline; filename="' . $mediaFile->original_filename . '"',
            'Cache-Control' => 'public, max-age=3600',
        ];

        return Storage::response($mediaFile->file_path, null, $headers);
    }

    public function thumbnail(MediaFile $mediaFile)
    {
        $this->authorize('view', $mediaFile);

        if (!$mediaFile->thumbnail_path || !Storage::exists($mediaFile->thumbnail_path)) {
            abort(404, 'Thumbnail not found');
        }

        $headers = [
            'Content-Type' => 'image/jpeg',
            'Cache-Control' => 'public, max-age=86400',
        ];

        return Storage::response($mediaFile->thumbnail_path, null, $headers);
    }

    public function variant(MediaFile $mediaFile, string $variant)
    {
        $this->authorize('view', $mediaFile);

        if (!$mediaFile->hasVariant($variant)) {
            abort(404, 'Variant not found');
        }

        $variantPath = $mediaFile->variants[$variant]['path'];
        
        if (!Storage::exists($variantPath)) {
            abort(404, 'Variant file not found');
        }

        $headers = [
            'Content-Type' => $mediaFile->mime_type,
            'Cache-Control' => 'public, max-age=86400',
        ];

        return Storage::response($variantPath, null, $headers);
    }

    public function update(Request $request, MediaFile $mediaFile)
    {
        $this->authorize('update', $mediaFile);

        $request->validate([
            'filename' => 'sometimes|string|max:255',
            'is_public' => 'sometimes|boolean',
            'content_id' => 'nullable|exists:contents,id',
        ]);

        $mediaFile->update($request->only(['filename', 'is_public', 'content_id']));

        return response()->json([
            'success' => true,
            'message' => 'Media file updated successfully',
            'media_file' => [
                'id' => $mediaFile->id,
                'filename' => $mediaFile->filename,
                'is_public' => $mediaFile->is_public,
                'content_id' => $mediaFile->content_id,
            ]
        ]);
    }

    public function destroy(MediaFile $mediaFile)
    {
        $this->authorize('delete', $mediaFile);

        try {
            $this->mediaProcessingService->deleteMediaFile($mediaFile);

            return response()->json([
                'success' => true,
                'message' => 'Media file deleted successfully'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete media file: ' . $e->getMessage()
            ], 500);
        }
    }

    public function status(MediaFile $mediaFile)
    {
        $this->authorize('view', $mediaFile);

        return response()->json([
            'id' => $mediaFile->id,
            'upload_status' => $mediaFile->upload_status,
            'processing_error' => $mediaFile->processing_error,
            'processed_at' => $mediaFile->processed_at,
            'thumbnail_url' => $mediaFile->getThumbnailUrl(),
        ]);
    }
}
