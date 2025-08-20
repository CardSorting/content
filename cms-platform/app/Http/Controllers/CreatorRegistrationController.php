<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;

class CreatorRegistrationController extends Controller
{
    public function show()
    {
        $user = auth()->user();
        
        if ($user->isCreator()) {
            return redirect()->route('creator.dashboard');
        }

        return Inertia::render('BecomeCreator');
    }

    public function store(Request $request)
    {
        $user = auth()->user();
        
        if ($user->isCreator()) {
            return redirect()->route('creator.dashboard')
                           ->with('message', 'You are already a creator!');
        }

        $validated = $request->validate([
            'creator_handle' => 'required|string|max:50|unique:users,creator_handle|alpha_dash',
            'bio' => 'required|string|max:500',
        ]);

        $user->update([
            'role' => 'creator',
            'creator_handle' => $validated['creator_handle'],
            'bio' => $validated['bio'],
        ]);

        return redirect()->route('creator.dashboard')
                        ->with('message', 'Congratulations! You are now a creator. Start creating amazing content!');
    }
}
