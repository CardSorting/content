<?php

namespace App\Http\Controllers;

use App\Models\Purchase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class PurchaseController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        
        $query = $user->purchases()->with(['content', 'content.creator']);
        
        // Filter by status
        if ($request->has('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }
        
        // Filter by date range
        if ($request->has('date_from')) {
            $query->whereDate('created_at', '>=', $request->date_from);
        }
        
        if ($request->has('date_to')) {
            $query->whereDate('created_at', '<=', $request->date_to);
        }
        
        // Search by content title or creator name
        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->whereHas('content', function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhereHas('creator', function ($q2) use ($search) {
                      $q2->where('name', 'like', "%{$search}%");
                  });
            });
        }
        
        $purchases = $query->orderBy('created_at', 'desc')->paginate(20);
        
        // Calculate statistics
        $stats = [
            'total_purchases' => $user->purchases()->count(),
            'completed_purchases' => $user->purchases()->where('status', 'completed')->count(),
            'total_spent' => $user->purchases()->where('status', 'completed')->sum('amount'),
            'pending_purchases' => $user->purchases()->where('status', 'pending')->count(),
        ];

        return Inertia::render('User/Purchases/Index', [
            'purchases' => $purchases,
            'stats' => $stats,
            'filters' => $request->only(['status', 'date_from', 'date_to', 'search'])
        ]);
    }

    public function show(Purchase $purchase)
    {
        $user = Auth::user();
        
        if ($purchase->user_id !== $user->id) {
            return redirect()->route('user.purchases.index')->with('error', 'Access denied');
        }

        $purchase->load(['content', 'content.creator']);

        return Inertia::render('User/Purchases/Show', [
            'purchase' => $purchase
        ]);
    }

    public function downloadInvoice(Purchase $purchase)
    {
        $user = Auth::user();
        
        if ($purchase->user_id !== $user->id || $purchase->status !== 'completed') {
            return redirect()->route('user.purchases.index')->with('error', 'Access denied');
        }

        // In a real implementation, you would generate and return a PDF invoice
        // For now, we'll redirect with a success message
        return redirect()->route('user.purchases.show', $purchase)
            ->with('success', 'Invoice download functionality will be implemented');
    }

    public function refund(Request $request, Purchase $purchase)
    {
        $user = Auth::user();
        
        if ($purchase->user_id !== $user->id || $purchase->status !== 'completed') {
            return response()->json(['error' => 'Access denied'], 403);
        }

        // Check if refund is allowed (e.g., within 30 days)
        $purchaseDate = $purchase->created_at;
        $daysSincePurchase = now()->diffInDays($purchaseDate);
        
        if ($daysSincePurchase > 30) {
            return response()->json(['error' => 'Refund period has expired'], 400);
        }

        $validated = $request->validate([
            'reason' => 'required|string|max:500'
        ]);

        try {
            // In a real implementation, you would process the refund via Stripe
            // For now, we'll just update the status
            $purchase->update([
                'status' => 'refunded',
                'refund_reason' => $validated['reason'],
                'refunded_at' => now()
            ]);

            return response()->json(['message' => 'Refund request submitted successfully']);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Failed to process refund'], 500);
        }
    }
}