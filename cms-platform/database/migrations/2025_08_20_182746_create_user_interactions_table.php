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
        Schema::create('user_interactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('content_id')->constrained()->onDelete('cascade');
            $table->string('interaction_type'); // 'view', 'like', 'share', 'purchase', 'download', 'comment'
            $table->json('interaction_data')->nullable(); // Additional interaction metadata
            $table->integer('duration_seconds')->nullable(); // Time spent on content
            $table->float('engagement_score', 8, 4)->default(0); // Calculated engagement score
            $table->timestamp('interacted_at');
            $table->timestamps();
            
            $table->index(['user_id', 'interaction_type']);
            $table->index(['content_id', 'interaction_type']);
            $table->index('interacted_at');
            $table->index('engagement_score');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_interactions');
    }
};
