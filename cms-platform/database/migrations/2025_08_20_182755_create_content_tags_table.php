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
        Schema::create('content_tags', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->string('category')->nullable(); // 'topic', 'genre', 'difficulty', 'format'
            $table->string('color', 7)->default('#6366f1'); // Hex color for UI
            $table->integer('content_count')->default(0); // Cached count
            $table->boolean('is_featured')->default(false);
            $table->timestamps();
            
            $table->index('category');
            $table->index('is_featured');
            $table->index('content_count');
        });
        
        // Create pivot table for content-tag relationships
        Schema::create('content_tag', function (Blueprint $table) {
            $table->id();
            $table->foreignId('content_id')->constrained()->onDelete('cascade');
            $table->foreignId('content_tag_id')->constrained()->onDelete('cascade');
            $table->float('relevance_score', 8, 4)->default(1.0); // How relevant the tag is to content
            $table->timestamps();
            
            $table->unique(['content_id', 'content_tag_id']);
            $table->index('relevance_score');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('content_tag');
        Schema::dropIfExists('content_tags');
    }
};
