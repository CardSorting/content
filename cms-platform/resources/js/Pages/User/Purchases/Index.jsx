import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function Index({ auth, purchases, stats, filters }) {
    const [searchForm, setSearchForm] = useState({
        search: filters.search || '',
        status: filters.status || 'all',
        date_from: filters.date_from || '',
        date_to: filters.date_to || ''
    });

    const [refundingId, setRefundingId] = useState(null);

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

    const getStatusBadge = (status) => {
        const baseClasses = 'px-3 py-1 text-sm font-medium rounded-full';
        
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

    const getContentIcon = (type) => {
        switch (type) {
            case 'video': return '🎥';
            case 'audio': return '🎵';
            case 'image': return '🖼️';
            default: return '📄';
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/purchases', searchForm, {
            preserveState: true,
            preserveScroll: true
        });
    };

    const handleRefund = async (purchaseId) => {
        const reason = prompt('Please provide a reason for the refund:');
        if (!reason) return;

        setRefundingId(purchaseId);

        try {
            const response = await fetch(`/purchases/${purchaseId}/refund`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                },
                body: JSON.stringify({ reason })
            });

            const data = await response.json();

            if (response.ok) {
                alert('Refund request submitted successfully');
                router.reload();
            } else {
                alert(data.error || 'Failed to request refund');
            }
        } catch (error) {
            console.error('Refund error:', error);
            alert('Failed to request refund');
        } finally {
            setRefundingId(null);
        }
    };

    const canRefund = (purchase) => {
        if (purchase.status !== 'completed') return false;
        
        const purchaseDate = new Date(purchase.created_at);
        const daysSincePurchase = Math.floor((Date.now() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24));
        
        return daysSincePurchase <= 30;
    };

    if (purchases.data.length === 0 && !filters.search && !filters.status) {
        return (
            <AuthenticatedLayout
                user={auth.user}
                header={
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                        My Purchases
                    </h2>
                }
            >
                <Head title="My Purchases" />

                <div className="py-12">
                    <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                            <div className="p-6 text-center">
                                <div className="text-6xl mb-4">💳</div>
                                <h3 className="text-lg font-medium text-gray-900 mb-2">
                                    No purchases yet
                                </h3>
                                <p className="text-gray-600 mb-6">
                                    Start exploring premium content available for purchase
                                </p>
                                <Link
                                    href="/content"
                                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                                >
                                    Browse Content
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
                    My Purchases
                </h2>
            }
        >
            <Head title="My Purchases" />

            <div className="py-12">
                <div className="max-w-6xl mx-auto sm:px-6 lg:px-8 space-y-8">
                    {/* Statistics */}
                    <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg p-6 text-white">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div>
                                <div className="text-2xl font-bold">{stats.total_purchases}</div>
                                <div className="text-indigo-100">Total Purchases</div>
                            </div>
                            <div>
                                <div className="text-2xl font-bold">{stats.completed_purchases}</div>
                                <div className="text-indigo-100">Completed</div>
                            </div>
                            <div>
                                <div className="text-2xl font-bold">{formatPrice(stats.total_spent)}</div>
                                <div className="text-indigo-100">Total Spent</div>
                            </div>
                            <div>
                                <div className="text-2xl font-bold">{stats.pending_purchases}</div>
                                <div className="text-indigo-100">Pending</div>
                            </div>
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-5 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Search
                                </label>
                                <input
                                    type="text"
                                    className="w-full border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                    placeholder="Content or creator..."
                                    value={searchForm.search}
                                    onChange={(e) => setSearchForm({...searchForm, search: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Status
                                </label>
                                <select
                                    className="w-full border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                    value={searchForm.status}
                                    onChange={(e) => setSearchForm({...searchForm, status: e.target.value})}
                                >
                                    <option value="all">All</option>
                                    <option value="completed">Completed</option>
                                    <option value="pending">Pending</option>
                                    <option value="failed">Failed</option>
                                    <option value="refunded">Refunded</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    From Date
                                </label>
                                <input
                                    type="date"
                                    className="w-full border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                    value={searchForm.date_from}
                                    onChange={(e) => setSearchForm({...searchForm, date_from: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    To Date
                                </label>
                                <input
                                    type="date"
                                    className="w-full border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                    value={searchForm.date_to}
                                    onChange={(e) => setSearchForm({...searchForm, date_to: e.target.value})}
                                />
                            </div>
                            <div className="flex items-end">
                                <button
                                    type="submit"
                                    className="w-full bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700"
                                >
                                    Search
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Purchases List */}
                    <div className="bg-white rounded-lg shadow">
                        <div className="px-6 py-4 border-b border-gray-200">
                            <h3 className="text-lg font-medium text-gray-900">
                                Purchase History ({purchases.total} total)
                            </h3>
                        </div>
                        
                        {purchases.data.length === 0 ? (
                            <div className="p-6 text-center text-gray-500">
                                No purchases found matching your criteria.
                            </div>
                        ) : (
                            <div className="divide-y divide-gray-200">
                                {purchases.data.map((purchase) => (
                                    <div key={purchase.id} className="p-6 hover:bg-gray-50">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center space-x-4">
                                                <div className="flex-shrink-0">
                                                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                                                        <span className="text-2xl">
                                                            {getContentIcon(purchase.content?.type)}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex-1">
                                                    <h4 className="font-medium text-gray-900">
                                                        {purchase.content?.title || 'Content Unavailable'}
                                                    </h4>
                                                    <p className="text-sm text-gray-600">
                                                        By {purchase.content?.creator?.name || 'Unknown Creator'}
                                                    </p>
                                                    <p className="text-sm text-gray-500">
                                                        Purchased on {formatDate(purchase.created_at)}
                                                    </p>
                                                </div>
                                            </div>
                                            
                                            <div className="text-right">
                                                <div className="font-medium text-gray-900 mb-2">
                                                    {formatPrice(purchase.amount)}
                                                </div>
                                                <div className={getStatusBadge(purchase.status)}>
                                                    {purchase.status}
                                                </div>
                                                
                                                <div className="mt-3 space-x-2 text-sm">
                                                    <Link
                                                        href={route('user.purchases.show', purchase.id)}
                                                        className="text-indigo-600 hover:text-indigo-500"
                                                    >
                                                        Details
                                                    </Link>
                                                    
                                                    {purchase.status === 'completed' && purchase.content && (
                                                        <Link
                                                            href={route('content.show', purchase.content.id)}
                                                            className="text-green-600 hover:text-green-500"
                                                        >
                                                            View Content
                                                        </Link>
                                                    )}
                                                    
                                                    {canRefund(purchase) && (
                                                        <button
                                                            onClick={() => handleRefund(purchase.id)}
                                                            disabled={refundingId === purchase.id}
                                                            className="text-red-600 hover:text-red-500 disabled:opacity-50"
                                                        >
                                                            {refundingId === purchase.id ? 'Processing...' : 'Request Refund'}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Pagination */}
                        {purchases.last_page > 1 && (
                            <div className="px-6 py-4 border-t border-gray-200">
                                <div className="flex items-center justify-between">
                                    <div className="text-sm text-gray-700">
                                        Showing {purchases.from} to {purchases.to} of {purchases.total} results
                                    </div>
                                    <div className="flex space-x-1">
                                        {purchases.links.map((link, index) => (
                                            <Link
                                                key={index}
                                                href={link.url || '#'}
                                                className={`px-3 py-2 text-sm rounded-md ${
                                                    link.active
                                                        ? 'bg-indigo-600 text-white'
                                                        : 'text-gray-500 hover:text-gray-700'
                                                }`}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}