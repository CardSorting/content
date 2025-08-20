<?php

namespace App\Http\Controllers;

use App\Models\SubscriptionPlan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Stripe\Exception\ApiErrorException;
use Stripe\Stripe;
use Stripe\Price;
use Stripe\Product;

class SubscriptionPlanController extends Controller
{
    public function __construct()
    {
        Stripe::setApiKey(config('services.stripe.secret'));
    }

    public function index()
    {
        $user = Auth::user();
        
        if (!$user->isCreator()) {
            return redirect()->route('dashboard')->with('error', 'Access denied');
        }

        $subscriptionPlans = $user->subscriptionPlans()->orderBy('created_at', 'desc')->get();

        return Inertia::render('Creator/SubscriptionPlans/Index', [
            'subscriptionPlans' => $subscriptionPlans
        ]);
    }

    public function create()
    {
        $user = Auth::user();
        
        if (!$user->isCreator()) {
            return redirect()->route('dashboard')->with('error', 'Access denied');
        }

        return Inertia::render('Creator/SubscriptionPlans/Create');
    }

    public function store(Request $request)
    {
        $user = Auth::user();
        
        if (!$user->isCreator()) {
            return redirect()->route('dashboard')->with('error', 'Access denied');
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'price' => 'required|numeric|min:0.50|max:999999.99',
            'billing_cycle' => 'required|in:monthly,yearly',
            'features' => 'nullable|array',
            'features.*' => 'string|max:255',
            'trial_days' => 'integer|min:0|max:365',
        ]);

        try {
            // Create Stripe product
            $stripeProduct = Product::create([
                'name' => $validated['name'],
                'description' => $validated['description'],
                'metadata' => [
                    'creator_id' => $user->id,
                    'creator_name' => $user->name,
                ]
            ]);

            // Create Stripe price
            $stripePrice = Price::create([
                'product' => $stripeProduct->id,
                'unit_amount' => $validated['price'] * 100, // Convert to cents
                'currency' => config('cashier.currency'),
                'recurring' => [
                    'interval' => $validated['billing_cycle'] === 'yearly' ? 'year' : 'month',
                ],
                'metadata' => [
                    'creator_id' => $user->id,
                ]
            ]);

            // Create local subscription plan
            $subscriptionPlan = $user->subscriptionPlans()->create([
                'name' => $validated['name'],
                'description' => $validated['description'],
                'price' => $validated['price'],
                'billing_cycle' => $validated['billing_cycle'],
                'stripe_price_id' => $stripePrice->id,
                'features' => $validated['features'] ?? [],
                'trial_days' => $validated['trial_days'] ?? 0,
                'active' => true,
            ]);

            return redirect()->route('creator.subscription-plans.index')
                ->with('success', 'Subscription plan created successfully!');

        } catch (ApiErrorException $e) {
            return back()->withErrors(['stripe' => 'Failed to create subscription plan in Stripe: ' . $e->getMessage()]);
        }
    }

    public function show(SubscriptionPlan $subscriptionPlan)
    {
        $user = Auth::user();
        
        if ($subscriptionPlan->creator_id !== $user->id) {
            return redirect()->route('creator.subscription-plans.index')->with('error', 'Access denied');
        }

        $subscriptionPlan->load(['activeUserSubscriptions.user']);

        return Inertia::render('Creator/SubscriptionPlans/Show', [
            'subscriptionPlan' => $subscriptionPlan,
            'subscribers' => $subscriptionPlan->activeUserSubscriptions
        ]);
    }

    public function edit(SubscriptionPlan $subscriptionPlan)
    {
        $user = Auth::user();
        
        if ($subscriptionPlan->creator_id !== $user->id) {
            return redirect()->route('creator.subscription-plans.index')->with('error', 'Access denied');
        }

        return Inertia::render('Creator/SubscriptionPlans/Edit', [
            'subscriptionPlan' => $subscriptionPlan
        ]);
    }

    public function update(Request $request, SubscriptionPlan $subscriptionPlan)
    {
        $user = Auth::user();
        
        if ($subscriptionPlan->creator_id !== $user->id) {
            return redirect()->route('creator.subscription-plans.index')->with('error', 'Access denied');
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'features' => 'nullable|array',
            'features.*' => 'string|max:255',
            'trial_days' => 'integer|min:0|max:365',
            'active' => 'boolean',
        ]);

        // Note: We don't allow changing price or billing cycle as it would require 
        // creating a new Stripe price and migrating existing subscribers

        try {
            // Update Stripe product
            if ($subscriptionPlan->stripe_price_id) {
                $stripePrice = Price::retrieve($subscriptionPlan->stripe_price_id);
                $stripeProduct = Product::update($stripePrice->product, [
                    'name' => $validated['name'],
                    'description' => $validated['description'],
                ]);
            }

            // Update local subscription plan
            $subscriptionPlan->update([
                'name' => $validated['name'],
                'description' => $validated['description'],
                'features' => $validated['features'] ?? [],
                'trial_days' => $validated['trial_days'] ?? 0,
                'active' => $validated['active'] ?? true,
            ]);

            return redirect()->route('creator.subscription-plans.show', $subscriptionPlan)
                ->with('success', 'Subscription plan updated successfully!');

        } catch (ApiErrorException $e) {
            return back()->withErrors(['stripe' => 'Failed to update subscription plan in Stripe: ' . $e->getMessage()]);
        }
    }

    public function destroy(SubscriptionPlan $subscriptionPlan)
    {
        $user = Auth::user();
        
        if ($subscriptionPlan->creator_id !== $user->id) {
            return redirect()->route('creator.subscription-plans.index')->with('error', 'Access denied');
        }

        // Check if there are active subscribers
        $activeSubscribers = $subscriptionPlan->activeUserSubscriptions()->count();
        
        if ($activeSubscribers > 0) {
            return back()->withErrors(['active_subscribers' => 
                "Cannot delete subscription plan with {$activeSubscribers} active subscribers. Please cancel all subscriptions first."
            ]);
        }

        try {
            // Archive the Stripe price (can't delete prices with subscriptions)
            if ($subscriptionPlan->stripe_price_id) {
                Price::update($subscriptionPlan->stripe_price_id, [
                    'active' => false
                ]);
            }

            // Delete local subscription plan
            $subscriptionPlan->delete();

            return redirect()->route('creator.subscription-plans.index')
                ->with('success', 'Subscription plan deleted successfully!');

        } catch (ApiErrorException $e) {
            return back()->withErrors(['stripe' => 'Failed to archive subscription plan in Stripe: ' . $e->getMessage()]);
        }
    }
}