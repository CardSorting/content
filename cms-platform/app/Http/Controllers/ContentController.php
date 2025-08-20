<?php

namespace App\Http\Controllers;

use App\Models\Content;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ContentController extends Controller
{
    public function index(Request $request)
    {
        $query = Content::with('creator')
                       ->published();

        // Search
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhere('body', 'like', "%{$search}%");
            });
        }

        // Filter by content type
        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        // Filter by access level
        if ($request->filled('access_level')) {
            $query->where('access_level', $request->access_level);
        }

        // Price range filter (for PPV content)
        if ($request->filled('min_price')) {
            $query->where('price', '>=', $request->min_price);
        }
        if ($request->filled('max_price')) {
            $query->where('price', '<=', $request->max_price);
        }

        // Date range filter
        if ($request->filled('date_range')) {
            $dateRange = $request->date_range;
            $now = now();
            
            switch ($dateRange) {
                case 'today':
                    $query->whereDate('published_at', $now->toDateString());
                    break;
                case 'week':
                    $query->whereBetween('published_at', [$now->startOfWeek(), $now->endOfWeek()]);
                    break;
                case 'month':
                    $query->whereMonth('published_at', $now->month)
                          ->whereYear('published_at', $now->year);
                    break;
                case 'year':
                    $query->whereYear('published_at', $now->year);
                    break;
            }
        }

        // Sorting
        $sort = $request->get('sort', 'latest');
        switch ($sort) {
            case 'oldest':
                $query->oldest('published_at');
                break;
            case 'most_viewed':
                $query->orderBy('views', 'desc');
                break;
            case 'most_liked':
                $query->orderBy('likes', 'desc');
                break;
            case 'price_low':
                $query->orderBy('price', 'asc');
                break;
            case 'price_high':
                $query->orderBy('price', 'desc');
                break;
            default: // latest
                $query->latest('published_at');
                break;
        }

        $content = $query->paginate(12)->withQueryString();

        return Inertia::render('Content/Index', [
            'content' => $content,
            'filters' => $request->only([
                'search', 'type', 'access_level', 'min_price', 'max_price', 
                'date_range', 'sort'
            ])
        ]);
    }

    public function show(Content $content)
    {
        $content->load('creator');
        
        $canAccess = auth()->check() 
                    ? auth()->user()->canAccessContent($content)
                    : $content->access_level === 'free';

        return Inertia::render('Content/Show', [
            'content' => $content,
            'canAccess' => $canAccess
        ]);
    }

    public function create()
    {
        $this->authorize('create', Content::class);
        
        return Inertia::render('Content/Create');
    }

    public function store(Request $request)
    {
        $this->authorize('create', Content::class);
        
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'body' => 'nullable|string',
            'type' => 'required|in:article,video,image,audio',
            'access_level' => 'required|in:free,premium,ppv',
            'price' => 'nullable|numeric|min:0',
            'published' => 'boolean'
        ]);

        if ($validated['access_level'] === 'ppv' && !$validated['price']) {
            return back()->withErrors(['price' => 'Price is required for pay-per-view content']);
        }

        $content = Content::create([
            ...$validated,
            'creator_id' => auth()->id(),
            'published_at' => $validated['published'] ? now() : null
        ]);

        return redirect()->route('content.show', $content)
                        ->with('success', 'Content created successfully');
    }

    public function edit(Content $content)
    {
        $this->authorize('update', $content);
        
        return Inertia::render('Content/Edit', [
            'content' => $content
        ]);
    }

    public function update(Request $request, Content $content)
    {
        $this->authorize('update', $content);
        
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'body' => 'nullable|string',
            'type' => 'required|in:article,video,image,audio',
            'access_level' => 'required|in:free,premium,ppv',
            'price' => 'nullable|numeric|min:0',
            'published' => 'boolean'
        ]);

        if ($validated['access_level'] === 'ppv' && !$validated['price']) {
            return back()->withErrors(['price' => 'Price is required for pay-per-view content']);
        }

        $content->update([
            ...$validated,
            'published_at' => $validated['published'] && !$content->published_at ? now() : $content->published_at
        ]);

        return redirect()->route('content.show', $content)
                        ->with('success', 'Content updated successfully');
    }

    public function destroy(Content $content)
    {
        $this->authorize('delete', $content);
        
        $content->delete();
        
        return redirect()->route('creator.dashboard')
                        ->with('success', 'Content deleted successfully');
    }
}
