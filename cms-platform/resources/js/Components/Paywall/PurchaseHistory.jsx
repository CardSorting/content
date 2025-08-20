import { useState } from 'react';
import { Link } from '@inertiajs/react';

export default function PurchaseHistory({ purchases = [] }) {
    const [filter, setFilter] = useState('all'); // all, content, subscriptions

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
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getTypeIcon = (type) => {
        switch (type) {
            case 'content': return '📄';
            case 'subscription': return '👑';
            default: return '💳';
        }
    };

    const getStatusBadge = (status) => {
        const baseClasses = 'px-2 py-1 text-xs font-medium rounded-full';
        
        switch (status) {
            case 'completed':
                return `${baseClasses} bg-green-100 text-green-800`;
            case 'pending':
                return `${baseClasses} bg-yellow-100 text-yellow-800`;
            case 'failed':
                return `${baseClasses} bg-red-100 text-red-800`;
            case 'refunded':
                return `${baseClasses} bg-gray-100 text-gray-800`;
            default:
                return `${baseClasses} bg-gray-100 text-gray-800`;
        }
    };

    const filteredPurchases = purchases.filter(purchase => {
        if (filter === 'all') return true;
        if (filter === 'content') return purchase.type === 'content';
        if (filter === 'subscriptions') return purchase.type === 'subscription';
        return true;
    });

    const totalSpent = purchases
        .filter(p => p.status === 'completed')
        .reduce((sum, p) => sum + parseFloat(p.amount), 0);

    if (purchases.length === 0) {
        return (
            <div className="text-center py-12">
                <div className="text-6xl mb-4">🛒</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No purchases yet
                </h3>
                <p className="text-gray-600 mb-6">
                    Start exploring premium content and subscriptions
                </p>
                <Link
                    href="/content"
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                    Browse Content
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Summary Stats */}
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg p-6 text-white">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <div className="text-2xl font-bold">{purchases.length}</div>
                        <div className="text-indigo-100">Total Purchases</div>
                    </div>
                    <div>
                        <div className="text-2xl font-bold">{formatPrice(totalSpent)}</div>
                        <div className="text-indigo-100">Total Spent</div>
                    </div>
                    <div>
                        <div className="text-2xl font-bold">
                            {purchases.filter(p => p.type === 'subscription' && p.status === 'completed').length}
                        </div>
                        <div className="text-indigo-100">Active Subscriptions</div>
                    </div>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="border-b border-gray-200">
                <nav className="flex space-x-8">
                    {[
                        { id: 'all', name: 'All Purchases', count: purchases.length },
                        { id: 'content', name: 'Content', count: purchases.filter(p => p.type === 'content').length },
                        { id: 'subscriptions', name: 'Subscriptions', count: purchases.filter(p => p.type === 'subscription').length }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setFilter(tab.id)}
                            className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                                filter === tab.id
                                    ? 'border-indigo-500 text-indigo-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                        >
                            {tab.name}
                            {tab.count > 0 && (
                                <span className={`ml-2 py-0.5 px-2 rounded-full text-xs ${
                                    filter === tab.id ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-900'
                                }`}>
                                    {tab.count}
                                </span>
                            )}
                        </button>
                    ))}
                </nav>
            </div>

            {/* Purchase List */}
            <div className="space-y-4">
                {filteredPurchases.map((purchase) => (
                    <div key={purchase.id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-4">
                                {/* Icon */}
                                <div className="flex-shrink-0">
                                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                                        <span className="text-xl">{getTypeIcon(purchase.type)}</span>
                                    </div>
                                </div>

                                {/* Details */}
                                <div className="flex-1">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <h3 className="font-medium text-gray-900">
                                                {purchase.content_title || purchase.subscription_name}
                                            </h3>
                                            <p className="text-sm text-gray-600">
                                                {purchase.type === 'content' ? 'Content Purchase' : 'Subscription'}
                                                {purchase.creator_name && ` • by ${purchase.creator_name}`}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <div className="font-medium text-gray-900">
                                                {formatPrice(purchase.amount)}
                                            </div>
                                            <div className="text-sm text-gray-500">
                                                {formatDate(purchase.created_at)}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Status and Actions */}
                                    <div className="mt-3 flex items-center justify-between">
                                        <div className="flex items-center space-x-3">
                                            <span className={getStatusBadge(purchase.status)}>
                                                {purchase.status}
                                            </span>
                                            {purchase.type === 'subscription' && purchase.status === 'completed' && (
                                                <span className="text-xs text-gray-500">
                                                    Next billing: {formatDate(purchase.next_billing_date)}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex items-center space-x-2">
                                            {purchase.content_id && (
                                                <Link
                                                    href={`/content/${purchase.content_id}`}
                                                    className="text-sm text-indigo-600 hover:text-indigo-500"
                                                >
                                                    View Content
                                                </Link>
                                            )}
                                            {purchase.invoice_url && (
                                                <a
                                                    href={purchase.invoice_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-sm text-gray-500 hover:text-gray-700"
                                                >
                                                    Invoice ↗
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {filteredPurchases.length === 0 && filter !== 'all' && (
                <div className="text-center py-8">
                    <div className="text-4xl mb-4">🔍</div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                        No {filter} found
                    </h3>
                    <p className="text-gray-600">
                        Try switching to a different filter to see your purchases.
                    </p>
                </div>
            )}
        </div>
    );
}