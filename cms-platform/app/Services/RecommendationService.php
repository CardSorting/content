<?php

namespace App\Services;

use App\Models\Content;
use App\Models\ContentRecommendation;
use App\Models\ContentTag;
use App\Models\User;
use App\Models\UserInteraction;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class RecommendationService
{
    private const CACHE_PREFIX = 'recommendations:';
    private const CACHE_DURATION = 3600; // 1 hour

    public function generateRecommendationsForUser(User $user, array $types = null): Collection
    {
        $types = $types ?? ['collaborative', 'content_based', 'trending'];
        $recommendations = collect();

        foreach ($types as $type) {
            $typeRecommendations = $this->generateByType($user, $type);
            $recommendations = $recommendations->merge($typeRecommendations);
        }

        // Remove duplicates and limit to top recommendations
        return $recommendations->unique('content_id')
            ->sortByDesc('confidence_score')
            ->take(20);
    }

    private function generateByType(User $user, string $type): Collection
    {
        $cacheKey = self::CACHE_PREFIX . "{$user->id}:{$type}";
        
        return Cache::remember($cacheKey, self::CACHE_DURATION, function () use ($user, $type) {
            switch ($type) {
                case 'collaborative':
                    return $this->collaborativeFiltering($user);
                case 'content_based':
                    return $this->contentBasedFiltering($user);
                case 'trending':
                    return $this->trendingContent($user);
                case 'similar_users':
                    return $this->similarUsersRecommendations($user);
                default:
                    return collect();
            }
        });
    }

    private function collaborativeFiltering(User $user): Collection
    {
        // Find users with similar interaction patterns
        $similarUsers = $this->findSimilarUsers($user, 10);
        
        if ($similarUsers->isEmpty()) {
            return collect();
        }

        $similarUserIds = $similarUsers->pluck('id');

        // Get highly rated content from similar users that target user hasn't interacted with
        $userInteractedContentIds = UserInteraction::where('user_id', $user->id)
            ->pluck('content_id')
            ->toArray();

        $recommendations = UserInteraction::whereIn('user_id', $similarUserIds)
            ->whereNotIn('content_id', $userInteractedContentIds)
            ->where('engagement_score', '>=', 3.0) // High engagement threshold
            ->join('contents', 'user_interactions.content_id', '=', 'contents.id')
            ->where('contents.status', 'published')
            ->select(
                'user_interactions.content_id',
                DB::raw('AVG(user_interactions.engagement_score) as avg_engagement'),
                DB::raw('COUNT(*) as interaction_count')
            )
            ->groupBy('user_interactions.content_id')
            ->having('interaction_count', '>=', 2) // At least 2 similar users liked it
            ->orderByDesc('avg_engagement')
            ->limit(15)
            ->get();

        return $recommendations->map(function ($item) {
            return [
                'content_id' => $item->content_id,
                'confidence_score' => min($item->avg_engagement / 5.0, 1.0), // Normalize to 0-1
                'recommendation_type' => 'collaborative',
                'recommendation_reasons' => [
                    'Users with similar preferences highly engaged with this content',
                    "Average engagement score: {$item->avg_engagement}",
                    "Liked by {$item->interaction_count} similar users"
                ],
                'algorithm_metadata' => [
                    'avg_engagement' => $item->avg_engagement,
                    'similar_user_count' => $item->interaction_count
                ]
            ];
        });
    }

    private function contentBasedFiltering(User $user): Collection
    {
        // Get user's preferred tags based on their interactions
        $userPreferences = $this->getUserTagPreferences($user);
        
        if ($userPreferences->isEmpty()) {
            return collect();
        }

        // Get content that hasn't been interacted with but has similar tags
        $userInteractedContentIds = UserInteraction::where('user_id', $user->id)
            ->pluck('content_id')
            ->toArray();

        $preferredTagIds = $userPreferences->pluck('tag_id')->toArray();

        $recommendations = DB::table('contents')
            ->join('content_tag', 'contents.id', '=', 'content_tag.content_id')
            ->whereIn('content_tag.content_tag_id', $preferredTagIds)
            ->whereNotIn('contents.id', $userInteractedContentIds)
            ->where('contents.status', 'published')
            ->select(
                'contents.id as content_id',
                'contents.title',
                DB::raw('SUM(content_tag.relevance_score) as tag_relevance_sum'),
                DB::raw('COUNT(content_tag.content_tag_id) as matching_tags')
            )
            ->groupBy('contents.id', 'contents.title')
            ->orderByDesc('tag_relevance_sum')
            ->limit(15)
            ->get();

        return $recommendations->map(function ($item) use ($userPreferences) {
            $confidence = min($item->tag_relevance_sum / 10.0, 1.0); // Normalize
            
            return [
                'content_id' => $item->content_id,
                'confidence_score' => $confidence,
                'recommendation_type' => 'content_based',
                'recommendation_reasons' => [
                    'Based on your interest in similar topics',
                    "Matches {$item->matching_tags} of your preferred categories",
                    'Similar to content you\'ve previously engaged with'
                ],
                'algorithm_metadata' => [
                    'tag_relevance_sum' => $item->tag_relevance_sum,
                    'matching_tags' => $item->matching_tags,
                    'user_preferences_used' => $userPreferences->count()
                ]
            ];
        });
    }

    private function trendingContent(User $user): Collection
    {
        // Get trending content from the last 7 days
        $userInteractedContentIds = UserInteraction::where('user_id', $user->id)
            ->pluck('content_id')
            ->toArray();

        $trending = UserInteraction::where('interacted_at', '>=', now()->subDays(7))
            ->whereNotIn('content_id', $userInteractedContentIds)
            ->join('contents', 'user_interactions.content_id', '=', 'contents.id')
            ->where('contents.status', 'published')
            ->select(
                'user_interactions.content_id',
                DB::raw('COUNT(DISTINCT user_interactions.user_id) as unique_users'),
                DB::raw('COUNT(*) as total_interactions'),
                DB::raw('AVG(user_interactions.engagement_score) as avg_engagement')
            )
            ->groupBy('user_interactions.content_id')
            ->having('unique_users', '>=', 3) // At least 3 different users
            ->orderByDesc('total_interactions')
            ->limit(10)
            ->get();

        return $trending->map(function ($item) {
            $confidence = min(($item->total_interactions * $item->avg_engagement) / 50.0, 1.0);
            
            return [
                'content_id' => $item->content_id,
                'confidence_score' => $confidence,
                'recommendation_type' => 'trending',
                'recommendation_reasons' => [
                    'Currently trending with high engagement',
                    "Engaged by {$item->unique_users} users this week",
                    "Average engagement score: " . round($item->avg_engagement, 1)
                ],
                'algorithm_metadata' => [
                    'unique_users' => $item->unique_users,
                    'total_interactions' => $item->total_interactions,
                    'avg_engagement' => $item->avg_engagement
                ]
            ];
        });
    }

    private function similarUsersRecommendations(User $user): Collection
    {
        $similarUsers = $this->findSimilarUsers($user, 5);
        
        if ($similarUsers->isEmpty()) {
            return collect();
        }

        $recommendations = collect();
        
        foreach ($similarUsers as $similarUser) {
            $userRecommendations = $this->getTopContentForUser($similarUser, $user);
            $recommendations = $recommendations->merge($userRecommendations);
        }

        return $recommendations->unique('content_id')
            ->sortByDesc('confidence_score')
            ->take(10);
    }

    private function findSimilarUsers(User $user, int $limit = 10): Collection
    {
        // Find users with similar interaction patterns using Jaccard similarity
        $userInteractions = UserInteraction::where('user_id', $user->id)
            ->where('engagement_score', '>=', 2.0)
            ->pluck('content_id')
            ->toArray();

        if (empty($userInteractions)) {
            return collect();
        }

        $similarUsers = DB::table('user_interactions as ui1')
            ->join('user_interactions as ui2', 'ui1.content_id', '=', 'ui2.content_id')
            ->where('ui1.user_id', $user->id)
            ->where('ui2.user_id', '!=', $user->id)
            ->where('ui1.engagement_score', '>=', 2.0)
            ->where('ui2.engagement_score', '>=', 2.0)
            ->select(
                'ui2.user_id',
                DB::raw('COUNT(*) as common_interactions')
            )
            ->groupBy('ui2.user_id')
            ->having('common_interactions', '>=', 2)
            ->orderByDesc('common_interactions')
            ->limit($limit)
            ->get();

        return User::whereIn('id', $similarUsers->pluck('user_id'))->get();
    }

    private function getUserTagPreferences(User $user): Collection
    {
        return DB::table('user_interactions')
            ->join('content_tag', 'user_interactions.content_id', '=', 'content_tag.content_id')
            ->join('content_tags', 'content_tag.content_tag_id', '=', 'content_tags.id')
            ->where('user_interactions.user_id', $user->id)
            ->where('user_interactions.engagement_score', '>=', 2.0)
            ->select(
                'content_tags.id as tag_id',
                'content_tags.name',
                'content_tags.category',
                DB::raw('AVG(user_interactions.engagement_score) as avg_engagement'),
                DB::raw('COUNT(*) as interaction_count')
            )
            ->groupBy('content_tags.id', 'content_tags.name', 'content_tags.category')
            ->orderByDesc('avg_engagement')
            ->limit(10)
            ->get();
    }

    private function getTopContentForUser(User $similarUser, User $targetUser): Collection
    {
        $targetUserInteractions = UserInteraction::where('user_id', $targetUser->id)
            ->pluck('content_id')
            ->toArray();

        $topContent = UserInteraction::where('user_id', $similarUser->id)
            ->whereNotIn('content_id', $targetUserInteractions)
            ->where('engagement_score', '>=', 3.0)
            ->join('contents', 'user_interactions.content_id', '=', 'contents.id')
            ->where('contents.status', 'published')
            ->orderByDesc('engagement_score')
            ->limit(5)
            ->get();

        return $topContent->map(function ($item) use ($similarUser) {
            return [
                'content_id' => $item->content_id,
                'confidence_score' => min($item->engagement_score / 5.0, 1.0),
                'recommendation_type' => 'similar_users',
                'recommendation_reasons' => [
                    "Highly rated by user with similar preferences",
                    "Engagement score: {$item->engagement_score}"
                ],
                'algorithm_metadata' => [
                    'similar_user_id' => $similarUser->id,
                    'engagement_score' => $item->engagement_score
                ]
            ];
        });
    }

    public function storeRecommendations(User $user, Collection $recommendations): void
    {
        $now = now();
        $expiresAt = $now->copy()->addHours(24);

        $recommendationData = $recommendations->map(function ($rec) use ($user, $now, $expiresAt) {
            return [
                'user_id' => $user->id,
                'content_id' => $rec['content_id'],
                'recommendation_type' => $rec['recommendation_type'],
                'confidence_score' => $rec['confidence_score'],
                'recommendation_reasons' => json_encode($rec['recommendation_reasons']),
                'algorithm_metadata' => json_encode($rec['algorithm_metadata'] ?? []),
                'is_dismissed' => false,
                'recommended_at' => $now,
                'expires_at' => $expiresAt,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        });

        // Clear old recommendations for this user
        ContentRecommendation::where('user_id', $user->id)->delete();

        // Insert new recommendations
        ContentRecommendation::insert($recommendationData->toArray());
    }

    public function getRecommendationsForUser(User $user, int $limit = 10): Collection
    {
        return ContentRecommendation::where('user_id', $user->id)
            ->where('expires_at', '>', now())
            ->where('is_dismissed', false)
            ->with(['content' => function ($query) {
                $query->with(['creator', 'tags']);
            }])
            ->orderByDesc('confidence_score')
            ->limit($limit)
            ->get();
    }

    public function clearCacheForUser(User $user): void
    {
        $types = ['collaborative', 'content_based', 'trending', 'similar_users'];
        
        foreach ($types as $type) {
            Cache::forget(self::CACHE_PREFIX . "{$user->id}:{$type}");
        }
    }
}