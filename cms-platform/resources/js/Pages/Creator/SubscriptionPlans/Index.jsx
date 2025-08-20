import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function Index({ auth, subscriptionPlans }) {
    const [deletingId, setDeletingId] = useState(null);

    const handleDelete = (planId) => {
        if (confirm('Are you sure you want to delete this subscription plan? This action cannot be undone.')) {
            setDeletingId(planId);
            router.delete(route('creator.subscription-plans.destroy', planId), {
                onFinish: () => setDeletingId(null)
            });
        }
    };

    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(price);
    };

    const getStatusBadge = (active) => {
        return active ? (
            <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                Active
            </span>
        ) : (
            <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-800">
                Inactive
            </span>
        );
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex justify-between items-center">
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                        Subscription Plans
                    </h2>
                    <Link
                        href={route('creator.subscription-plans.create')}
                        className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                    >
                        Create New Plan
                    </Link>
                </div>
            }
        >
            <Head title="Subscription Plans" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    {subscriptionPlans.length === 0 ? (
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                            <div className="p-6 text-center">
                                <div className="text-6xl mb-4">👑</div>
                                <h3 className="text-lg font-medium text-gray-900 mb-2">
                                    No subscription plans yet
                                </h3>
                                <p className="text-gray-600 mb-6">
                                    Create your first subscription plan to start monetizing your content with recurring revenue.
                                </p>
                                <Link
                                    href={route('creator.subscription-plans.create')}
                                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                                >
                                    Create Your First Plan
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {subscriptionPlans.map((plan) => (
                                <div key={plan.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                                    <div className="p-6">
                                        <div className="flex items-start justify-between mb-4">
                                            <div>
                                                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                                    {plan.name}
                                                </h3>
                                                <div className="flex items-center space-x-2">
                                                    <span className="text-2xl font-bold text-indigo-600">
                                                        {formatPrice(plan.price)}
                                                    </span>
                                                    <span className="text-gray-500 text-sm">
                                                        /{plan.billing_cycle}
                                                    </span>
                                                </div>
                                            </div>
                                            {getStatusBadge(plan.active)}
                                        </div>

                                        {plan.description && (
                                            <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                                                {plan.description}
                                            </p>
                                        )}

                                        {plan.features && plan.features.length > 0 && (
                                            <div className="mb-4">
                                                <h4 className="text-sm font-medium text-gray-900 mb-2">Features:</h4>
                                                <ul className="space-y-1">
                                                    {plan.features.slice(0, 3).map((feature, index) => (
                                                        <li key={index} className="flex items-center text-sm text-gray-600">
                                                            <span className="text-green-500 mr-2">✓</span>
                                                            {feature}
                                                        </li>
                                                    ))}
                                                    {plan.features.length > 3 && (
                                                        <li className="text-sm text-gray-500">
                                                            +{plan.features.length - 3} more features
                                                        </li>
                                                    )}
                                                </ul>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                                            <span>
                                                {plan.active_user_subscriptions_count || 0} subscribers
                                            </span>
                                            {plan.trial_days > 0 && (
                                                <span>
                                                    {plan.trial_days}-day trial
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex space-x-2">
                                            <Link
                                                href={route('creator.subscription-plans.show', plan.id)}
                                                className="flex-1 text-center px-3 py-2 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-md hover:bg-indigo-100"
                                            >
                                                View Details
                                            </Link>
                                            <Link
                                                href={route('creator.subscription-plans.edit', plan.id)}
                                                className="px-3 py-2 text-sm font-medium text-gray-600 bg-gray-50 rounded-md hover:bg-gray-100"
                                            >
                                                Edit
                                            </Link>
                                            <button
                                                onClick={() => handleDelete(plan.id)}
                                                disabled={deletingId === plan.id}
                                                className="px-3 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 disabled:opacity-50"
                                            >
                                                {deletingId === plan.id ? 'Deleting...' : 'Delete'}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}