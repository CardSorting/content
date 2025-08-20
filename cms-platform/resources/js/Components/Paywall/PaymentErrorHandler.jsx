import { useState } from 'react';

export default function PaymentErrorHandler({ error, onRetry, onClose, content }) {
    const [showDetails, setShowDetails] = useState(false);

    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(price);
    };

    const getErrorInfo = (error) => {
        // Common payment error scenarios
        const errorTypes = {
            'card_declined': {
                title: 'Card Declined',
                icon: '💳',
                message: 'Your card was declined. Please try a different payment method or contact your bank.',
                suggestions: [
                    'Check that your card details are correct',
                    'Ensure your card has sufficient funds',
                    'Try a different card',
                    'Contact your bank to authorize the transaction'
                ]
            },
            'insufficient_funds': {
                title: 'Insufficient Funds',
                icon: '💰',
                message: 'Your card has insufficient funds for this purchase.',
                suggestions: [
                    'Add funds to your account',
                    'Try a different payment method',
                    'Contact your bank for assistance'
                ]
            },
            'expired_card': {
                title: 'Card Expired',
                icon: '📅',
                message: 'Your card has expired. Please use a different payment method.',
                suggestions: [
                    'Use a current, valid card',
                    'Update your payment information',
                    'Contact your bank for a replacement card'
                ]
            },
            'incorrect_cvc': {
                title: 'Invalid Security Code',
                icon: '🔢',
                message: 'The security code (CVC) you entered is incorrect.',
                suggestions: [
                    'Check the 3-digit code on the back of your card',
                    'For American Express, use the 4-digit code on the front',
                    'Make sure you\'re entering the correct card\'s CVC'
                ]
            },
            'processing_error': {
                title: 'Processing Error',
                icon: '⚠️',
                message: 'There was a problem processing your payment. Please try again.',
                suggestions: [
                    'Check your internet connection',
                    'Try again in a few minutes',
                    'Clear your browser cache',
                    'Contact support if the problem persists'
                ]
            },
            'authentication_required': {
                title: 'Authentication Required',
                icon: '🔐',
                message: 'Your bank requires additional authentication for this purchase.',
                suggestions: [
                    'Complete the authentication process in your banking app',
                    'Check for SMS or push notifications from your bank',
                    'Contact your bank if you\'re having trouble'
                ]
            },
            'network_error': {
                title: 'Connection Error',
                icon: '🌐',
                message: 'There was a network error. Please check your connection and try again.',
                suggestions: [
                    'Check your internet connection',
                    'Try refreshing the page',
                    'Try again in a few minutes'
                ]
            }
        };

        // Try to match the error to a known type
        const errorMessage = error?.message?.toLowerCase() || '';
        
        for (const [type, info] of Object.entries(errorTypes)) {
            if (errorMessage.includes(type.replace('_', ' ')) || 
                errorMessage.includes(type.replace('_', ''))) {
                return info;
            }
        }

        // Default error info
        return {
            title: 'Payment Failed',
            icon: '❌',
            message: error?.message || 'We couldn\'t process your payment. Please try again.',
            suggestions: [
                'Check your payment information',
                'Try a different payment method',
                'Contact your bank',
                'Contact our support team'
            ]
        };
    };

    const errorInfo = getErrorInfo(error);

    return (
        <div className="max-w-md mx-auto">
            <div className="text-center mb-6">
                <div className="text-6xl mb-4">{errorInfo.icon}</div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                    {errorInfo.title}
                </h2>
                <p className="text-gray-600">
                    {errorInfo.message}
                </p>
            </div>

            {/* Content info */}
            {content && (
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                    <div className="flex items-center space-x-3">
                        {content.thumbnail_url ? (
                            <img 
                                src={content.thumbnail_url} 
                                alt={content.title}
                                className="w-12 h-12 rounded object-cover"
                            />
                        ) : (
                            <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                                <span className="text-xl">
                                    {content.type === 'video' && '🎥'}
                                    {content.type === 'audio' && '🎵'}
                                    {content.type === 'image' && '🖼️'}
                                    {content.type === 'article' && '📄'}
                                </span>
                            </div>
                        )}
                        <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{content.title}</h4>
                            <p className="text-sm text-gray-600">
                                {formatPrice(content.price)} • {content.creator?.name}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Suggestions */}
            <div className="mb-6">
                <h3 className="font-medium text-gray-900 mb-3">What you can try:</h3>
                <ul className="space-y-2 text-sm text-gray-600">
                    {errorInfo.suggestions.map((suggestion, index) => (
                        <li key={index} className="flex items-start">
                            <span className="text-indigo-500 mr-2 mt-0.5">•</span>
                            {suggestion}
                        </li>
                    ))}
                </ul>
            </div>

            {/* Error details toggle */}
            {error && (
                <div className="mb-6">
                    <button
                        onClick={() => setShowDetails(!showDetails)}
                        className="text-sm text-gray-500 hover:text-gray-700 flex items-center"
                    >
                        {showDetails ? 'Hide' : 'Show'} technical details
                        <svg 
                            className={`ml-1 w-4 h-4 transform transition-transform ${showDetails ? 'rotate-180' : ''}`}
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>
                    
                    {showDetails && (
                        <div className="mt-2 p-3 bg-gray-100 rounded text-xs text-gray-600 font-mono">
                            <div><strong>Error Type:</strong> {error.type || 'Unknown'}</div>
                            <div><strong>Code:</strong> {error.code || 'N/A'}</div>
                            <div><strong>Message:</strong> {error.message || 'No message'}</div>
                            {error.decline_code && (
                                <div><strong>Decline Code:</strong> {error.decline_code}</div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Actions */}
            <div className="space-y-3">
                <button
                    onClick={onRetry}
                    className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md font-medium hover:bg-indigo-700"
                >
                    Try Again
                </button>
                
                <div className="flex space-x-3">
                    <button
                        onClick={() => window.location.href = 'mailto:support@example.com?subject=Payment%20Issue'}
                        className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-md text-sm hover:bg-gray-200"
                    >
                        Contact Support
                    </button>
                    
                    <button
                        onClick={onClose}
                        className="flex-1 border border-gray-300 text-gray-700 py-2 px-4 rounded-md text-sm hover:bg-gray-50"
                    >
                        Cancel
                    </button>
                </div>
            </div>

            {/* Help links */}
            <div className="mt-6 pt-4 border-t border-gray-200 text-center">
                <div className="text-xs text-gray-500 space-y-1">
                    <p>Need help? Check our <a href="/help/payment" className="text-indigo-600 hover:text-indigo-800">payment FAQ</a></p>
                    <p>or <a href="/contact" className="text-indigo-600 hover:text-indigo-800">contact our support team</a></p>
                </div>
            </div>
        </div>
    );
}