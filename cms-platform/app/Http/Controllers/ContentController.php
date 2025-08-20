<?php

namespace App\Http\Controllers;

use App\Models\Content;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ContentController extends Controller
{
    public function index()
    {
        $content = Content::with('creator')
                         ->published()
                         ->latest('published_at')
                         ->paginate(12);

        return Inertia::render('Content/Index', [
            'content' => $content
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
