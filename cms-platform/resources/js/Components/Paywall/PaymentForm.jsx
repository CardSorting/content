import { useState, useEffect } from 'react';
import { useForm } from '@inertiajs/react';

export default function PaymentForm({ 
    content, 
    user, 
    onSuccess, 
    onError,
    onClose,
    subscriptionPlan = null 
}) {
    const [step, setStep] = useState('payment'); // payment, processing, complete, error
    const [paymentMethod, setPaymentMethod] = useState('stripe');
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    const { data, setData, post, processing } = useForm({
        payment_method: 'stripe',
        save_payment_method: false,
        terms_accepted: false
    });

    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(price);
    };

    const isPurchase = !subscriptionPlan;
    const price = subscriptionPlan ? subscriptionPlan.price : content.price;
    const itemTitle = subscriptionPlan ? subscriptionPlan.name : content.title;
    const itemDescription = subscriptionPlan 
        ? `${subscriptionPlan.description} - ${subscriptionPlan.billing_cycle} billing`
        : `One-time purchase for "${content.title}"`;

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!data.terms_accepted) {
            setErrors({ terms: 'You must accept the terms and conditions' });
            return;
        }

        setLoading(true);
        setErrors({});
        setStep('processing');

        try {
            const endpoint = subscriptionPlan 
                ? `/payment/subscription/${subscriptionPlan.id}/subscribe`
                : `/payment/content/${content.id}/purchase`;

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                },
                body: JSON.stringify({
                    payment_method: data.payment_method,
                    save_payment_method: data.save_payment_method,
                })
            });

            const result = await response.json();

            if (response.ok) {
                if (result.checkout_url) {
                    // Redirect to Stripe Checkout
                    window.location.href = result.checkout_url;
                } else if (result.success) {
                    setStep('complete');
                    setTimeout(() => {
                        onSuccess?.(result);
                    }, 2000);
                }
            } else {
                throw new Error(result.error || 'Payment failed');
            }
        } catch (error) {
            console.error('Payment error:', error);
            setStep('error');
            setErrors({ general: error.message });
            onError?.(error);
        } finally {
            setLoading(false);
        }
    };

    const handleRetry = () => {
        setStep('payment');
        setErrors({});
    };

    // Processing step
    if (step === 'processing') {
        return (
            <div className="text-center py-8">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Processing Payment...
                </h3>
                <p className="text-gray-600">
                    {subscriptionPlan 
                        ? "Setting up your subscription..."
                        : "Securing your content purchase..."
                    }
                </p>
                <p className="text-sm text-gray-500 mt-2">
                    Please don't close this window.
                </p>
            </div>
        );
    }

    // Success step
    if (step === 'complete') {
        return (
            <div className="text-center py-8">
                <div className="text-6xl mb-4">🎉</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {subscriptionPlan ? "Subscription Active!" : "Purchase Complete!"}
                </h3>
                <p className="text-gray-600 mb-6">
                    {subscriptionPlan 
                        ? `You're now subscribed to ${subscriptionPlan.name}`
                        : `You now have access to "${content.title}"`
                    }
                </p>
                <button
                    onClick={() => onSuccess?.()}
                    className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700"
                >
                    Continue
                </button>
            </div>
        );
    }

    // Error step
    if (step === 'error') {
        return (
            <div className="text-center py-8">
                <div className="text-6xl mb-4">❌</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Payment Failed
                </h3>
                <p className="text-gray-600 mb-6">
                    {errors.general || "We couldn't process your payment. Please try again."}
                </p>
                <div className="space-x-3">
                    <button
                        onClick={handleRetry}
                        className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700"
                    >
                        Try Again
                    </button>
                    <button
                        onClick={onClose}
                        className="bg-gray-300 text-gray-700 px-6 py-2 rounded-md hover:bg-gray-400"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        );
    }

    // Payment form step
    return (
        <div className="max-w-md mx-auto">
            {/* Header */}
            <div className="text-center mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                    {subscriptionPlan ? 'Complete Subscription' : 'Complete Purchase'}
                </h2>
                <p className="text-gray-600">
                    Secure payment powered by Stripe
                </p>
            </div>

            {/* Purchase Summary */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <h3 className="font-medium text-gray-900 mb-2">Order Summary</h3>
                
                <div className="flex items-start space-x-3 mb-4">
                    {(!subscriptionPlan && content.thumbnail_url) ? (
                        <img 
                            src={content.thumbnail_url} 
                            alt={content.title}
                            className="w-12 h-12 rounded object-cover"
                        />
                    ) : (
                        <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                            <span className="text-xl">
                                {subscriptionPlan ? '👑' : (
                                    <>
                                        {content.type === 'video' && '🎥'}
                                        {content.type === 'audio' && '🎵'}
                                        {content.type === 'image' && '🖼️'}
                                        {content.type === 'article' && '📄'}
                                    </>
                                )}
                            </span>
                        </div>
                    )}
                    
                    <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{itemTitle}</h4>
                        <p className="text-sm text-gray-600">{itemDescription}</p>
                        {subscriptionPlan && subscriptionPlan.trial_days > 0 && (
                            <p className="text-sm text-green-600 mt-1">
                                {subscriptionPlan.trial_days}-day free trial
                            </p>
                        )}
                    </div>
                    
                    <div className="text-right">
                        <div className="font-semibold text-gray-900">
                            {formatPrice(price)}
                        </div>
                        {subscriptionPlan && (
                            <div className="text-sm text-gray-500">
                                /{subscriptionPlan.billing_cycle}
                            </div>
                        )}
                    </div>
                </div>

                {/* Pricing breakdown */}
                <div className="border-t pt-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                        <span className="text-gray-600">Subtotal</span>
                        <span>{formatPrice(price)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-gray-600">Processing Fee</span>
                        <span>$0.00</span>
                    </div>
                    <div className="border-t pt-2 flex justify-between font-semibold">
                        <span>Total</span>
                        <span>{formatPrice(price)}</span>
                    </div>
                </div>
            </div>

            {/* Payment Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Payment Method Selection */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                        Payment Method
                    </label>
                    <div className="space-y-2">
                        <label className="flex items-center p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                            <input
                                type="radio"
                                name="payment_method"
                                value="stripe"
                                checked={data.payment_method === 'stripe'}
                                onChange={(e) => setData('payment_method', e.target.value)}
                                className="mr-3"
                            />
                            <div className="flex items-center flex-1">
                                <span className="text-2xl mr-3">💳</span>
                                <div>
                                    <div className="font-medium text-gray-900">Credit/Debit Card</div>
                                    <div className="text-sm text-gray-500">Visa, Mastercard, American Express</div>
                                </div>
                            </div>
                            <div className="flex space-x-1">
                                <img src="/images/visa.png" alt="Visa" className="h-6" onError={(e) => e.target.style.display = 'none'} />
                                <img src="/images/mastercard.png" alt="Mastercard" className="h-6" onError={(e) => e.target.style.display = 'none'} />
                                <img src="/images/amex.png" alt="Amex" className="h-6" onError={(e) => e.target.style.display = 'none'} />
                            </div>
                        </label>
                    </div>
                </div>

                {/* Save Payment Method Option */}
                <div className="flex items-center">
                    <input
                        type="checkbox"
                        id="save_payment_method"
                        checked={data.save_payment_method}
                        onChange={(e) => setData('save_payment_method', e.target.checked)}
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor="save_payment_method" className="ml-2 block text-sm text-gray-700">
                        Save payment method for future purchases
                    </label>
                </div>

                {/* Security Notice */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex">
                        <span className="text-green-600 mr-2">🔒</span>
                        <div className="text-sm">
                            <p className="font-medium text-green-800">Secure Payment</p>
                            <p className="text-green-700">
                                Your payment information is encrypted and processed securely by Stripe.
                                We never store your card details.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Terms and Conditions */}
                <div>
                    <label className="flex items-start">
                        <input
                            type="checkbox"
                            checked={data.terms_accepted}
                            onChange={(e) => setData('terms_accepted', e.target.checked)}
                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded mt-0.5"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                            I agree to the{' '}
                            <a href="/terms" target="_blank" className="text-indigo-600 hover:text-indigo-800">
                                Terms of Service
                            </a>{' '}
                            and{' '}
                            <a href="/privacy" target="_blank" className="text-indigo-600 hover:text-indigo-800">
                                Privacy Policy
                            </a>
                        </span>
                    </label>
                    {errors.terms && (
                        <p className="text-sm text-red-600 mt-1">{errors.terms}</p>
                    )}
                </div>

                {/* General Error */}
                {errors.general && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <p className="text-sm text-red-600">{errors.general}</p>
                    </div>
                )}

                {/* Action Buttons */}
                <div className="flex space-x-3">
                    <button
                        type="submit"
                        disabled={loading || processing || !data.terms_accepted}
                        className="flex-1 bg-indigo-600 text-white py-3 px-4 rounded-md font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? 'Processing...' : (
                            subscriptionPlan 
                                ? `Subscribe for ${formatPrice(price)}` 
                                : `Purchase for ${formatPrice(price)}`
                        )}
                    </button>
                    
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                    >
                        Cancel
                    </button>
                </div>

                {/* Additional Info */}
                <div className="text-xs text-gray-500 space-y-1 text-center">
                    {subscriptionPlan ? (
                        <>
                            <p>You can cancel your subscription anytime from your account settings.</p>
                            <p>Billing cycle starts after your free trial period.</p>
                        </>
                    ) : (
                        <>
                            <p>One-time purchase • Lifetime access • 30-day refund policy</p>
                            <p>You'll receive an email receipt after purchase.</p>
                        </>
                    )}
                </div>
            </form>
        </div>
    );
}