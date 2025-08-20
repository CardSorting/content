<?php

namespace App\Http\Controllers;

use App\Models\Content;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CreatorDashboardController extends Controller
{
    public function index()
    {
        $user = auth()->user();
        
        if (!$user->isCreator()) {
            return redirect()->route('dashboard')
                           ->with('error', 'You need to be a creator to access this page');
        }

        $content = Content::where('creator_id', $user->id)
                          ->withCount(['purchases'])
                          ->latest()
                          ->paginate(10);

        $stats = [
            'total_content' => Content::where('creator_id', $user->id)->count(),
            'published_content' => Content::where('creator_id', $user->id)->where('published', true)->count(),
            'total_views' => Content::where('creator_id', $user->id)->sum('views'),
            'total_likes' => Content::where('creator_id', $user->id)->sum('likes'),
            'total_revenue' => $this->calculateTotalRevenue($user->id)
        ];

        // Get revenue data for charts and analytics
        $revenueData = $this->getRevenueAnalytics($user->id);

        // Get recent performance metrics
        $performanceMetrics = $this->getPerformanceMetrics($user->id);

        return Inertia::render('Creator/Dashboard', [
            'content' => $content,
            'stats' => $stats,
            'revenueData' => $revenueData,
            'performanceMetrics' => $performanceMetrics
        ]);
    }

    private function calculateTotalRevenue($creatorId)
    {
        // For now, return mock data
        // In a real implementation, this would calculate from purchases and subscriptions
        $ppvRevenue = Content::where('creator_id', $creatorId)
                            ->withCount('purchases')
                            ->get()
                            ->sum(function ($content) {
                                return ($content->purchases_count ?? 0) * ($content->price ?? 0);
                            });

        // Add subscription revenue calculation when implemented
        $subscriptionRevenue = 0;

        return $ppvRevenue + $subscriptionRevenue;
    }

    private function getRevenueAnalytics($creatorId)
    {
        // Mock revenue analytics data
        // Replace with real data from database
        return [
            'total' => $this->calculateTotalRevenue($creatorId),
            'subscriptions' => 0, // Will implement with subscription system
            'ppv' => $this->calculateTotalRevenue($creatorId),
            'growth' => 12.5,
            'chartData' => $this->getRevenueChartData($creatorId),
            'topContent' => $this->getTopPerformingContent($creatorId)
        ];
    }

    private function getRevenueChartData($creatorId)
    {
        // Mock chart data - replace with real monthly/weekly revenue data
        return [
            ['label' => 'Jan', 'value' => 1200],
            ['label' => 'Feb', 'value' => 1800],
            ['label' => 'Mar', 'value' => 2200],
            ['label' => 'Apr', 'value' => 1900],
            ['label' => 'May', 'value' => 2500],
            ['label' => 'Jun', 'value' => $this->calculateTotalRevenue($creatorId)]
        ];
    }

    private function getTopPerformingContent($creatorId)
    {
        return Content::where('creator_id', $creatorId)
                     ->withCount('purchases')
                     ->orderBy('purchases_count', 'desc')
                     ->take(5)
                     ->get()
                     ->map(function ($content) {
                         return [
                             'title' => $content->title,
                             'revenue' => ($content->purchases_count ?? 0) * ($content->price ?? 0),
                             'sales' => $content->purchases_count ?? 0
                         ];
                     })
                     ->toArray();
    }

    private function getPerformanceMetrics($creatorId)
    {
        return [
            'total_views_last_30_days' => Content::where('creator_id', $creatorId)
                                                ->where('created_at', '>=', now()->subDays(30))
                                                ->sum('views'),
            'avg_engagement_rate' => 8.2, // Mock data
            'subscriber_growth' => 12.5, // Mock data
            'content_completion_rate' => 76.3 // Mock data
        ];
    }
}
