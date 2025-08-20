<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('media_files', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('content_id')->nullable()->constrained()->onDelete('cascade');
            $table->string('filename');
            $table->string('original_filename');
            $table->string('mime_type');
            $table->string('file_type'); // 'image', 'video', 'audio', 'document'
            $table->bigInteger('file_size'); // in bytes
            $table->string('file_path');
            $table->string('public_url')->nullable();
            $table->string('thumbnail_path')->nullable();
            $table->json('metadata')->nullable(); // width, height, duration, etc.
            $table->string('upload_status')->default('pending'); // pending, processing, completed, failed
            $table->text('processing_error')->nullable();
            $table->json('variants')->nullable(); // different sizes/qualities
            $table->boolean('is_public')->default(false);
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();
            
            $table->index(['user_id', 'file_type']);
            $table->index('upload_status');
            $table->index('is_public');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('media_files');
    }
};
