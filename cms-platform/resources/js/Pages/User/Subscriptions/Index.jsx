import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function Index({ auth, activeSubscriptions, inactiveSubscriptions, totalMonthlySpend }) {
    const [cancellingId, setCancellingId] = useState(null);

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
        if (!confirm('Are you sure you want to cancel this subscription?')) {
            return;
        }

        setCancellingId(subscriptionId);

        try {
            const response = await fetch(`/subscriptions/${subscriptionId}/cancel`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                },
            });

            const data = await response.json();

            if (response.ok) {
                alert('Subscription cancelled successfully');
                window.location.reload();
            } else {
                alert(data.error || 'Failed to cancel subscription');
            }
        } catch (error) {
            console.error('Cancel error:', error);
            alert('Failed to cancel subscription');
        } finally {
            setCancellingId(null);
        }
    };

    if (activeSubscriptions.length === 0 && inactiveSubscriptions.length === 0) {
        return (
            <AuthenticatedLayout
                user={auth.user}
                header={
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                        My Subscriptions
                    </h2>
                }
            >
                <Head title="My Subscriptions" />

                <div className="py-12">
                    <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                            <div className="p-6 text-center">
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
                        </div>
                    </div>
                </div>
            </AuthenticatedLayout>
        );
    }

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                    My Subscriptions
                </h2>
            }
        >
            <Head title="My Subscriptions" />

            <div className="py-12">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8 space-y-8">
                    {/* Summary Stats */}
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
                                <div className="text-2xl font-bold">{activeSubscriptions.length + inactiveSubscriptions.length}</div>
                                <div className="text-purple-100">Total Subscriptions</div>
                            </div>
                        </div>
                    </div>

                    {/* Active Subscriptions */}
                    {activeSubscriptions.length > 0 && (
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                            <div className="p-6">
                                <h3 className="text-lg font-medium text-gray-900 mb-4">
                                    Active Subscriptions ({activeSubscriptions.length})
                                </h3>
                                <div className="space-y-4">
                                    {activeSubscriptions.map((subscription) => (
                                        <div key={subscription.id} className="border border-gray-200 rounded-lg p-4">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-start space-x-4">
                                                    {/* Creator Avatar */}
                                                    <div className="flex-shrink-0">
                                                        {subscription.subscription_plan.creator.avatar_url ? (
                                                            <img 
                                                                src={subscription.subscription_plan.creator.avatar_url} 
                                                                alt={subscription.subscription_plan.creator.name}
                                                                className="w-12 h-12 rounded-full"
                                                            />
                                                        ) : (
                                                            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                                                                <span className="text-purple-600 font-medium">
                                                                    {subscription.subscription_plan.creator.name.charAt(0)}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Subscription Details */}
                                                    <div className="flex-1">
                                                        <h4 className="font-medium text-gray-900">
                                                            {subscription.subscription_plan.name}
                                                        </h4>
                                                        <p className="text-sm text-gray-600">
                                                            {subscription.subscription_plan.creator.name} • 
                                                            @{subscription.subscription_plan.creator.creator_handle}
                                                        </p>
                                                        <div className="mt-1 text-sm text-gray-500">
                                                            Next billing: {formatDate(subscription.current_period_end)}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="text-right">
                                                    <div className="font-medium text-gray-900">
                                                        {formatPrice(subscription.subscription_plan.price)}/{subscription.subscription_plan.billing_cycle}
                                                    </div>
                                                    <div className={getStatusBadge(subscription.status)}>
                                                        {subscription.status === 'trialing' ? 'Free Trial' : subscription.status}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Actions */}
                                            <div className="mt-4 flex items-center space-x-4">
                                                <Link
                                                    href={`/creator/${subscription.subscription_plan.creator.creator_handle}`}
                                                    className="text-sm text-indigo-600 hover:text-indigo-500"
                                                >
                                                    View Creator
                                                </Link>
                                                <Link
                                                    href={route('user.subscriptions.show', subscription.id)}
                                                    className="text-sm text-gray-600 hover:text-gray-500"
                                                >
                                                    View Details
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
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Inactive Subscriptions */}
                    {inactiveSubscriptions.length > 0 && (
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                            <div className="p-6">
                                <h3 className="text-lg font-medium text-gray-900 mb-4">
                                    Past Subscriptions ({inactiveSubscriptions.length})
                                </h3>
                                <div className="space-y-4">
                                    {inactiveSubscriptions.map((subscription) => (
                                        <div key={subscription.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-start space-x-4">
                                                    {/* Creator Avatar */}
                                                    <div className="flex-shrink-0">
                                                        {subscription.subscription_plan.creator.avatar_url ? (
                                                            <img 
                                                                src={subscription.subscription_plan.creator.avatar_url} 
                                                                alt={subscription.subscription_plan.creator.name}
                                                                className="w-12 h-12 rounded-full grayscale"
                                                            />
                                                        ) : (
                                                            <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                                                                <span className="text-gray-500 font-medium">
                                                                    {subscription.subscription_plan.creator.name.charAt(0)}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Subscription Details */}
                                                    <div className="flex-1">
                                                        <h4 className="font-medium text-gray-700">
                                                            {subscription.subscription_plan.name}
                                                        </h4>
                                                        <p className="text-sm text-gray-500">
                                                            {subscription.subscription_plan.creator.name} • 
                                                            @{subscription.subscription_plan.creator.creator_handle}
                                                        </p>
                                                        <div className="mt-1 text-sm text-gray-500">
                                                            Ended: {formatDate(subscription.cancelled_at)}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="text-right">
                                                    <div className="font-medium text-gray-700">
                                                        {formatPrice(subscription.subscription_plan.price)}/{subscription.subscription_plan.billing_cycle}
                                                    </div>
                                                    <div className={getStatusBadge(subscription.status)}>
                                                        {subscription.status}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Actions */}
                                            <div className="mt-4 flex items-center space-x-4">
                                                <Link
                                                    href={`/creator/${subscription.subscription_plan.creator.creator_handle}`}
                                                    className="text-sm text-indigo-600 hover:text-indigo-500"
                                                >
                                                    View Creator
                                                </Link>
                                                <Link
                                                    href={route('user.subscriptions.show', subscription.id)}
                                                    className="text-sm text-gray-600 hover:text-gray-500"
                                                >
                                                    View Details
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}