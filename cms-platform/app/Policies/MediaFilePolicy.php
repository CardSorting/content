<?php

namespace App\Policies;

use App\Models\MediaFile;
use App\Models\User;

class MediaFilePolicy
{
    public function view(User $user, MediaFile $mediaFile): bool
    {
        // Users can view their own media files
        if ($user->id === $mediaFile->user_id) {
            return true;
        }

        // Public media files can be viewed by anyone
        if ($mediaFile->is_public) {
            return true;
        }

        // If media file is attached to content, check content access
        if ($mediaFile->content_id) {
            return $user->canAccessContent($mediaFile->content);
        }

        return false;
    }

    public function create(User $user): bool
    {
        return true; // All authenticated users can upload files
    }

    public function update(User $user, MediaFile $mediaFile): bool
    {
        return $user->id === $mediaFile->user_id;
    }

    public function delete(User $user, MediaFile $mediaFile): bool
    {
        return $user->id === $mediaFile->user_id;
    }
}