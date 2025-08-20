import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import StatsCard from '@/Components/Analytics/StatsCard';
import SimpleChart from '@/Components/Analytics/SimpleChart';
import ContentTable from '@/Components/Dashboard/ContentTable';
import RevenueTracker from '@/Components/Dashboard/RevenueTracker';

export default function Dashboard({ auth, content, stats, revenueData }) {
    const [activeTab, setActiveTab] = useState('overview');

    const handleDeleteContent = (contentItem) => {
        if (confirm('Are you sure you want to delete this content? This action cannot be undone.')) {
            router.delete(`/content/${contentItem.id}`, {
                onSuccess: () => {
                    // Handle success
                }
            });
        }
    };

    const handleTogglePublish = (contentItem) => {
        router.patch(`/content/${contentItem.id}`, {
            published: !contentItem.published,
            published_at: !contentItem.published ? new Date().toISOString() : null
        }, {
            onSuccess: () => {
                // Handle success
            }
        });
    };

    const tabs = [
        { id: 'overview', name: 'Overview', icon: '📊' },
        { id: 'content', name: 'Content', icon: '📝' },
        { id: 'subscriptions', name: 'Subscriptions', icon: '👑' },
        { id: 'revenue', name: 'Revenue', icon: '💰' },
        { id: 'analytics', name: 'Analytics', icon: '📈' },
    ];

    const mockAnalyticsData = {
        viewsOverTime: [
            { label: 'Mon', value: 120 },
            { label: 'Tue', value: 180 },
            { label: 'Wed', value: 240 },
            { label: 'Thu', value: 200 },
            { label: 'Fri', value: 320 },
            { label: 'Sat', value: 280 },
            { label: 'Sun', value: 190 }
        ],
        topContent: [
            { label: 'React Tutorial', value: 1250 },
            { label: 'Laravel Tips', value: 980 },
            { label: 'JavaScript Guide', value: 750 },
            { label: 'CSS Tricks', value: 620 }
        ]
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
                    <div>
                        <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                            Creator Dashboard
                        </h2>
                        <p className="text-gray-600 text-sm">
                            Welcome back, {auth.user.name}! Here's your content performance.
                        </p>
                    </div>
                    <div className="flex items-center space-x-3">
                        <a
                            href="/content/create"
                            className="inline-flex items-center px-4 py-2 bg-indigo-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-indigo-700 transition ease-in-out duration-150"
                        >
                            + Create Content
                        </a>
                    </div>
                </div>
            }
        >
            <Head title="Creator Dashboard" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    {/* Tab Navigation */}
                    <div className="mb-8">
                        <div className="border-b border-gray-200">
                            <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                                {tabs.map((tab) => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap flex items-center space-x-2 ${
                                            activeTab === tab.id
                                                ? 'border-indigo-500 text-indigo-600'
                                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                        }`}
                                    >
                                        <span>{tab.icon}</span>
                                        <span>{tab.name}</span>
                                    </button>
                                ))}
                            </nav>
                        </div>
                    </div>

                    {/* Tab Content */}
                    {activeTab === 'overview' && (
                        <div className="space-y-8">
                            {/* Stats Cards */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <StatsCard
                                    title="Total Content"
                                    value={stats.total_content}
                                    icon="📝"
                                    color="blue"
                                />
                                <StatsCard
                                    title="Published"
                                    value={stats.published_content}
                                    icon="✅"
                                    color="green"
                                />
                                <StatsCard
                                    title="Total Views"
                                    value={stats.total_views}
                                    icon="👁️"
                                    color="purple"
                                />
                                <StatsCard
                                    title="Revenue"
                                    value={`$${stats.total_revenue || 0}`}
                                    icon="💰"
                                    color="green"
                                />
                            </div>

                            {/* Quick Actions */}
                            <div className="bg-white rounded-lg shadow p-6">
                                <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                    <a
                                        href="/content/create"
                                        className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        <span className="text-2xl mr-3">➕</span>
                                        <div>
                                            <p className="font-medium text-gray-900">Create Content</p>
                                            <p className="text-sm text-gray-500">Share your knowledge</p>
                                        </div>
                                    </a>
                                    <a href={route('creator.subscription-plans.index')} className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                                        <span className="text-2xl mr-3">👑</span>
                                        <div>
                                            <p className="font-medium text-gray-900">Subscription Plans</p>
                                            <p className="text-sm text-gray-500">Manage your tiers</p>
                                        </div>
                                    </a>
                                    <button className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                                        <span className="text-2xl mr-3">📊</span>
                                        <div>
                                            <p className="font-medium text-gray-900">Analytics</p>
                                            <p className="text-sm text-gray-500">View detailed stats</p>
                                        </div>
                                    </button>
                                    <button className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                                        <span className="text-2xl mr-3">⚙️</span>
                                        <div>
                                            <p className="font-medium text-gray-900">Settings</p>
                                            <p className="text-sm text-gray-500">Customize profile</p>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* Recent Content Preview */}
                            <div className="bg-white rounded-lg shadow">
                                <div className="px-6 py-4 border-b border-gray-200">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-lg font-medium text-gray-900">Recent Content</h3>
                                        <button 
                                            onClick={() => setActiveTab('content')}
                                            className="text-indigo-600 hover:text-indigo-800 text-sm font-medium"
                                        >
                                            View All
                                        </button>
                                    </div>
                                </div>
                                <div className="p-6">
                                    {content.data && content.data.length > 0 ? (
                                        <div className="space-y-4">
                                            {content.data.slice(0, 3).map((item) => (
                                                <div key={item.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                                    <div className="flex items-center space-x-3">
                                                        <div className="w-10 h-10 bg-gray-200 rounded flex items-center justify-center">
                                                            <span>
                                                                {item.type === 'video' && '🎥'}
                                                                {item.type === 'audio' && '🎵'}
                                                                {item.type === 'image' && '🖼️'}
                                                                {item.type === 'article' && '📄'}
                                                            </span>
                                                        </div>
                                                        <div>
                                                            <h4 className="font-medium text-gray-900">{item.title}</h4>
                                                            <p className="text-sm text-gray-500">
                                                                {item.views || 0} views • {item.likes || 0} likes
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                                        item.published 
                                                            ? 'bg-green-100 text-green-800' 
                                                            : 'bg-yellow-100 text-yellow-800'
                                                    }`}>
                                                        {item.published ? 'Published' : 'Draft'}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-gray-500 text-center py-8">No content yet. Create your first piece!</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'content' && (
                        <ContentTable 
                            content={content.data}
                            onDelete={handleDeleteContent}
                            onTogglePublish={handleTogglePublish}
                        />
                    )}

                    {activeTab === 'subscriptions' && (
                        <div className="bg-white rounded-lg shadow">
                            <div className="px-6 py-4 border-b border-gray-200">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-lg font-medium text-gray-900">Subscription Plans</h3>
                                    <a 
                                        href={route('creator.subscription-plans.create')}
                                        className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                                    >
                                        Create New Plan
                                    </a>
                                </div>
                            </div>
                            <div className="p-6">
                                <div className="text-center py-8">
                                    <div className="text-6xl mb-4">👑</div>
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                                        Manage Your Subscription Plans
                                    </h3>
                                    <p className="text-gray-600 mb-6">
                                        Create subscription tiers to generate recurring revenue from your content.
                                    </p>
                                    <a
                                        href={route('creator.subscription-plans.index')}
                                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                                    >
                                        View All Plans
                                    </a>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'revenue' && (
                        <RevenueTracker revenueData={revenueData} />
                    )}

                    {activeTab === 'analytics' && (
                        <div className="space-y-8">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                <SimpleChart 
                                    title="Views This Week"
                                    data={mockAnalyticsData.viewsOverTime}
                                    type="line"
                                    color="indigo"
                                />
                                <SimpleChart 
                                    title="Top Content by Views"
                                    data={mockAnalyticsData.topContent}
                                    type="bar"
                                    color="purple"
                                />
                            </div>

                            {/* Additional Analytics */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                <div className="bg-white rounded-lg shadow p-6">
                                    <h3 className="text-lg font-medium text-gray-900 mb-4">Audience Insights</h3>
                                    <div className="space-y-3">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Returning visitors</span>
                                            <span className="font-medium">68%</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Average session</span>
                                            <span className="font-medium">4m 32s</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Bounce rate</span>
                                            <span className="font-medium">24%</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-white rounded-lg shadow p-6">
                                    <h3 className="text-lg font-medium text-gray-900 mb-4">Content Performance</h3>
                                    <div className="space-y-3">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Avg. engagement</span>
                                            <span className="font-medium">8.2%</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Completion rate</span>
                                            <span className="font-medium">76%</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Share rate</span>
                                            <span className="font-medium">12%</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-white rounded-lg shadow p-6">
                                    <h3 className="text-lg font-medium text-gray-900 mb-4">Growth Metrics</h3>
                                    <div className="space-y-3">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Subscriber growth</span>
                                            <span className="font-medium text-green-600">+12%</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Revenue growth</span>
                                            <span className="font-medium text-green-600">+18%</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">Content output</span>
                                            <span className="font-medium">3.2/week</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}