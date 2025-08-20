<?php

namespace App\Http\Controllers;

use App\Models\Content;
use App\Models\Purchase;
use App\Models\SubscriptionPlan;
use App\Models\UserSubscription;
use App\Models\WebhookEvent;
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
            \Log::error('Invalid Stripe webhook signature', [
                'signature' => $sigHeader,
                'payload_length' => strlen($payload)
            ]);
            return response()->json(['error' => 'Invalid signature'], 400);
        }

        try {
            // Check if we've already processed this event
            $existingEvent = WebhookEvent::where('stripe_event_id', $event['id'])->first();
            if ($existingEvent && $existingEvent->processing_status === 'processed') {
                \Log::info('Webhook event already processed', ['event_id' => $event['id']]);
                return response()->json(['status' => 'already_processed']);
            }

            // Create or update webhook event record
            $webhookEvent = WebhookEvent::updateOrCreate(
                ['stripe_event_id' => $event['id']],
                [
                    'event_type' => $event['type'],
                    'event_data' => $event,
                    'processing_status' => 'pending'
                ]
            );

            // Log webhook event for debugging
            \Log::info('Stripe webhook received', [
                'type' => $event['type'],
                'id' => $event['id'],
                'webhook_event_id' => $webhookEvent->id
            ]);

            // Handle the event
            switch ($event['type']) {
                // Checkout events
                case 'checkout.session.completed':
                    $this->handleCheckoutCompleted($event['data']['object']);
                    break;
                case 'checkout.session.expired':
                    $this->handleCheckoutExpired($event['data']['object']);
                    break;

                // Payment intent events
                case 'payment_intent.succeeded':
                    $this->handlePaymentIntentSucceeded($event['data']['object']);
                    break;
                case 'payment_intent.payment_failed':
                    $this->handlePaymentIntentFailed($event['data']['object']);
                    break;

                // Invoice events
                case 'invoice.payment_succeeded':
                    $this->handleInvoicePaymentSucceeded($event['data']['object']);
                    break;
                case 'invoice.payment_failed':
                    $this->handleInvoicePaymentFailed($event['data']['object']);
                    break;
                case 'invoice.created':
                    $this->handleInvoiceCreated($event['data']['object']);
                    break;

                // Subscription events
                case 'customer.subscription.created':
                    $this->handleSubscriptionCreated($event['data']['object']);
                    break;
                case 'customer.subscription.updated':
                    $this->handleSubscriptionUpdated($event['data']['object']);
                    break;
                case 'customer.subscription.deleted':
                    $this->handleSubscriptionDeleted($event['data']['object']);
                    break;
                case 'customer.subscription.trial_will_end':
                    $this->handleSubscriptionTrialWillEnd($event['data']['object']);
                    break;

                // Charge events
                case 'charge.succeeded':
                    $this->handleChargeSucceeded($event['data']['object']);
                    break;
                case 'charge.failed':
                    $this->handleChargeFailed($event['data']['object']);
                    break;
                case 'charge.dispute.created':
                    $this->handleChargeDisputeCreated($event['data']['object']);
                    break;

                // Refund events
                case 'charge.refunded':
                    $this->handleChargeRefunded($event['data']['object']);
                    break;

                // Customer events
                case 'customer.created':
                    $this->handleCustomerCreated($event['data']['object']);
                    break;
                case 'customer.updated':
                    $this->handleCustomerUpdated($event['data']['object']);
                    break;

                default:
                    \Log::info('Unhandled Stripe webhook event', [
                        'type' => $event['type'],
                        'id' => $event['id'],
                    ]);
            }

            // Mark webhook event as processed
            $webhookEvent->markAsProcessed();

            return response()->json(['status' => 'success']);

        } catch (\Exception $e) {
            // Mark webhook event as failed if it exists
            if (isset($webhookEvent)) {
                $webhookEvent->markAsFailed($e->getMessage());
            }

            \Log::error('Error processing Stripe webhook', [
                'type' => $event['type'] ?? 'unknown',
                'event_id' => $event['id'] ?? 'unknown',
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json(['error' => 'Webhook processing failed'], 500);
        }
    }

    // Checkout event handlers
    private function handleCheckoutCompleted($session)
    {
        \Log::info('Processing checkout.session.completed', ['session_id' => $session['id']]);
        
        // Handle cart checkout
        if (isset($session['metadata']['cart_checkout'])) {
            $this->processCartCheckout($session);
            return;
        }

        // Handle single content purchase
        if (isset($session['metadata']['type']) && $session['metadata']['type'] === 'content_purchase') {
            $contentId = $session['metadata']['content_id'];
            $userId = $session['metadata']['user_id'];
            $amount = $session['metadata']['amount'] ?? 0;

            Purchase::updateOrCreate(
                [
                    'user_id' => $userId,
                    'content_id' => $contentId,
                    'stripe_payment_intent_id' => $session['payment_intent']
                ],
                [
                    'amount' => $amount / 100, // Convert from cents
                    'status' => 'completed',
                    'expires_at' => null, // Lifetime access
                ]
            );
        }

        // Handle subscription checkout is handled by Cashier automatically
    }

    private function handleCheckoutExpired($session)
    {
        \Log::info('Processing checkout.session.expired', ['session_id' => $session['id']]);
        
        // Mark any pending purchases as expired
        if (isset($session['metadata']['type']) && $session['metadata']['type'] === 'content_purchase') {
            $contentId = $session['metadata']['content_id'];
            $userId = $session['metadata']['user_id'];
            
            Purchase::where('user_id', $userId)
                ->where('content_id', $contentId)
                ->where('status', 'pending')
                ->update(['status' => 'expired']);
        }
    }

    // Payment intent event handlers
    private function handlePaymentIntentSucceeded($paymentIntent)
    {
        \Log::info('Processing payment_intent.succeeded', ['payment_intent_id' => $paymentIntent['id']]);
        
        // Find and update related purchase
        $purchase = Purchase::where('stripe_payment_intent_id', $paymentIntent['id'])->first();
        if ($purchase && $purchase->status !== 'completed') {
            $purchase->update([
                'status' => 'completed',
                'amount' => $paymentIntent['amount'] / 100, // Convert from cents
            ]);
        }
    }

    private function handlePaymentIntentFailed($paymentIntent)
    {
        \Log::info('Processing payment_intent.payment_failed', ['payment_intent_id' => $paymentIntent['id']]);
        
        // Find and update related purchase
        $purchase = Purchase::where('stripe_payment_intent_id', $paymentIntent['id'])->first();
        if ($purchase) {
            $purchase->update(['status' => 'failed']);
        }
    }

    // Invoice event handlers
    private function handleInvoiceCreated($invoice)
    {
        \Log::info('Processing invoice.created', ['invoice_id' => $invoice['id']]);
        // Additional invoice handling can be added here
    }

    private function handleInvoicePaymentSucceeded($invoice)
    {
        \Log::info('Processing invoice.payment_succeeded', ['invoice_id' => $invoice['id']]);
        
        // Handle successful subscription payments
        if ($invoice['subscription']) {
            $subscriptionId = $invoice['subscription'];
            $userSubscription = UserSubscription::where('stripe_subscription_id', $subscriptionId)->first();
            
            if ($userSubscription && $userSubscription->status !== 'active') {
                $userSubscription->update([
                    'status' => 'active',
                    'current_period_start' => \Carbon\Carbon::createFromTimestamp($invoice['period_start']),
                    'current_period_end' => \Carbon\Carbon::createFromTimestamp($invoice['period_end']),
                ]);
            }
        }
    }

    private function handleInvoicePaymentFailed($invoice)
    {
        \Log::info('Processing invoice.payment_failed', ['invoice_id' => $invoice['id']]);
        
        if ($invoice['subscription']) {
            $subscriptionId = $invoice['subscription'];
            $userSubscription = UserSubscription::where('stripe_subscription_id', $subscriptionId)->first();
            
            if ($userSubscription) {
                $userSubscription->update(['status' => 'past_due']);
                
                // Send notification to user about failed payment
                // This could be implemented as a job or notification
            }
        }
    }

    // Subscription event handlers
    private function handleSubscriptionCreated($subscription)
    {
        \Log::info('Processing customer.subscription.created', ['subscription_id' => $subscription['id']]);
        
        // Find user by customer ID
        $user = \App\Models\User::where('stripe_id', $subscription['customer'])->first();
        if (!$user) return;

        // Find subscription plan by price ID
        $subscriptionPlan = \App\Models\SubscriptionPlan::where('stripe_price_id', $subscription['items']['data'][0]['price']['id'])->first();
        if (!$subscriptionPlan) return;

        // Create or update user subscription record
        UserSubscription::updateOrCreate(
            [
                'user_id' => $user->id,
                'stripe_subscription_id' => $subscription['id']
            ],
            [
                'subscription_plan_id' => $subscriptionPlan->id,
                'status' => $subscription['status'],
                'current_period_start' => \Carbon\Carbon::createFromTimestamp($subscription['current_period_start']),
                'current_period_end' => \Carbon\Carbon::createFromTimestamp($subscription['current_period_end']),
                'trial_ends_at' => $subscription['trial_end'] ? \Carbon\Carbon::createFromTimestamp($subscription['trial_end']) : null,
            ]
        );
    }

    private function handleSubscriptionUpdated($subscription)
    {
        \Log::info('Processing customer.subscription.updated', ['subscription_id' => $subscription['id']]);
        
        $userSubscription = UserSubscription::where('stripe_subscription_id', $subscription['id'])->first();
        
        if ($userSubscription) {
            $userSubscription->update([
                'status' => $subscription['status'],
                'current_period_start' => \Carbon\Carbon::createFromTimestamp($subscription['current_period_start']),
                'current_period_end' => \Carbon\Carbon::createFromTimestamp($subscription['current_period_end']),
                'trial_ends_at' => $subscription['trial_end'] ? \Carbon\Carbon::createFromTimestamp($subscription['trial_end']) : null,
            ]);
        }
    }

    private function handleSubscriptionDeleted($subscription)
    {
        \Log::info('Processing customer.subscription.deleted', ['subscription_id' => $subscription['id']]);
        
        $userSubscription = UserSubscription::where('stripe_subscription_id', $subscription['id'])->first();
        
        if ($userSubscription) {
            $userSubscription->update([
                'status' => 'cancelled',
                'cancelled_at' => now(),
            ]);
        }
    }

    private function handleSubscriptionTrialWillEnd($subscription)
    {
        \Log::info('Processing customer.subscription.trial_will_end', ['subscription_id' => $subscription['id']]);
        
        $userSubscription = UserSubscription::where('stripe_subscription_id', $subscription['id'])->first();
        
        if ($userSubscription) {
            // Send notification about trial ending
            // This could be implemented as a job or notification
            \Log::info('Trial ending notification', [
                'user_id' => $userSubscription->user_id,
                'subscription_plan' => $userSubscription->subscriptionPlan->name
            ]);
        }
    }

    // Charge event handlers
    private function handleChargeSucceeded($charge)
    {
        \Log::info('Processing charge.succeeded', ['charge_id' => $charge['id']]);
        
        // Additional charge success handling if needed
        if (isset($charge['metadata']['content_id'])) {
            $contentId = $charge['metadata']['content_id'];
            $userId = $charge['metadata']['user_id'] ?? null;
            
            if ($userId) {
                // Ensure purchase record exists and is marked as completed
                Purchase::updateOrCreate(
                    [
                        'user_id' => $userId,
                        'content_id' => $contentId,
                        'stripe_payment_intent_id' => $charge['payment_intent']
                    ],
                    [
                        'amount' => $charge['amount'] / 100,
                        'status' => 'completed'
                    ]
                );
            }
        }
    }

    private function handleChargeFailed($charge)
    {
        \Log::info('Processing charge.failed', ['charge_id' => $charge['id']]);
        
        // Mark related purchases as failed
        $purchase = Purchase::where('stripe_payment_intent_id', $charge['payment_intent'])->first();
        if ($purchase) {
            $purchase->update(['status' => 'failed']);
        }
    }

    private function handleChargeDisputeCreated($dispute)
    {
        \Log::warning('Processing charge.dispute.created', [
            'dispute_id' => $dispute['id'],
            'charge_id' => $dispute['charge']
        ]);
        
        // Handle dispute - mark purchase for review
        $purchase = Purchase::whereHas('content', function($query) use ($dispute) {
            // This is a simplified approach - you might need to implement better dispute tracking
        })->first();
        
        if ($purchase) {
            $purchase->update(['status' => 'disputed']);
        }
    }

    private function handleChargeRefunded($charge)
    {
        \Log::info('Processing charge.refunded', ['charge_id' => $charge['id']]);
        
        // Find the related purchase and mark as refunded
        $purchase = Purchase::where('stripe_payment_intent_id', $charge['payment_intent'])->first();
        
        if ($purchase) {
            $refundAmount = 0;
            foreach ($charge['refunds']['data'] as $refund) {
                $refundAmount += $refund['amount'];
            }
            
            $purchase->update([
                'status' => $refundAmount >= $charge['amount'] ? 'refunded' : 'partially_refunded',
                'refunded_at' => now(),
                'refund_reason' => 'Stripe refund processed'
            ]);
        }
    }

    // Customer event handlers
    private function handleCustomerCreated($customer)
    {
        \Log::info('Processing customer.created', ['customer_id' => $customer['id']]);
        
        // Update user record with Stripe customer ID if not already set
        if ($customer['email']) {
            $user = \App\Models\User::where('email', $customer['email'])->first();
            if ($user && !$user->stripe_id) {
                $user->update(['stripe_id' => $customer['id']]);
            }
        }
    }

    private function handleCustomerUpdated($customer)
    {
        \Log::info('Processing customer.updated', ['customer_id' => $customer['id']]);
        
        // Sync customer data if needed
        $user = \App\Models\User::where('stripe_id', $customer['id'])->first();
        if ($user) {
            // Update relevant user fields from customer data if needed
            // This is optional and depends on what data you want to sync
        }
    }

    // Helper methods
    private function processCartCheckout($session)
    {
        $userId = $session['metadata']['user_id'] ?? null;
        $itemCount = intval($session['metadata']['item_count'] ?? 0);
        
        if (!$userId || $itemCount === 0) {
            return;
        }

        for ($i = 0; $i < $itemCount; $i++) {
            $type = $session['metadata']["item_{$i}_type"] ?? null;
            $id = $session['metadata']["item_{$i}_id"] ?? null;
            $title = $session['metadata']["item_{$i}_title"] ?? null;
            $amount = floatval($session['metadata']["item_{$i}_amount"] ?? 0);

            if ($type === 'content' && $id) {
                // Create purchase record for content
                Purchase::updateOrCreate(
                    [
                        'user_id' => $userId,
                        'content_id' => $id,
                        'stripe_payment_intent_id' => $session['payment_intent'],
                    ],
                    [
                        'amount' => $amount,
                        'status' => 'completed',
                        'expires_at' => null, // Lifetime access for direct purchases
                    ]
                );
            }
            // Note: Subscription processing is handled by other webhook events
        }
    }
}