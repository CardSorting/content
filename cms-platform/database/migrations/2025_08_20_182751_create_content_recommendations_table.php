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
        Schema::create('content_recommendations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->foreignId('content_id')->constrained()->onDelete('cascade');
            $table->string('recommendation_type'); // 'collaborative', 'content_based', 'trending', 'similar_users'
            $table->float('confidence_score', 8, 4); // Algorithm confidence (0-1)
            $table->json('recommendation_reasons'); // Reasons for recommendation
            $table->json('algorithm_metadata')->nullable(); // Algorithm-specific data
            $table->boolean('is_dismissed')->default(false);
            $table->timestamp('recommended_at');
            $table->timestamp('expires_at');
            $table->timestamps();
            
            $table->unique(['user_id', 'content_id', 'recommendation_type']);
            $table->index(['user_id', 'confidence_score']);
            $table->index(['content_id', 'confidence_score']);
            $table->index('expires_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('content_recommendations');
    }
};
