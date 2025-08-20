import { useState } from 'react';

export default function QuickPurchase({ content, user, onPurchase, onClose }) {
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState('confirm'); // confirm, processing, success, error

    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(price);
    };

    const handlePurchase = async () => {
        setLoading(true);
        setStep('processing');
        
        try {
            await onPurchase(content.id, content.price);
            setStep('success');
        } catch (error) {
            setStep('error');
        } finally {
            setLoading(false);
        }
    };

    if (step === 'processing') {
        return (
            <div className="text-center py-8">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Processing your purchase...
                </h3>
                <p className="text-gray-600">
                    Please don't close this window. You'll be redirected to complete payment.
                </p>
            </div>
        );
    }

    if (step === 'success') {
        return (
            <div className="text-center py-8">
                <div className="text-6xl mb-4">✅</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Purchase Initiated!
                </h3>
                <p className="text-gray-600 mb-6">
                    You're being redirected to complete your payment securely.
                </p>
                <button
                    onClick={onClose}
                    className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700"
                >
                    Close
                </button>
            </div>
        );
    }

    if (step === 'error') {
        return (
            <div className="text-center py-8">
                <div className="text-6xl mb-4">❌</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Purchase Failed
                </h3>
                <p className="text-gray-600 mb-6">
                    Something went wrong. Please try again or contact support.
                </p>
                <div className="space-x-3">
                    <button
                        onClick={() => setStep('confirm')}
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

    return (
        <div>
            {/* Content Preview */}
            <div className="flex items-center space-x-4 mb-6 p-4 bg-gray-50 rounded-lg">
                {content.thumbnail_url ? (
                    <img 
                        src={content.thumbnail_url} 
                        alt={content.title}
                        className="w-20 h-20 rounded-lg object-cover"
                    />
                ) : (
                    <div className="w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center">
                        <span className="text-3xl">
                            {content.type === 'video' && '🎥'}
                            {content.type === 'audio' && '🎵'}
                            {content.type === 'image' && '🖼️'}
                            {content.type === 'article' && '📄'}
                        </span>
                    </div>
                )}
                <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{content.title}</h3>
                    <p className="text-sm text-gray-600">By {content.creator.name}</p>
                    {content.description && (
                        <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                            {content.description}
                        </p>
                    )}
                </div>
            </div>

            {/* Purchase Details */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h4 className="font-medium text-blue-900 mb-2">Purchase Summary</h4>
                <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                        <span className="text-blue-700">Content Price:</span>
                        <span className="font-medium text-blue-900">{formatPrice(content.price)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-blue-700">Access Type:</span>
                        <span className="font-medium text-blue-900">Lifetime Access</span>
                    </div>
                    <div className="border-t border-blue-200 pt-2 flex justify-between">
                        <span className="text-blue-700 font-medium">Total:</span>
                        <span className="font-bold text-blue-900">{formatPrice(content.price)}</span>
                    </div>
                </div>
            </div>

            {/* Benefits */}
            <div className="mb-6">
                <h4 className="font-medium text-gray-900 mb-3">What you'll get:</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                    <li className="flex items-center">
                        <span className="text-green-500 mr-2">✓</span>
                        Instant access to full content
                    </li>
                    <li className="flex items-center">
                        <span className="text-green-500 mr-2">✓</span>
                        Lifetime access - no recurring fees
                    </li>
                    <li className="flex items-center">
                        <span className="text-green-500 mr-2">✓</span>
                        Download for offline viewing (when available)
                    </li>
                    <li className="flex items-center">
                        <span className="text-green-500 mr-2">✓</span>
                        30-day refund policy
                    </li>
                </ul>
            </div>

            {/* Payment Security Notice */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-6">
                <div className="flex items-center">
                    <span className="text-green-600 mr-2">🔒</span>
                    <div className="text-sm">
                        <p className="font-medium text-gray-900">Secure Payment</p>
                        <p className="text-gray-600">
                            Your payment is processed securely by Stripe. We never store your card details.
                        </p>
                    </div>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3">
                <button
                    onClick={handlePurchase}
                    disabled={loading}
                    className="flex-1 bg-indigo-600 text-white px-6 py-3 rounded-md font-medium hover:bg-indigo-700 disabled:opacity-50"
                >
                    {loading ? 'Processing...' : `Purchase for ${formatPrice(content.price)}`}
                </button>
                <button
                    onClick={onClose}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                >
                    Cancel
                </button>
            </div>

            {/* Terms */}
            <p className="text-xs text-gray-500 text-center mt-4">
                By purchasing, you agree to our Terms of Service and Privacy Policy.
                Purchases are final but eligible for refunds within 30 days.
            </p>
        </div>
    );
}