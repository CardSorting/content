<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ContentController;
use App\Http\Controllers\CreatorDashboardController;
use App\Http\Controllers\CreatorRegistrationController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\SubscriptionPlanController;
use App\Http\Controllers\UserSubscriptionController;
use App\Http\Controllers\PurchaseController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\WebhookMonitorController;
use App\Http\Controllers\ContentFeedController;
use App\Http\Controllers\MediaUploadController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Home', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
    ]);
});

// Content routes (public)
Route::get('/content', [ContentController::class, 'index'])->name('content.index');
Route::get('/content/{content}', [ContentController::class, 'show'])->name('content.show');

Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

// Creator registration routes
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/become-creator', [CreatorRegistrationController::class, 'show'])->name('creator.register.show');
    Route::post('/become-creator', [CreatorRegistrationController::class, 'store'])->name('creator.register');
});

// Creator routes
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/creator/dashboard', [CreatorDashboardController::class, 'index'])->name('creator.dashboard');
    Route::resource('content', ContentController::class)->except(['index', 'show']);
    Route::resource('creator/subscription-plans', SubscriptionPlanController::class)->names([
        'index' => 'creator.subscription-plans.index',
        'create' => 'creator.subscription-plans.create',
        'store' => 'creator.subscription-plans.store',
        'show' => 'creator.subscription-plans.show',
        'edit' => 'creator.subscription-plans.edit',
        'update' => 'creator.subscription-plans.update',
        'destroy' => 'creator.subscription-plans.destroy',
    ]);
});

// User subscription management routes
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/subscriptions', [UserSubscriptionController::class, 'index'])->name('user.subscriptions.index');
    Route::get('/subscriptions/{userSubscription}', [UserSubscriptionController::class, 'show'])->name('user.subscriptions.show');
    Route::post('/subscriptions/{userSubscription}/cancel', [UserSubscriptionController::class, 'cancel'])->name('user.subscriptions.cancel');
    Route::post('/subscriptions/{userSubscription}/resume', [UserSubscriptionController::class, 'resume'])->name('user.subscriptions.resume');
    Route::post('/subscriptions/{userSubscription}/payment-method', [UserSubscriptionController::class, 'updatePaymentMethod'])->name('user.subscriptions.payment-method');
});

// User purchase management routes
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/purchases', [PurchaseController::class, 'index'])->name('user.purchases.index');
    Route::get('/purchases/{purchase}', [PurchaseController::class, 'show'])->name('user.purchases.show');
    Route::get('/purchases/{purchase}/invoice', [PurchaseController::class, 'downloadInvoice'])->name('user.purchases.invoice');
    Route::post('/purchases/{purchase}/refund', [PurchaseController::class, 'refund'])->name('user.purchases.refund');
});

// Payment routes
Route::middleware(['auth', 'verified'])->group(function () {
    Route::post('/payment/content/{content}/purchase', [PaymentController::class, 'purchaseContent'])->name('payment.purchase');
    Route::post('/payment/subscription/{subscriptionPlan}/subscribe', [PaymentController::class, 'subscribeToCreator'])->name('payment.subscribe');
    Route::post('/payment/subscription/{userSubscription}/cancel', [PaymentController::class, 'cancelSubscription'])->name('payment.cancel');
});

// Cart routes
Route::middleware(['auth', 'verified'])->group(function () {
    Route::post('/payment/cart/checkout', [CartController::class, 'checkout'])->name('cart.checkout');
    Route::get('/cart/success', [CartController::class, 'success'])->name('cart.success');
    Route::get('/cart/cancel', [CartController::class, 'cancel'])->name('cart.cancel');
});

// Stripe webhook (no auth middleware)
Route::post('/stripe/webhook', [PaymentController::class, 'webhook'])->name('stripe.webhook');

// Content feed and recommendation routes
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/feed', [ContentFeedController::class, 'index'])->name('content.feed');
    Route::get('/recommendations', [ContentFeedController::class, 'recommendations'])->name('content.recommendations');
    Route::get('/explore', [ContentFeedController::class, 'explore'])->name('content.explore');
    Route::post('/track-interaction', [ContentFeedController::class, 'trackInteraction'])->name('content.track-interaction');
    Route::post('/recommendations/{recommendation}/dismiss', [ContentFeedController::class, 'dismissRecommendation'])->name('recommendations.dismiss');
    Route::post('/recommendations/refresh', [ContentFeedController::class, 'refreshRecommendations'])->name('recommendations.refresh');
});

// Media upload routes
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/media', [MediaUploadController::class, 'index'])->name('media.index');
    Route::post('/media/upload', [MediaUploadController::class, 'upload'])->name('media.upload');
    Route::get('/media/{mediaFile}', [MediaUploadController::class, 'show'])->name('media.show');
    Route::patch('/media/{mediaFile}', [MediaUploadController::class, 'update'])->name('media.update');
    Route::delete('/media/{mediaFile}', [MediaUploadController::class, 'destroy'])->name('media.destroy');
    Route::get('/media/{mediaFile}/status', [MediaUploadController::class, 'status'])->name('media.status');
});

// Media serving routes (no auth required for public files)
Route::get('/media/{mediaFile}/serve', [MediaUploadController::class, 'serve'])->name('media.serve');
Route::get('/media/{mediaFile}/thumbnail', [MediaUploadController::class, 'thumbnail'])->name('media.thumbnail');
Route::get('/media/{mediaFile}/variant/{variant}', [MediaUploadController::class, 'variant'])->name('media.variant');

// Admin webhook monitoring routes
Route::middleware(['auth', 'verified'])->prefix('admin')->group(function () {
    Route::get('/webhooks', [WebhookMonitorController::class, 'index'])->name('admin.webhooks.index');
    Route::get('/webhooks/{webhookEvent}', [WebhookMonitorController::class, 'show'])->name('admin.webhooks.show');
    Route::post('/webhooks/{webhookEvent}/retry', [WebhookMonitorController::class, 'retry'])->name('admin.webhooks.retry');
    Route::post('/webhooks/bulk-retry', [WebhookMonitorController::class, 'bulkRetry'])->name('admin.webhooks.bulk-retry');
    Route::delete('/webhooks/{webhookEvent}', [WebhookMonitorController::class, 'delete'])->name('admin.webhooks.delete');
    Route::post('/webhooks/cleanup', [WebhookMonitorController::class, 'cleanup'])->name('admin.webhooks.cleanup');
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
