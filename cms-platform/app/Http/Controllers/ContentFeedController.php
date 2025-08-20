<?php

namespace App\Http\Controllers;

use App\Models\Content;
use App\Models\ContentRecommendation;
use App\Models\ContentTag;
use App\Models\UserInteraction;
use App\Services\RecommendationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class ContentFeedController extends Controller
{
    private RecommendationService $recommendationService;

    public function __construct(RecommendationService $recommendationService)
    {
        $this->middleware('auth');
        $this->recommendationService = $recommendationService;
    }

    public function index(Request $request)
    {
        $user = Auth::user();
        $feedType = $request->input('feed', 'personalized');

        switch ($feedType) {
            case 'trending':
                $content = $this->getTrendingContent($request);
                break;
            case 'following':
                $content = $this->getFollowingContent($request);
                break;
            case 'category':
                $content = $this->getCategoryContent($request);
                break;
            case 'recommended':
                $content = $this->getRecommendedContent($request);
                break;
            default:
                $content = $this->getPersonalizedFeed($request);
        }

        $trendingTags = ContentTag::getTrendingTags(8);
        $featuredTags = ContentTag::featured()->limit(6)->get();

        return Inertia::render('ContentFeed/Index', [
            'content' => $content,
            'feedType' => $feedType,
            'trendingTags' => $trendingTags,
            'featuredTags' => $featuredTags,
            'userInterests' => $this->getUserInterests($user),
        ]);
    }

    public function recommendations(Request $request)
    {
        $user = Auth::user();
        
        // Generate fresh recommendations if needed
        $existingRecommendations = $this->recommendationService->getRecommendationsForUser($user);
        
        if ($existingRecommendations->isEmpty()) {
            $recommendations = $this->recommendationService->generateRecommendationsForUser($user);
            $this->recommendationService->storeRecommendations($user, $recommendations);
            $existingRecommendations = $this->recommendationService->getRecommendationsForUser($user);
        }

        return Inertia::render('ContentFeed/Recommendations', [
            'recommendations' => $existingRecommendations,
            'userInterests' => $this->getUserInterests($user),
        ]);
    }

    public function trackInteraction(Request $request)
    {
        $request->validate([
            'content_id' => 'required|exists:contents,id',
            'interaction_type' => 'required|in:view,like,share,bookmark,rate,comment',
            'duration_seconds' => 'nullable|integer|min:0',
            'interaction_data' => 'nullable|array',
        ]);

        $user = Auth::user();
        
        $interaction = UserInteraction::updateOrCreate(
            [
                'user_id' => $user->id,
                'content_id' => $request->content_id,
                'interaction_type' => $request->interaction_type,
            ],
            [
                'duration_seconds' => $request->duration_seconds,
                'interaction_data' => $request->interaction_data ?? [],
                'interacted_at' => now(),
            ]
        );

        $interaction->updateEngagementScore();

        // Clear recommendation cache to reflect new preferences
        $this->recommendationService->clearCacheForUser($user);

        return response()->json([
            'success' => true,
            'engagement_score' => $interaction->engagement_score,
        ]);
    }

    public function dismissRecommendation(Request $request, ContentRecommendation $recommendation)
    {
        $user = Auth::user();

        if ($recommendation->user_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        $recommendation->update(['is_dismissed' => true]);

        return response()->json(['success' => true]);
    }

    public function refreshRecommendations(Request $request)
    {
        $user = Auth::user();
        
        // Clear cache and generate new recommendations
        $this->recommendationService->clearCacheForUser($user);
        
        $recommendations = $this->recommendationService->generateRecommendationsForUser($user);
        $this->recommendationService->storeRecommendations($user, $recommendations);
        
        $freshRecommendations = $this->recommendationService->getRecommendationsForUser($user);

        return response()->json([
            'success' => true,
            'recommendations' => $freshRecommendations,
        ]);
    }

    public function explore(Request $request)
    {
        $query = Content::where('status', 'published')
            ->with(['creator', 'tags'])
            ->withCount(['interactions', 'purchases']);

        // Apply filters
        if ($request->filled('tag')) {
            $query->whereHas('tags', function ($q) use ($request) {
                $q->where('slug', $request->tag);
            });
        }

        if ($request->filled('creator')) {
            $query->where('user_id', $request->creator);
        }

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        if ($request->filled('access_level')) {
            $query->where('access_level', $request->access_level);
        }

        if ($request->filled('price_range')) {
            [$min, $max] = explode('-', $request->price_range);
            $query->whereBetween('price', [(float)$min, (float)$max]);
        }

        // Apply sorting
        $sortBy = $request->input('sort', 'recent');
        switch ($sortBy) {
            case 'popular':
                $query->orderByDesc('interactions_count');
                break;
            case 'revenue':
                $query->orderByDesc('purchases_count');
                break;
            case 'price_low':
                $query->orderBy('price');
                break;
            case 'price_high':
                $query->orderByDesc('price');
                break;
            default:
                $query->orderByDesc('created_at');
        }

        $content = $query->paginate(20)->withQueryString();

        $filters = [
            'tags' => ContentTag::popular()->limit(20)->get(),
            'creators' => \App\Models\User::where('role', 'creator')
                ->withCount('contents')
                ->having('contents_count', '>', 0)
                ->orderByDesc('contents_count')
                ->limit(15)
                ->get(),
            'types' => Content::select('type')
                ->groupBy('type')
                ->orderBy('type')
                ->pluck('type'),
            'price_ranges' => [
                ['label' => 'Free', 'value' => '0-0'],
                ['label' => 'Under $10', 'value' => '0-10'],
                ['label' => '$10 - $50', 'value' => '10-50'],
                ['label' => '$50 - $100', 'value' => '50-100'],
                ['label' => 'Over $100', 'value' => '100-10000'],
            ],
        ];

        return Inertia::render('ContentFeed/Explore', [
            'content' => $content,
            'filters' => $filters,
            'currentFilters' => $request->only(['tag', 'creator', 'type', 'access_level', 'price_range', 'sort']),
        ]);
    }

    private function getPersonalizedFeed(Request $request)
    {
        $user = Auth::user();
        
        // Get a mix of recommended, trending, and following content
        $recommendedContent = $this->recommendationService->getRecommendationsForUser($user, 8);
        $trendingContent = $this->getTrendingContent($request, 6);
        $followingContent = $this->getFollowingContent($request, 6);

        // Combine and shuffle for variety
        $allContent = collect()
            ->merge($recommendedContent->pluck('content'))
            ->merge($trendingContent->items())
            ->merge($followingContent->items())
            ->unique('id')
            ->shuffle()
            ->take(20);

        return $allContent;
    }

    private function getTrendingContent(Request $request, int $limit = 20)
    {
        return Content::whereHas('interactions', function ($query) {
                $query->where('interacted_at', '>=', now()->subDays(7));
            })
            ->withCount(['interactions' => function ($query) {
                $query->where('interacted_at', '>=', now()->subDays(7));
            }])
            ->with(['creator', 'tags'])
            ->where('status', 'published')
            ->orderByDesc('interactions_count')
            ->paginate($limit);
    }

    private function getFollowingContent(Request $request, int $limit = 20)
    {
        $user = Auth::user();
        
        // For now, get content from creators the user has purchased from
        $followedCreatorIds = \App\Models\Purchase::where('user_id', $user->id)
            ->join('contents', 'purchases.content_id', '=', 'contents.id')
            ->distinct()
            ->pluck('contents.user_id');

        return Content::whereIn('user_id', $followedCreatorIds)
            ->where('status', 'published')
            ->with(['creator', 'tags'])
            ->orderByDesc('created_at')
            ->paginate($limit);
    }

    private function getCategoryContent(Request $request, int $limit = 20)
    {
        $tag = $request->input('tag');
        
        $query = Content::where('status', 'published')
            ->with(['creator', 'tags']);

        if ($tag) {
            $query->whereHas('tags', function ($q) use ($tag) {
                $q->where('slug', $tag);
            });
        }

        return $query->orderByDesc('created_at')->paginate($limit);
    }

    private function getRecommendedContent(Request $request, int $limit = 20)
    {
        $user = Auth::user();
        $recommendations = $this->recommendationService->getRecommendationsForUser($user, $limit);
        
        return $recommendations->map(function ($rec) {
            return $rec->content;
        });
    }

    private function getUserInterests($user)
    {
        return UserInteraction::where('user_id', $user->id)
            ->join('content_tag', 'user_interactions.content_id', '=', 'content_tag.content_id')
            ->join('content_tags', 'content_tag.content_tag_id', '=', 'content_tags.id')
            ->where('user_interactions.engagement_score', '>=', 2.0)
            ->select(
                'content_tags.name',
                'content_tags.slug',
                'content_tags.color',
                \DB::raw('AVG(user_interactions.engagement_score) as avg_engagement'),
                \DB::raw('COUNT(*) as interaction_count')
            )
            ->groupBy('content_tags.id', 'content_tags.name', 'content_tags.slug', 'content_tags.color')
            ->orderByDesc('avg_engagement')
            ->limit(8)
            ->get();
    }
}
