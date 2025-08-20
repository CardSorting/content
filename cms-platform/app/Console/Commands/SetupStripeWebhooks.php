<?php

namespace App\Console\Commands;

use App\Services\StripeWebhookService;
use Illuminate\Console\Command;

class SetupStripeWebhooks extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'stripe:setup-webhooks 
                            {--create : Create a new webhook endpoint}
                            {--update= : Update existing webhook endpoint by ID}
                            {--list : List all webhook endpoints}
                            {--validate : Validate webhook configuration}
                            {--delete= : Delete webhook endpoint by ID}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Manage Stripe webhook endpoints';

    private StripeWebhookService $webhookService;

    public function __construct(StripeWebhookService $webhookService)
    {
        parent::__construct();
        $this->webhookService = $webhookService;
    }

    /**
     * Execute the console command.
     */
    public function handle()
    {
        if ($this->option('create')) {
            return $this->createWebhook();
        }

        if ($this->option('update')) {
            return $this->updateWebhook();
        }

        if ($this->option('list')) {
            return $this->listWebhooks();
        }

        if ($this->option('validate')) {
            return $this->validateWebhooks();
        }

        if ($this->option('delete')) {
            return $this->deleteWebhook();
        }

        // Default action - validate configuration
        return $this->validateWebhooks();
    }

    private function createWebhook()
    {
        $webhookUrl = route('stripe.webhook');

        $this->info("Creating webhook endpoint for URL: {$webhookUrl}");

        $result = $this->webhookService->createWebhookEndpoint($webhookUrl);

        if ($result['success']) {
            $this->info("✓ Webhook endpoint created successfully!");
            $this->line("Webhook ID: {$result['webhook_id']}");
            $this->line("Webhook Secret: {$result['webhook_secret']}");
            $this->line("URL: {$result['url']}");
            $this->line("Enabled Events: " . implode(', ', $result['enabled_events']));
            
            $this->warn("\nIMPORTANT: Add this webhook secret to your .env file:");
            $this->line("STRIPE_WEBHOOK_SECRET={$result['webhook_secret']}");
        } else {
            $this->error("✗ Failed to create webhook endpoint: {$result['error']}");
        }
    }

    private function updateWebhook()
    {
        $webhookId = $this->option('update');
        $webhookUrl = route('stripe.webhook');

        $this->info("Updating webhook endpoint {$webhookId}...");

        $result = $this->webhookService->updateWebhookEndpoint($webhookId, $webhookUrl);

        if ($result['success']) {
            $this->info("✓ Webhook endpoint updated successfully!");
            $this->line("Webhook ID: {$result['webhook_id']}");
            $this->line("URL: {$result['url']}");
            $this->line("Enabled Events: " . implode(', ', $result['enabled_events']));
        } else {
            $this->error("✗ Failed to update webhook endpoint: {$result['error']}");
        }
    }

    private function listWebhooks()
    {
        $this->info("Listing all webhook endpoints...");

        $result = $this->webhookService->listWebhookEndpoints();

        if ($result['success']) {
            if (empty($result['webhooks'])) {
                $this->warn("No webhook endpoints found.");
                return;
            }

            $headers = ['ID', 'URL', 'Status', 'Events Count'];
            $rows = [];

            foreach ($result['webhooks'] as $webhook) {
                $rows[] = [
                    $webhook->id,
                    $webhook->url,
                    $webhook->status,
                    count($webhook->enabled_events)
                ];
            }

            $this->table($headers, $rows);
        } else {
            $this->error("✗ Failed to list webhook endpoints: {$result['error']}");
        }
    }

    private function validateWebhooks()
    {
        $this->info("Validating webhook configuration...");

        $validation = $this->webhookService->validateWebhookConfiguration();

        if ($validation['valid']) {
            $this->info("✓ Webhook configuration is valid!");
            
            if (isset($validation['webhook'])) {
                $webhook = $validation['webhook'];
                $this->line("Webhook ID: {$webhook->id}");
                $this->line("URL: {$webhook->url}");
                $this->line("Status: {$webhook->status}");
                $this->line("Events: " . count($webhook->enabled_events) . " configured");
            }
        } else {
            $this->error("✗ Webhook configuration issues found:");
            foreach ($validation['issues'] as $issue) {
                $this->line("  - {$issue}");
            }

            $this->line("\nSuggestions:");
            if (!isset($validation['webhook'])) {
                $this->line("1. Create a webhook endpoint: php artisan stripe:setup-webhooks --create");
            } else {
                $this->line("1. Update the webhook endpoint: php artisan stripe:setup-webhooks --update={$validation['webhook']->id}");
            }
            $this->line("2. Ensure STRIPE_WEBHOOK_SECRET is set in your .env file");
        }

        $this->line("\nWebhook URL: {$validation['webhook_url']}");
        $this->line("Required Events: " . implode(', ', $validation['required_events']));
    }

    private function deleteWebhook()
    {
        $webhookId = $this->option('delete');

        if (!$this->confirm("Are you sure you want to delete webhook endpoint {$webhookId}?")) {
            $this->info("Operation cancelled.");
            return;
        }

        $result = $this->webhookService->deleteWebhookEndpoint($webhookId);

        if ($result['success']) {
            $this->info("✓ Webhook endpoint deleted successfully!");
        } else {
            $this->error("✗ Failed to delete webhook endpoint: {$result['error']}");
        }
    }
}
