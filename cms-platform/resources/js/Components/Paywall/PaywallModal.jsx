import { useState, Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { Link } from '@inertiajs/react';
import CheckoutProcess from './CheckoutProcess';

export default function PaywallModal({ 
    isOpen, 
    onClose, 
    content, 
    user, 
    onPurchase, 
    onSubscribe,
    creatorSubscriptions = []
}) {
    const [selectedTab, setSelectedTab] = useState(content.access_level === 'ppv' ? 'purchase' : 'subscribe');
    const [loading, setLoading] = useState(false);
    const [showCheckout, setShowCheckout] = useState(false);
    const [checkoutType, setCheckoutType] = useState(null); // 'purchase' or 'subscribe'
    const [selectedSubscription, setSelectedSubscription] = useState(null);

    const handlePurchase = () => {
        setCheckoutType('purchase');
        setShowCheckout(true);
    };

    const handleSubscribe = (subscriptionId) => {
        const subscription = creatorSubscriptions.find(s => s.id === subscriptionId);
        setSelectedSubscription(subscription);
        setCheckoutType('subscribe');
        setShowCheckout(true);
    };

    const handleCheckoutComplete = () => {
        setShowCheckout(false);
        onClose();
        // Reload the page to reflect the new access
        window.location.reload();
    };

    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(price);
    };

    const tabs = [];
    
    // Add purchase tab for PPV content
    if (content.access_level === 'ppv' || content.price) {
        tabs.push({ id: 'purchase', name: 'Buy Now', icon: '💳' });
    }
    
    // Add subscription tab if creator has subscriptions
    if (creatorSubscriptions.length > 0) {
        tabs.push({ id: 'subscribe', name: 'Subscribe', icon: '👑' });
    }

    return (
        <Transition appear show={isOpen} as={Fragment}>
            <Dialog as="div" className="relative z-50" onClose={onClose}>
                <Transition.Child
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-black bg-opacity-25" />
                </Transition.Child>

                <div className="fixed inset-0 overflow-y-auto">
                    <div className="flex min-h-full items-center justify-center p-4 text-center">
                        <Transition.Child
                            as={Fragment}
                            enter="ease-out duration-300"
                            enterFrom="opacity-0 scale-95"
                            enterTo="opacity-100 scale-100"
                            leave="ease-in duration-200"
                            leaveFrom="opacity-100 scale-100"
                            leaveTo="opacity-0 scale-95"
                        >
                            <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                                {/* Header */}
                                <div className="flex items-center justify-between mb-4">
                                    <Dialog.Title className="text-lg font-medium text-gray-900">
                                        Unlock Content
                                    </Dialog.Title>
                                    <button
                                        onClick={onClose}
                                        className="text-gray-400 hover:text-gray-600"
                                    >
                                        <span className="sr-only">Close</span>
                                        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>

                                {/* Content Preview */}
                                <div className="mb-6">
                                    <div className="flex items-start space-x-3">
                                        {content.thumbnail_url ? (
                                            <img 
                                                src={content.thumbnail_url} 
                                                alt={content.title}
                                                className="w-16 h-16 rounded-lg object-cover"
                                            />
                                        ) : (
                                            <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                                                <span className="text-2xl">
                                                    {content.type === 'video' && '🎥'}
                                                    {content.type === 'audio' && '🎵'}
                                                    {content.type === 'image' && '🖼️'}
                                                    {content.type === 'article' && '📄'}
                                                </span>
                                            </div>
                                        )}
                                        <div className="flex-1">
                                            <h3 className="font-medium text-gray-900">{content.title}</h3>
                                            <p className="text-sm text-gray-600">By {content.creator.name}</p>
                                            {content.description && (
                                                <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                                                    {content.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Authentication Check */}
                                {!user ? (
                                    <div className="text-center">
                                        <div className="text-4xl mb-4">🔐</div>
                                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                                            Sign In Required
                                        </h3>
                                        <p className="text-gray-600 mb-6">
                                            You need to sign in to purchase content or subscribe.
                                        </p>
                                        <div className="space-y-3">
                                            <Link
                                                href="/login"
                                                className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                                            >
                                                Sign In
                                            </Link>
                                            <Link
                                                href="/register"
                                                className="w-full inline-flex justify-center items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                                            >
                                                Create Account
                                            </Link>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        {/* Tabs */}
                                        {tabs.length > 1 && (
                                            <div className="flex border-b border-gray-200 mb-6">
                                                {tabs.map((tab) => (
                                                    <button
                                                        key={tab.id}
                                                        onClick={() => setSelectedTab(tab.id)}
                                                        className={`flex-1 py-2 px-1 text-center border-b-2 font-medium text-sm ${
                                                            selectedTab === tab.id
                                                                ? 'border-indigo-500 text-indigo-600'
                                                                : 'border-transparent text-gray-500 hover:text-gray-700'
                                                        }`}
                                                    >
                                                        <span className="mr-1">{tab.icon}</span>
                                                        {tab.name}
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        {/* Purchase Tab */}
                                        {selectedTab === 'purchase' && (
                                            <div className="space-y-4">
                                                <div className="bg-gray-50 rounded-lg p-4">
                                                    <div className="flex justify-between items-center">
                                                        <span className="text-gray-600">One-time purchase</span>
                                                        <span className="text-xl font-bold text-gray-900">
                                                            {formatPrice(content.price)}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-gray-500 mt-1">
                                                        Lifetime access to this content
                                                    </p>
                                                </div>

                                                <ul className="space-y-2 text-sm text-gray-600">
                                                    <li className="flex items-center">
                                                        <span className="text-green-500 mr-2">✓</span>
                                                        Instant access after purchase
                                                    </li>
                                                    <li className="flex items-center">
                                                        <span className="text-green-500 mr-2">✓</span>
                                                        Download for offline viewing
                                                    </li>
                                                    <li className="flex items-center">
                                                        <span className="text-green-500 mr-2">✓</span>
                                                        No recurring charges
                                                    </li>
                                                </ul>

                                                <button
                                                    onClick={handlePurchase}
                                                    disabled={loading}
                                                    className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
                                                >
                                                    {loading ? 'Processing...' : `Purchase for ${formatPrice(content.price)}`}
                                                </button>
                                            </div>
                                        )}

                                        {/* Subscribe Tab */}
                                        {selectedTab === 'subscribe' && (
                                            <div className="space-y-4">
                                                <div className="text-center mb-4">
                                                    <h3 className="font-medium text-gray-900 mb-1">
                                                        Subscribe to {content.creator.name}
                                                    </h3>
                                                    <p className="text-sm text-gray-600">
                                                        Get access to all premium content
                                                    </p>
                                                </div>

                                                <div className="space-y-3">
                                                    {creatorSubscriptions.map((subscription) => (
                                                        <div key={subscription.id} className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition-colors">
                                                            <div className="flex justify-between items-start mb-2">
                                                                <div>
                                                                    <h4 className="font-medium text-gray-900">{subscription.name}</h4>
                                                                    <p className="text-sm text-gray-600">{subscription.description}</p>
                                                                </div>
                                                                <div className="text-right">
                                                                    <div className="text-lg font-bold text-gray-900">
                                                                        {formatPrice(subscription.price)}
                                                                    </div>
                                                                    <div className="text-sm text-gray-500">
                                                                        /{subscription.billing_cycle}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {subscription.features && (
                                                                <ul className="space-y-1 text-sm text-gray-600 mb-3">
                                                                    {subscription.features.slice(0, 3).map((feature, index) => (
                                                                        <li key={index} className="flex items-center">
                                                                            <span className="text-green-500 mr-2">✓</span>
                                                                            {feature}
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            )}

                                                            <button
                                                                onClick={() => handleSubscribe(subscription.id)}
                                                                disabled={loading}
                                                                className="w-full inline-flex justify-center items-center px-3 py-2 border border-indigo-600 rounded-md text-sm font-medium text-indigo-600 hover:bg-indigo-50 disabled:opacity-50"
                                                            >
                                                                {loading ? 'Processing...' : 'Subscribe Now'}
                                                            </button>

                                                            {subscription.trial_days > 0 && (
                                                                <p className="text-xs text-gray-500 text-center mt-2">
                                                                    {subscription.trial_days}-day free trial
                                                                </p>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Footer */}
                                        <div className="mt-6 pt-4 border-t border-gray-200 text-xs text-gray-500 text-center">
                                            <p>Secure payment powered by Stripe • Cancel anytime</p>
                                        </div>
                                    </>
                                )}
                            </Dialog.Panel>
                        </Transition.Child>
                    </div>
                </div>
            </Dialog>
            
            {/* Enhanced Checkout Process */}
            <CheckoutProcess
                isOpen={showCheckout}
                onClose={() => setShowCheckout(false)}
                content={content}
                user={user}
                subscriptionPlan={checkoutType === 'subscribe' ? selectedSubscription : null}
                onComplete={handleCheckoutComplete}
            />
        </Transition>
    );
}