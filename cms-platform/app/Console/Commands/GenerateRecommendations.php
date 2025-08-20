<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\RecommendationService;
use Illuminate\Console\Command;

class GenerateRecommendations extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'recommendations:generate 
                            {--user= : Generate recommendations for specific user ID}
                            {--batch-size=50 : Number of users to process per batch}
                            {--force : Force regenerate even if recent recommendations exist}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate content recommendations for users';

    private RecommendationService $recommendationService;

    public function __construct(RecommendationService $recommendationService)
    {
        parent::__construct();
        $this->recommendationService = $recommendationService;
    }

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $specificUserId = $this->option('user');
        $batchSize = (int) $this->option('batch-size');
        $force = $this->option('force');

        if ($specificUserId) {
            return $this->generateForUser($specificUserId, $force);
        }

        return $this->generateForAllUsers($batchSize, $force);
    }

    private function generateForUser($userId, $force)
    {
        $user = User::find($userId);
        
        if (!$user) {
            $this->error("User with ID {$userId} not found.");
            return 1;
        }

        $this->info("Generating recommendations for user: {$user->name} ({$user->id})");

        try {
            // Check if user already has recent recommendations
            $existingRecommendations = $this->recommendationService->getRecommendationsForUser($user);
            
            if ($existingRecommendations->isNotEmpty() && !$force) {
                $this->info("User already has {$existingRecommendations->count()} active recommendations. Use --force to regenerate.");
                return 0;
            }

            if ($force) {
                $this->recommendationService->clearCacheForUser($user);
                $this->line("Cleared existing recommendations and cache.");
            }

            $recommendations = $this->recommendationService->generateRecommendationsForUser($user);
            
            if ($recommendations->isEmpty()) {
                $this->warn("No recommendations could be generated for this user.");
                return 0;
            }

            $this->recommendationService->storeRecommendations($user, $recommendations);
            
            $this->info("✓ Generated {$recommendations->count()} recommendations for {$user->name}");
            
            // Show recommendation breakdown
            $breakdown = $recommendations->groupBy('recommendation_type')
                ->map(function ($group, $type) {
                    return [
                        'type' => $type,
                        'count' => $group->count(),
                        'avg_confidence' => round($group->avg('confidence_score'), 3)
                    ];
                });

            $this->table(
                ['Type', 'Count', 'Avg Confidence'],
                $breakdown->map(fn($item) => [$item['type'], $item['count'], $item['avg_confidence']])
            );

            return 0;
        } catch (\Exception $e) {
            $this->error("Error generating recommendations: " . $e->getMessage());
            return 1;
        }
    }

    private function generateForAllUsers($batchSize, $force)
    {
        // Get users who have some interaction history
        $query = User::whereHas('interactions', function ($q) {
            $q->where('engagement_score', '>=', 1.0);
        });

        if (!$force) {
            // Skip users who already have recent recommendations
            $query->whereDoesntHave('recommendations', function ($q) {
                $q->where('expires_at', '>', now());
            });
        }

        $totalUsers = $query->count();
        
        if ($totalUsers === 0) {
            $this->info("No users need recommendation generation.");
            return 0;
        }

        $this->info("Generating recommendations for {$totalUsers} users...");
        
        $bar = $this->output->createProgressBar($totalUsers);
        $bar->start();

        $successCount = 0;
        $errorCount = 0;
        $skippedCount = 0;

        $query->chunk($batchSize, function ($users) use (&$successCount, &$errorCount, &$skippedCount, $bar, $force) {
            foreach ($users as $user) {
                try {
                    if ($force) {
                        $this->recommendationService->clearCacheForUser($user);
                    }

                    $recommendations = $this->recommendationService->generateRecommendationsForUser($user);
                    
                    if ($recommendations->isEmpty()) {
                        $skippedCount++;
                    } else {
                        $this->recommendationService->storeRecommendations($user, $recommendations);
                        $successCount++;
                    }
                } catch (\Exception $e) {
                    $this->line("\nError for user {$user->id}: " . $e->getMessage());
                    $errorCount++;
                }
                
                $bar->advance();
            }
        });

        $bar->finish();
        $this->newLine();

        // Show summary
        $this->info("\nRecommendation generation complete:");
        $this->line("✓ Successful: {$successCount}");
        $this->line("⚠ Skipped (no recommendations): {$skippedCount}");
        $this->line("✗ Errors: {$errorCount}");

        // Show recommendation statistics
        if ($successCount > 0) {
            $this->newLine();
            $this->info("Recommendation statistics:");
            
            $stats = \App\Models\ContentRecommendation::selectRaw(
                'recommendation_type, COUNT(*) as count, AVG(confidence_score) as avg_confidence'
            )
                ->where('created_at', '>=', now()->subHour())
                ->groupBy('recommendation_type')
                ->get();

            $this->table(
                ['Type', 'Count', 'Avg Confidence'],
                $stats->map(fn($stat) => [
                    $stat->recommendation_type,
                    $stat->count,
                    round($stat->avg_confidence, 3)
                ])
            );
        }

        return $errorCount > 0 ? 1 : 0;
    }
}
