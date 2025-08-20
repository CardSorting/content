<?php

namespace App\Http\Controllers;

use App\Models\Content;
use App\Models\Purchase;
use App\Models\SubscriptionPlan;
use App\Models\UserSubscription;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Cashier\Exceptions\IncompletePayment;
use Stripe\Exception\ApiErrorException;

class PaymentController extends Controller
{
    public function purchaseContent(Request $request, Content $content)
    {
        $user = Auth::user();

        if (!$user) {
            return response()->json(['error' => 'User not authenticated'], 401);
        }

        if ($content->access_level !== 'ppv') {
            return response()->json(['error' => 'Content is not available for purchase'], 400);
        }

        // Check if user already owns this content
        if ($user->canAccessContent($content)) {
            return response()->json(['error' => 'You already own this content'], 400);
        }

        try {
            // Create Stripe checkout session
            $checkoutSession = $user->checkout([
                'price_data' => [
                    'currency' => config('cashier.currency'),
                    'product_data' => [
                        'name' => $content->title,
                        'description' => $content->description,
                    ],
                    'unit_amount' => $content->price * 100, // Convert to cents
                ],
                'quantity' => 1,
            ], [
                'success_url' => route('content.show', $content) . '?payment=success',
                'cancel_url' => route('content.show', $content) . '?payment=cancelled',
                'metadata' => [
                    'content_id' => $content->id,
                    'type' => 'content_purchase',
                ],
            ]);

            // Create purchase record
            Purchase::create([
                'user_id' => $user->id,
                'content_id' => $content->id,
                'amount' => $content->price,
                'stripe_payment_intent_id' => $checkoutSession->payment_intent,
                'status' => 'pending',
            ]);

            return response()->json([
                'checkout_url' => $checkoutSession->url
            ]);

        } catch (ApiErrorException $e) {
            return response()->json(['error' => 'Payment processing failed'], 500);
        }
    }

    public function subscribeToCreator(Request $request, SubscriptionPlan $subscriptionPlan)
    {
        $user = Auth::user();

        if (!$user) {
            return response()->json(['error' => 'User not authenticated'], 401);
        }

        // Check if user is already subscribed to this creator
        $existingSubscription = $user->activeSubscriptions()
            ->whereHas('subscriptionPlan', function ($query) use ($subscriptionPlan) {
                $query->where('creator_id', $subscriptionPlan->creator_id);
            })->first();

        if ($existingSubscription) {
            return response()->json(['error' => 'You are already subscribed to this creator'], 400);
        }

        try {
            // Create Stripe subscription
            $subscription = $user->newSubscription('default', $subscriptionPlan->stripe_price_id);

            if ($subscriptionPlan->trial_days > 0) {
                $subscription->trialDays($subscriptionPlan->trial_days);
            }

            $stripeSubscription = $subscription->create();

            // Create user subscription record
            UserSubscription::create([
                'user_id' => $user->id,
                'subscription_plan_id' => $subscriptionPlan->id,
                'stripe_subscription_id' => $stripeSubscription->stripe_id,
                'status' => $stripeSubscription->stripe_status,
                'current_period_start' => $stripeSubscription->asStripeSubscription()->current_period_start,
                'current_period_end' => $stripeSubscription->asStripeSubscription()->current_period_end,
            ]);

            return response()->json([
                'message' => 'Subscription created successfully',
                'subscription_id' => $stripeSubscription->stripe_id
            ]);

        } catch (IncompletePayment $exception) {
            return response()->json([
                'payment_intent' => [
                    'id' => $exception->payment->id,
                    'client_secret' => $exception->payment->client_secret,
                ]
            ], 402);
        } catch (ApiErrorException $e) {
            return response()->json(['error' => 'Subscription creation failed'], 500);
        }
    }

    public function cancelSubscription(Request $request, UserSubscription $userSubscription)
    {
        $user = Auth::user();

        if ($userSubscription->user_id !== $user->id) {
            return response()->json(['error' => 'Unauthorized'], 403);
        }

        if (!$userSubscription->isActive()) {
            return response()->json(['error' => 'Subscription is not active'], 400);
        }

        try {
            // Cancel the Stripe subscription
            $stripeSubscription = $user->subscription('default');
            $stripeSubscription->cancel();

            // Update user subscription record
            $userSubscription->update([
                'status' => 'cancelled',
                'cancelled_at' => now(),
            ]);

            return response()->json(['message' => 'Subscription cancelled successfully']);

        } catch (ApiErrorException $e) {
            return response()->json(['error' => 'Failed to cancel subscription'], 500);
        }
    }

    public function webhook(Request $request)
    {
        $payload = $request->getContent();
        $sigHeader = $request->header('Stripe-Signature');

        try {
            $event = \Stripe\Webhook::constructEvent(
                $payload,
                $sigHeader,
                config('services.stripe.webhook_secret')
            );
        } catch (\Stripe\Exception\SignatureVerificationException $e) {
            return response()->json(['error' => 'Invalid signature'], 400);
        }

        // Handle the event
        switch ($event['type']) {
            case 'checkout.session.completed':
                $this->handleCheckoutCompleted($event['data']['object']);
                break;

            case 'invoice.payment_succeeded':
                $this->handleInvoicePaymentSucceeded($event['data']['object']);
                break;

            case 'customer.subscription.updated':
                $this->handleSubscriptionUpdated($event['data']['object']);
                break;

            case 'customer.subscription.deleted':
                $this->handleSubscriptionDeleted($event['data']['object']);
                break;

            default:
                // Unhandled event type
        }

        return response()->json(['status' => 'success']);
    }

    private function handleCheckoutCompleted($session)
    {
        if (isset($session['metadata']['type']) && $session['metadata']['type'] === 'content_purchase') {
            $contentId = $session['metadata']['content_id'];
            $purchase = Purchase::where('content_id', $contentId)
                ->where('stripe_payment_intent_id', $session['payment_intent'])
                ->first();

            if ($purchase) {
                $purchase->update(['status' => 'completed']);
            }
        }
    }

    private function handleInvoicePaymentSucceeded($invoice)
    {
        // Handle successful subscription payments
        $subscriptionId = $invoice['subscription'];
        $userSubscription = UserSubscription::where('stripe_subscription_id', $subscriptionId)->first();
        
        if ($userSubscription && $userSubscription->status !== 'active') {
            $userSubscription->update(['status' => 'active']);
        }
    }

    private function handleSubscriptionUpdated($subscription)
    {
        $userSubscription = UserSubscription::where('stripe_subscription_id', $subscription['id'])->first();
        
        if ($userSubscription) {
            $userSubscription->update([
                'status' => $subscription['status'],
                'current_period_start' => $subscription['current_period_start'],
                'current_period_end' => $subscription['current_period_end'],
            ]);
        }
    }

    private function handleSubscriptionDeleted($subscription)
    {
        $userSubscription = UserSubscription::where('stripe_subscription_id', $subscription['id'])->first();
        
        if ($userSubscription) {
            $userSubscription->update([
                'status' => 'cancelled',
                'cancelled_at' => now(),
            ]);
        }
    }
}