<?php

namespace App\Http\Controllers;

use App\Models\WebhookEvent;
use Illuminate\Http\Request;
use Inertia\Inertia;

class WebhookMonitorController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth');
        // Add admin check if needed
        // $this->middleware('admin');
    }

    public function index(Request $request)
    {
        $query = WebhookEvent::query();

        // Filter by status
        if ($request->filled('status')) {
            $query->where('processing_status', $request->status);
        }

        // Filter by event type
        if ($request->filled('event_type')) {
            $query->where('event_type', $request->event_type);
        }

        // Search by Stripe event ID
        if ($request->filled('search')) {
            $query->where('stripe_event_id', 'like', '%' . $request->search . '%');
        }

        $webhookEvents = $query->orderBy('created_at', 'desc')
            ->paginate(20)
            ->withQueryString();

        // Get statistics
        $stats = [
            'total' => WebhookEvent::count(),
            'processed' => WebhookEvent::where('processing_status', 'processed')->count(),
            'failed' => WebhookEvent::where('processing_status', 'failed')->count(),
            'pending' => WebhookEvent::where('processing_status', 'pending')->count(),
            'recent_24h' => WebhookEvent::where('created_at', '>', now()->subDay())->count(),
        ];

        // Get event type breakdown
        $eventTypes = WebhookEvent::selectRaw('event_type, COUNT(*) as count')
            ->groupBy('event_type')
            ->orderByDesc('count')
            ->limit(10)
            ->get()
            ->map(function ($item) {
                return [
                    'name' => $item->event_type,
                    'count' => $item->count
                ];
            });

        return Inertia::render('Admin/WebhookMonitor', [
            'webhookEvents' => $webhookEvents,
            'stats' => $stats,
            'eventTypes' => $eventTypes,
            'filters' => $request->only(['status', 'event_type', 'search'])
        ]);
    }

    public function show(WebhookEvent $webhookEvent)
    {
        return Inertia::render('Admin/WebhookEventDetail', [
            'webhookEvent' => $webhookEvent
        ]);
    }

    public function retry(WebhookEvent $webhookEvent)
    {
        if (!$webhookEvent->canRetry()) {
            return response()->json([
                'error' => 'Event cannot be retried (max retries reached or not in failed status)'
            ], 400);
        }

        try {
            // Reset status to pending for retry
            $webhookEvent->update([
                'processing_status' => 'pending',
                'error_message' => null
            ]);

            // You could dispatch a job here to process the webhook
            // For now, we'll just mark it as ready for the command to pick up

            return response()->json([
                'message' => 'Webhook event marked for retry'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to mark event for retry: ' . $e->getMessage()
            ], 500);
        }
    }

    public function bulkRetry(Request $request)
    {
        $request->validate([
            'event_ids' => 'required|array',
            'event_ids.*' => 'exists:webhook_events,id'
        ]);

        $events = WebhookEvent::whereIn('id', $request->event_ids)->get();
        $retryCount = 0;
        $errors = [];

        foreach ($events as $event) {
            if ($event->canRetry()) {
                try {
                    $event->update([
                        'processing_status' => 'pending',
                        'error_message' => null
                    ]);
                    $retryCount++;
                } catch (\Exception $e) {
                    $errors[] = "Event {$event->id}: " . $e->getMessage();
                }
            } else {
                $errors[] = "Event {$event->id}: Cannot be retried";
            }
        }

        return response()->json([
            'message' => "{$retryCount} events marked for retry",
            'errors' => $errors
        ]);
    }

    public function delete(WebhookEvent $webhookEvent)
    {
        try {
            $webhookEvent->delete();
            return response()->json([
                'message' => 'Webhook event deleted'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to delete event: ' . $e->getMessage()
            ], 500);
        }
    }

    public function cleanup(Request $request)
    {
        $request->validate([
            'days' => 'integer|min:1|max:365',
            'status' => 'in:processed,failed,all'
        ]);

        $days = $request->input('days', 30);
        $status = $request->input('status', 'processed');
        $cutoffDate = now()->subDays($days);

        $query = WebhookEvent::where('created_at', '<', $cutoffDate);

        if ($status !== 'all') {
            $query->where('processing_status', $status);
        }

        $deletedCount = $query->delete();

        return response()->json([
            'message' => "{$deletedCount} webhook events cleaned up"
        ]);
    }
}
