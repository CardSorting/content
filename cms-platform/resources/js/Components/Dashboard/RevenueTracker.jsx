import { useState } from 'react';
import SimpleChart from '../Analytics/SimpleChart';

export default function RevenueTracker({ revenueData, period = 'month' }) {
    const [selectedPeriod, setSelectedPeriod] = useState(period);

    const periods = [
        { value: 'week', label: 'This Week' },
        { value: 'month', label: 'This Month' },
        { value: 'quarter', label: 'This Quarter' },
        { value: 'year', label: 'This Year' }
    ];

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount || 0);
    };

    // Mock data structure - replace with real data from props
    const mockRevenueData = revenueData || {
        total: 2847.50,
        subscriptions: 1820.00,
        ppv: 1027.50,
        growth: 12.5,
        chartData: [
            { label: 'Jan', value: 1200 },
            { label: 'Feb', value: 1800 },
            { label: 'Mar', value: 2200 },
            { label: 'Apr', value: 1900 },
            { label: 'May', value: 2500 },
            { label: 'Jun', value: 2847 }
        ],
        topContent: [
            { title: 'Advanced React Patterns', revenue: 450.00, sales: 15 },
            { title: 'JavaScript Performance Tips', revenue: 320.00, sales: 32 },
            { title: 'Building SaaS with Laravel', revenue: 257.50, sales: 8 }
        ]
    };

    return (
        <div className="space-y-6">
            {/* Revenue Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600">Total Revenue</p>
                            <p className="text-2xl font-bold text-gray-900">
                                {formatCurrency(mockRevenueData.total)}
                            </p>
                        </div>
                        <div className="p-3 bg-green-100 rounded-full">
                            <span className="text-2xl">💰</span>
                        </div>
                    </div>
                    <div className="mt-4">
                        <span className="text-sm text-green-600 font-medium">
                            ↑ {mockRevenueData.growth}%
                        </span>
                        <span className="text-sm text-gray-500 ml-1">vs last {selectedPeriod}</span>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600">Subscriptions</p>
                            <p className="text-2xl font-bold text-gray-900">
                                {formatCurrency(mockRevenueData.subscriptions)}
                            </p>
                        </div>
                        <div className="p-3 bg-purple-100 rounded-full">
                            <span className="text-2xl">👑</span>
                        </div>
                    </div>
                    <div className="mt-4">
                        <span className="text-sm text-gray-500">
                            {((mockRevenueData.subscriptions / mockRevenueData.total) * 100).toFixed(0)}% of total
                        </span>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-600">Pay-per-View</p>
                            <p className="text-2xl font-bold text-gray-900">
                                {formatCurrency(mockRevenueData.ppv)}
                            </p>
                        </div>
                        <div className="p-3 bg-blue-100 rounded-full">
                            <span className="text-2xl">💳</span>
                        </div>
                    </div>
                    <div className="mt-4">
                        <span className="text-sm text-gray-500">
                            {((mockRevenueData.ppv / mockRevenueData.total) * 100).toFixed(0)}% of total
                        </span>
                    </div>
                </div>
            </div>

            {/* Revenue Chart */}
            <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-medium text-gray-900">Revenue Trend</h3>
                    <select
                        value={selectedPeriod}
                        onChange={(e) => setSelectedPeriod(e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                        {periods.map(p => (
                            <option key={p.value} value={p.value}>{p.label}</option>
                        ))}
                    </select>
                </div>
                <SimpleChart 
                    data={mockRevenueData.chartData}
                    type="line"
                    color="green"
                />
            </div>

            {/* Top Performing Content */}
            <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-lg font-medium text-gray-900">Top Performing Content</h3>
                </div>
                <div className="p-6">
                    <div className="space-y-4">
                        {mockRevenueData.topContent.map((item, index) => (
                            <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                <div className="flex-1">
                                    <h4 className="font-medium text-gray-900">{item.title}</h4>
                                    <p className="text-sm text-gray-500">{item.sales} sales</p>
                                </div>
                                <div className="text-right">
                                    <p className="font-medium text-gray-900">{formatCurrency(item.revenue)}</p>
                                    <p className="text-sm text-gray-500">revenue</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Payout Information */}
            <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-medium text-gray-900">Payouts</h3>
                    <button className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700">
                        Request Payout
                    </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Available Balance</p>
                        <p className="text-xl font-bold text-gray-900">{formatCurrency(mockRevenueData.total * 0.8)}</p>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Pending</p>
                        <p className="text-xl font-bold text-yellow-600">{formatCurrency(mockRevenueData.total * 0.15)}</p>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">Platform Fee (5%)</p>
                        <p className="text-xl font-bold text-gray-500">{formatCurrency(mockRevenueData.total * 0.05)}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}