<?php

namespace App\Http\Controllers;

use App\Models\UserSubscription;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Stripe\Exception\ApiErrorException;

class UserSubscriptionController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        
        $subscriptions = $user->userSubscriptions()
            ->with(['subscriptionPlan', 'subscriptionPlan.creator'])
            ->orderBy('created_at', 'desc')
            ->get();

        $activeSubscriptions = $subscriptions->where('status', 'active');
        $inactiveSubscriptions = $subscriptions->whereNotIn('status', ['active']);

        return Inertia::render('User/Subscriptions/Index', [
            'activeSubscriptions' => $activeSubscriptions->values(),
            'inactiveSubscriptions' => $inactiveSubscriptions->values(),
            'totalMonthlySpend' => $this->calculateMonthlySpend($activeSubscriptions)
        ]);
    }

    public function show(UserSubscription $userSubscription)
    {
        $user = Auth::user();
        
        if ($userSubscription->user_id !== $user->id) {
            return redirect()->route('user.subscriptions.index')->with('error', 'Access denied');
        }

        $userSubscription->load(['subscriptionPlan', 'subscriptionPlan.creator']);

        return Inertia::render('User/Subscriptions/Show', [
            'subscription' => $userSubscription
        ]);
    }

    public function cancel(UserSubscription $userSubscription)
    {
        $user = Auth::user();
        
        if ($userSubscription->user_id !== $user->id) {
            return response()->json(['error' => 'Access denied'], 403);
        }

        if (!$userSubscription->isActive()) {
            return response()->json(['error' => 'Subscription is not active'], 400);
        }

        try {
            // Cancel the Stripe subscription
            $stripeSubscription = $user->subscription('default');
            if ($stripeSubscription && $stripeSubscription->stripe_id === $userSubscription->stripe_subscription_id) {
                $stripeSubscription->cancel();
            }

            // Update local record
            $userSubscription->update([
                'status' => 'cancelled',
                'cancelled_at' => now(),
            ]);

            return response()->json(['message' => 'Subscription cancelled successfully']);

        } catch (ApiErrorException $e) {
            return response()->json(['error' => 'Failed to cancel subscription'], 500);
        }
    }

    public function resume(UserSubscription $userSubscription)
    {
        $user = Auth::user();
        
        if ($userSubscription->user_id !== $user->id) {
            return response()->json(['error' => 'Access denied'], 403);
        }

        if ($userSubscription->status !== 'cancelled') {
            return response()->json(['error' => 'Subscription cannot be resumed'], 400);
        }

        try {
            // Resume the Stripe subscription
            $stripeSubscription = $user->subscription('default');
            if ($stripeSubscription && $stripeSubscription->stripe_id === $userSubscription->stripe_subscription_id) {
                $stripeSubscription->resume();
            }

            // Update local record
            $userSubscription->update([
                'status' => 'active',
                'cancelled_at' => null,
            ]);

            return response()->json(['message' => 'Subscription resumed successfully']);

        } catch (ApiErrorException $e) {
            return response()->json(['error' => 'Failed to resume subscription'], 500);
        }
    }

    public function updatePaymentMethod(Request $request, UserSubscription $userSubscription)
    {
        $user = Auth::user();
        
        if ($userSubscription->user_id !== $user->id) {
            return response()->json(['error' => 'Access denied'], 403);
        }

        $validated = $request->validate([
            'payment_method' => 'required|string'
        ]);

        try {
            // Update the default payment method in Stripe
            $user->updateDefaultPaymentMethod($validated['payment_method']);

            return response()->json(['message' => 'Payment method updated successfully']);

        } catch (ApiErrorException $e) {
            return response()->json(['error' => 'Failed to update payment method'], 500);
        }
    }

    private function calculateMonthlySpend($activeSubscriptions)
    {
        return $activeSubscriptions->sum(function ($subscription) {
            $plan = $subscription->subscriptionPlan;
            if ($plan->billing_cycle === 'monthly') {
                return $plan->price;
            } elseif ($plan->billing_cycle === 'yearly') {
                return $plan->price / 12;
            }
            return 0;
        });
    }
}