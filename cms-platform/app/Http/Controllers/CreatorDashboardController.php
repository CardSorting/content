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
            'total_revenue' => 0 // Will implement with payments
        ];

        return Inertia::render('Creator/Dashboard', [
            'content' => $content,
            'stats' => $stats
        ]);
    }
}
