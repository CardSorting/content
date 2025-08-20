<?php

namespace App\Services;

use Stripe\Stripe;
use Stripe\WebhookEndpoint;

class StripeWebhookService
{
    private array $requiredEvents = [
        // Checkout events
        'checkout.session.completed',
        'checkout.session.expired',
        
        // Payment intent events
        'payment_intent.succeeded',
        'payment_intent.payment_failed',
        
        // Invoice events (for subscriptions)
        'invoice.created',
        'invoice.payment_succeeded',
        'invoice.payment_failed',
        
        // Subscription events
        'customer.subscription.created',
        'customer.subscription.updated',
        'customer.subscription.deleted',
        'customer.subscription.trial_will_end',
        
        // Charge events
        'charge.succeeded',
        'charge.failed',
        'charge.dispute.created',
        'charge.refunded',
        
        // Customer events
        'customer.created',
        'customer.updated',
    ];

    public function __construct()
    {
        Stripe::setApiKey(config('services.stripe.secret'));
    }

    public function createWebhookEndpoint(string $url)
    {
        try {
            $webhook = WebhookEndpoint::create([
                'url' => $url,
                'enabled_events' => $this->requiredEvents,
                'description' => 'CMS Platform Webhook Endpoint - ' . config('app.name'),
                'api_version' => '2023-10-16', // Use the latest API version
            ]);

            return [
                'success' => true,
                'webhook_id' => $webhook->id,
                'webhook_secret' => $webhook->secret,
                'url' => $webhook->url,
                'enabled_events' => $webhook->enabled_events,
            ];

        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
            ];
        }
    }

    public function updateWebhookEndpoint(string $webhookId, string $url = null)
    {
        try {
            $updateData = [
                'enabled_events' => $this->requiredEvents,
            ];

            if ($url) {
                $updateData['url'] = $url;
            }

            $webhook = WebhookEndpoint::update($webhookId, $updateData);

            return [
                'success' => true,
                'webhook_id' => $webhook->id,
                'url' => $webhook->url,
                'enabled_events' => $webhook->enabled_events,
            ];

        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
            ];
        }
    }

    public function listWebhookEndpoints()
    {
        try {
            $webhooks = WebhookEndpoint::all(['limit' => 100]);

            return [
                'success' => true,
                'webhooks' => $webhooks->data,
            ];

        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
            ];
        }
    }

    public function deleteWebhookEndpoint(string $webhookId)
    {
        try {
            $webhook = WebhookEndpoint::retrieve($webhookId);
            $webhook->delete();

            return [
                'success' => true,
                'message' => 'Webhook endpoint deleted successfully',
            ];

        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
            ];
        }
    }

    public function getWebhookEndpoint(string $webhookId)
    {
        try {
            $webhook = WebhookEndpoint::retrieve($webhookId);

            return [
                'success' => true,
                'webhook' => $webhook,
            ];

        } catch (\Exception $e) {
            return [
                'success' => false,
                'error' => $e->getMessage(),
            ];
        }
    }

    public function validateWebhookConfiguration()
    {
        $issues = [];
        $webhookUrl = route('stripe.webhook');

        // Check if webhook secret is configured
        if (!config('services.stripe.webhook_secret')) {
            $issues[] = 'Webhook secret is not configured in STRIPE_WEBHOOK_SECRET environment variable';
        }

        // List existing webhooks and check configuration
        $result = $this->listWebhookEndpoints();
        
        if (!$result['success']) {
            $issues[] = 'Unable to retrieve webhook endpoints: ' . $result['error'];
            return ['valid' => false, 'issues' => $issues];
        }

        $matchingWebhook = null;
        foreach ($result['webhooks'] as $webhook) {
            if ($webhook->url === $webhookUrl) {
                $matchingWebhook = $webhook;
                break;
            }
        }

        if (!$matchingWebhook) {
            $issues[] = "No webhook endpoint found for URL: {$webhookUrl}";
        } else {
            // Check if all required events are enabled
            $enabledEvents = $matchingWebhook->enabled_events;
            $missingEvents = array_diff($this->requiredEvents, $enabledEvents);
            
            if (!empty($missingEvents)) {
                $issues[] = 'Missing required webhook events: ' . implode(', ', $missingEvents);
            }

            if ($matchingWebhook->status !== 'enabled') {
                $issues[] = 'Webhook endpoint is not enabled';
            }
        }

        return [
            'valid' => empty($issues),
            'issues' => $issues,
            'webhook' => $matchingWebhook,
            'webhook_url' => $webhookUrl,
            'required_events' => $this->requiredEvents,
        ];
    }

    public function getRequiredEvents()
    {
        return $this->requiredEvents;
    }

    public function testWebhookConnectivity()
    {
        // This would typically send a test event to verify webhook connectivity
        // For now, we'll just validate the configuration
        return $this->validateWebhookConfiguration();
    }
}