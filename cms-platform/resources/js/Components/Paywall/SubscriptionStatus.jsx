import { useState } from 'react';
import { Link } from '@inertiajs/react';

export default function SubscriptionStatus({ subscriptions = [], onCancel, onResume }) {
    const [cancellingId, setCancellingId] = useState(null);
    const [resumingId, setResumingId] = useState(null);

    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(price);
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const getStatusBadge = (status) => {
        const baseClasses = 'px-3 py-1 text-sm font-medium rounded-full';
        
        switch (status) {
            case 'active':
                return `${baseClasses} bg-green-100 text-green-800`;
            case 'cancelled':
                return `${baseClasses} bg-red-100 text-red-800`;
            case 'paused':
                return `${baseClasses} bg-yellow-100 text-yellow-800`;
            case 'trialing':
                return `${baseClasses} bg-blue-100 text-blue-800`;
            case 'past_due':
                return `${baseClasses} bg-orange-100 text-orange-800`;
            default:
                return `${baseClasses} bg-gray-100 text-gray-800`;
        }
    };

    const handleCancel = async (subscriptionId) => {
        setCancellingId(subscriptionId);
        try {
            await onCancel?.(subscriptionId);
        } finally {
            setCancellingId(null);
        }
    };

    const handleResume = async (subscriptionId) => {
        setResumingId(subscriptionId);
        try {
            await onResume?.(subscriptionId);
        } finally {
            setResumingId(null);
        }
    };

    const activeSubscriptions = subscriptions.filter(sub => 
        ['active', 'trialing', 'past_due'].includes(sub.status)
    );
    
    const inactiveSubscriptions = subscriptions.filter(sub => 
        ['cancelled', 'paused'].includes(sub.status)
    );

    const totalMonthlySpend = activeSubscriptions.reduce((sum, sub) => {
        if (sub.billing_cycle === 'monthly') {
            return sum + parseFloat(sub.price);
        } else if (sub.billing_cycle === 'yearly') {
            return sum + (parseFloat(sub.price) / 12);
        }
        return sum;
    }, 0);

    if (subscriptions.length === 0) {
        return (
            <div className="text-center py-12">
                <div className="text-6xl mb-4">👑</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No subscriptions yet
                </h3>
                <p className="text-gray-600 mb-6">
                    Subscribe to creators to get access to their premium content
                </p>
                <Link
                    href="/content"
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                    Browse Creators
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Summary */}
            <div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-lg p-6 text-white">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <div className="text-2xl font-bold">{activeSubscriptions.length}</div>
                        <div className="text-purple-100">Active Subscriptions</div>
                    </div>
                    <div>
                        <div className="text-2xl font-bold">{formatPrice(totalMonthlySpend)}</div>
                        <div className="text-purple-100">Monthly Spend</div>
                    </div>
                    <div>
                        <div className="text-2xl font-bold">{subscriptions.length}</div>
                        <div className="text-purple-100">Total Subscriptions</div>
                    </div>
                </div>
            </div>

            {/* Active Subscriptions */}
            {activeSubscriptions.length > 0 && (
                <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                        Active Subscriptions ({activeSubscriptions.length})
                    </h3>
                    <div className="space-y-4">
                        {activeSubscriptions.map((subscription) => (
                            <div key={subscription.id} className="bg-white border border-gray-200 rounded-lg p-6">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-start space-x-4">
                                        {/* Creator Avatar */}
                                        <div className="flex-shrink-0">
                                            {subscription.creator.avatar_url ? (
                                                <img 
                                                    src={subscription.creator.avatar_url} 
                                                    alt={subscription.creator.name}
                                                    className="w-12 h-12 rounded-full"
                                                />
                                            ) : (
                                                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                                                    <span className="text-purple-600 font-medium">
                                                        {subscription.creator.name.charAt(0)}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Subscription Details */}
                                        <div className="flex-1">
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <h4 className="font-medium text-gray-900">
                                                        {subscription.plan_name}
                                                    </h4>
                                                    <p className="text-sm text-gray-600">
                                                        {subscription.creator.name} • @{subscription.creator.creator_handle}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-medium text-gray-900">
                                                        {formatPrice(subscription.price)}/{subscription.billing_cycle}
                                                    </div>
                                                    <div className={getStatusBadge(subscription.status)}>
                                                        {subscription.status === 'trialing' ? 'Free Trial' : subscription.status}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Billing Info */}
                                            <div className="mt-3 text-sm text-gray-500">
                                                <div className="flex items-center justify-between">
                                                    <span>
                                                        {subscription.status === 'trialing' ? (
                                                            <>Trial ends: {formatDate(subscription.trial_ends_at)}</>
                                                        ) : (
                                                            <>Next billing: {formatDate(subscription.current_period_end)}</>
                                                        )}
                                                    </span>
                                                    <span>
                                                        Started: {formatDate(subscription.created_at)}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Actions */}
                                            <div className="mt-4 flex items-center space-x-4">
                                                <Link
                                                    href={`/creator/${subscription.creator.creator_handle}`}
                                                    className="text-sm text-indigo-600 hover:text-indigo-500"
                                                >
                                                    View Creator
                                                </Link>
                                                <button
                                                    onClick={() => handleCancel(subscription.id)}
                                                    disabled={cancellingId === subscription.id}
                                                    className="text-sm text-red-600 hover:text-red-500 disabled:opacity-50"
                                                >
                                                    {cancellingId === subscription.id ? 'Cancelling...' : 'Cancel'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Inactive Subscriptions */}
            {inactiveSubscriptions.length > 0 && (
                <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                        Past Subscriptions ({inactiveSubscriptions.length})
                    </h3>
                    <div className="space-y-4">
                        {inactiveSubscriptions.map((subscription) => (
                            <div key={subscription.id} className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-start space-x-4">
                                        {/* Creator Avatar */}
                                        <div className="flex-shrink-0">
                                            {subscription.creator.avatar_url ? (
                                                <img 
                                                    src={subscription.creator.avatar_url} 
                                                    alt={subscription.creator.name}
                                                    className="w-12 h-12 rounded-full grayscale"
                                                />
                                            ) : (
                                                <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                                                    <span className="text-gray-500 font-medium">
                                                        {subscription.creator.name.charAt(0)}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Subscription Details */}
                                        <div className="flex-1">
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <h4 className="font-medium text-gray-700">
                                                        {subscription.plan_name}
                                                    </h4>
                                                    <p className="text-sm text-gray-500">
                                                        {subscription.creator.name} • @{subscription.creator.creator_handle}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-medium text-gray-700">
                                                        {formatPrice(subscription.price)}/{subscription.billing_cycle}
                                                    </div>
                                                    <div className={getStatusBadge(subscription.status)}>
                                                        {subscription.status}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* End Info */}
                                            <div className="mt-3 text-sm text-gray-500">
                                                <span>
                                                    Ended: {formatDate(subscription.cancelled_at || subscription.ended_at)}
                                                </span>
                                            </div>

                                            {/* Actions */}
                                            <div className="mt-4 flex items-center space-x-4">
                                                <Link
                                                    href={`/creator/${subscription.creator.creator_handle}`}
                                                    className="text-sm text-indigo-600 hover:text-indigo-500"
                                                >
                                                    View Creator
                                                </Link>
                                                {subscription.status === 'cancelled' && subscription.can_resume && (
                                                    <button
                                                        onClick={() => handleResume(subscription.id)}
                                                        disabled={resumingId === subscription.id}
                                                        className="text-sm text-green-600 hover:text-green-500 disabled:opacity-50"
                                                    >
                                                        {resumingId === subscription.id ? 'Resuming...' : 'Reactivate'}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}