<?php

namespace App\Console\Commands;

use App\Http\Controllers\PaymentController;
use App\Models\WebhookEvent;
use Illuminate\Console\Command;
use Illuminate\Http\Request;

class ProcessFailedWebhooks extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'webhooks:process-failed {--limit=10 : Maximum number of events to process}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Process failed webhook events';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $limit = $this->option('limit');
        
        $failedEvents = WebhookEvent::failed()
            ->where(function ($query) {
                $query->where('retry_count', '<', 3)
                    ->orWhere('retry_count', '=', 0);
            })
            ->orderBy('created_at')
            ->limit($limit)
            ->get();

        if ($failedEvents->isEmpty()) {
            $this->info('No failed webhook events to process.');
            return;
        }

        $this->info("Processing {$failedEvents->count()} failed webhook events...");

        $successCount = 0;
        $failureCount = 0;

        $paymentController = new PaymentController();

        foreach ($failedEvents as $event) {
            $this->line("Processing event {$event->id} ({$event->event_type})...");

            try {
                // Create a mock request with the event data
                $request = Request::create('/stripe/webhook', 'POST', [], [], [], [], json_encode($event->event_data));
                $request->headers->set('Stripe-Signature', 'mock_signature');

                // Process the webhook event directly using the controller methods
                $this->processWebhookEvent($event, $paymentController);

                $event->markAsProcessed();
                $successCount++;
                $this->info("✓ Event {$event->id} processed successfully.");

            } catch (\Exception $e) {
                $event->markAsFailed($e->getMessage());
                $failureCount++;
                $this->error("✗ Event {$event->id} failed: " . $e->getMessage());
            }
        }

        $this->info("\nProcessing complete:");
        $this->info("Successful: {$successCount}");
        $this->info("Failed: {$failureCount}");
    }

    private function processWebhookEvent(WebhookEvent $webhookEvent, PaymentController $controller)
    {
        $event = $webhookEvent->event_data;
        $eventType = $event['type'];

        // Use reflection to call the appropriate handler method
        $methodName = $this->getHandlerMethodName($eventType);
        
        if (!method_exists($controller, $methodName)) {
            throw new \Exception("No handler found for event type: {$eventType}");
        }

        $reflection = new \ReflectionMethod($controller, $methodName);
        $reflection->setAccessible(true);
        $reflection->invoke($controller, $event['data']['object']);
    }

    private function getHandlerMethodName($eventType)
    {
        $handlers = [
            'checkout.session.completed' => 'handleCheckoutCompleted',
            'checkout.session.expired' => 'handleCheckoutExpired',
            'payment_intent.succeeded' => 'handlePaymentIntentSucceeded',
            'payment_intent.payment_failed' => 'handlePaymentIntentFailed',
            'invoice.payment_succeeded' => 'handleInvoicePaymentSucceeded',
            'invoice.payment_failed' => 'handleInvoicePaymentFailed',
            'invoice.created' => 'handleInvoiceCreated',
            'customer.subscription.created' => 'handleSubscriptionCreated',
            'customer.subscription.updated' => 'handleSubscriptionUpdated',
            'customer.subscription.deleted' => 'handleSubscriptionDeleted',
            'customer.subscription.trial_will_end' => 'handleSubscriptionTrialWillEnd',
            'charge.succeeded' => 'handleChargeSucceeded',
            'charge.failed' => 'handleChargeFailed',
            'charge.dispute.created' => 'handleChargeDisputeCreated',
            'charge.refunded' => 'handleChargeRefunded',
            'customer.created' => 'handleCustomerCreated',
            'customer.updated' => 'handleCustomerUpdated',
        ];

        return $handlers[$eventType] ?? null;
    }
}
