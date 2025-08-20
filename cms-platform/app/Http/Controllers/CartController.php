<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Content;
use App\Models\SubscriptionPlan;
use App\Models\Purchase;
use Stripe\Stripe;
use Stripe\Checkout\Session as StripeSession;

class CartController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth');
        Stripe::setApiKey(config('services.stripe.secret'));
    }

    public function checkout(Request $request)
    {
        $user = Auth::user();
        $items = $request->input('items', []);

        if (empty($items)) {
            return response()->json(['error' => 'Cart is empty'], 400);
        }

        $lineItems = [];
        $metadata = [];
        $totalAmount = 0;

        foreach ($items as $index => $item) {
            if ($item['type'] === 'content') {
                $content = Content::findOrFail($item['id']);
                
                // Check if user already owns this content
                $existingPurchase = Purchase::where('user_id', $user->id)
                    ->where('content_id', $content->id)
                    ->where('status', 'completed')
                    ->first();

                if ($existingPurchase) {
                    return response()->json([
                        'error' => "You already own '{$content->title}'"
                    ], 400);
                }

                $lineItems[] = [
                    'price_data' => [
                        'currency' => 'usd',
                        'product_data' => [
                            'name' => $content->title,
                            'description' => $content->description ?? 'Digital content purchase',
                            'images' => $content->thumbnail_url ? [$content->thumbnail_url] : [],
                            'metadata' => [
                                'content_id' => $content->id,
                                'creator_id' => $content->user_id,
                                'type' => 'content'
                            ]
                        ],
                        'unit_amount' => intval($content->price * 100),
                    ],
                    'quantity' => 1,
                ];

                $metadata["item_{$index}_type"] = 'content';
                $metadata["item_{$index}_id"] = $content->id;
                $metadata["item_{$index}_title"] = $content->title;
                $metadata["item_{$index}_amount"] = $content->price;
                
                $totalAmount += $content->price;

            } elseif ($item['type'] === 'subscription') {
                $subscription = SubscriptionPlan::findOrFail($item['id']);
                
                // Check if user already has this subscription
                $existingSubscription = $user->subscriptions()
                    ->where('stripe_price', $subscription->stripe_price_id)
                    ->whereIn('stripe_status', ['active', 'trialing'])
                    ->first();

                if ($existingSubscription) {
                    return response()->json([
                        'error' => "You already have an active subscription to '{$subscription->name}'"
                    ], 400);
                }

                $lineItems[] = [
                    'price' => $subscription->stripe_price_id,
                    'quantity' => 1,
                ];

                $metadata["item_{$index}_type"] = 'subscription';
                $metadata["item_{$index}_id"] = $subscription->id;
                $metadata["item_{$index}_title"] = $subscription->name;
                $metadata["item_{$index}_amount"] = $subscription->price;
                
                // Note: For subscriptions, we don't add to total as it's recurring
            }
        }

        try {
            $sessionData = [
                'payment_method_types' => ['card'],
                'line_items' => $lineItems,
                'mode' => $this->hasSubscriptions($items) ? 'subscription' : 'payment',
                'success_url' => route('cart.success') . '?session_id={CHECKOUT_SESSION_ID}',
                'cancel_url' => route('cart.cancel'),
                'customer_email' => $user->email,
                'metadata' => array_merge($metadata, [
                    'user_id' => $user->id,
                    'cart_checkout' => 'true',
                    'item_count' => count($items)
                ]),
                'automatic_tax' => [
                    'enabled' => true,
                ],
            ];

            // Add customer if they have a Stripe customer ID
            if ($user->stripe_id) {
                $sessionData['customer'] = $user->stripe_id;
            }

            // For mixed carts or payment-only, set expires_at
            if ($sessionData['mode'] === 'payment') {
                $sessionData['expires_at'] = now()->addMinutes(30)->timestamp;
            }

            $session = StripeSession::create($sessionData);

            return response()->json([
                'checkout_url' => $session->url,
                'session_id' => $session->id
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Payment processing failed: ' . $e->getMessage()
            ], 500);
        }
    }

    public function success(Request $request)
    {
        $sessionId = $request->get('session_id');
        
        if (!$sessionId) {
            return redirect()->route('dashboard')->with('error', 'Invalid checkout session');
        }

        try {
            $session = StripeSession::retrieve($sessionId);
            
            if ($session->payment_status === 'paid') {
                // Process successful purchases
                $this->processCartPurchases($session);
                
                return redirect()->route('dashboard')->with('success', 'Purchase completed successfully!');
            } else {
                return redirect()->route('dashboard')->with('error', 'Payment was not completed');
            }
        } catch (\Exception $e) {
            return redirect()->route('dashboard')->with('error', 'Error processing purchase');
        }
    }

    public function cancel()
    {
        return redirect()->route('dashboard')->with('info', 'Checkout was cancelled');
    }

    private function hasSubscriptions($items)
    {
        foreach ($items as $item) {
            if ($item['type'] === 'subscription') {
                return true;
            }
        }
        return false;
    }

    private function processCartPurchases($session)
    {
        $user = Auth::user();
        $metadata = $session->metadata;
        
        if (!isset($metadata->cart_checkout)) {
            return;
        }

        $itemCount = intval($metadata->item_count ?? 0);
        
        for ($i = 0; $i < $itemCount; $i++) {
            $type = $metadata->{"item_{$i}_type"} ?? null;
            $id = $metadata->{"item_{$i}_id"} ?? null;
            $title = $metadata->{"item_{$i}_title"} ?? null;
            $amount = floatval($metadata->{"item_{$i}_amount"} ?? 0);

            if ($type === 'content' && $id) {
                // Create purchase record for content
                Purchase::updateOrCreate(
                    [
                        'user_id' => $user->id,
                        'content_id' => $id,
                        'stripe_payment_intent_id' => $session->payment_intent,
                    ],
                    [
                        'amount' => $amount,
                        'status' => 'completed',
                        'expires_at' => null, // Lifetime access for direct purchases
                    ]
                );
            }
            // Note: Subscription processing is handled by Stripe webhooks
        }
    }
}