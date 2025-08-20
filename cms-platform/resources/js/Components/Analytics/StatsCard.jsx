export default function StatsCard({ title, value, change, changeType, icon, color = 'indigo' }) {
    const colorClasses = {
        indigo: 'bg-indigo-500',
        green: 'bg-green-500',
        blue: 'bg-blue-500',
        purple: 'bg-purple-500',
        yellow: 'bg-yellow-500',
        red: 'bg-red-500',
    };

    const getChangeColor = () => {
        if (changeType === 'positive') return 'text-green-600';
        if (changeType === 'negative') return 'text-red-600';
        return 'text-gray-500';
    };

    const formatValue = (val) => {
        if (typeof val === 'number') {
            if (val >= 1000000) return (val / 1000000).toFixed(1) + 'M';
            if (val >= 1000) return (val / 1000).toFixed(1) + 'K';
            return val.toLocaleString();
        }
        return val;
    };

    return (
        <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
                <div className="flex items-center">
                    <div className="flex-shrink-0">
                        <div className={`inline-flex items-center justify-center p-3 rounded-md ${colorClasses[color]} text-white`}>
                            <span className="text-xl">{icon}</span>
                        </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                        <dl>
                            <dt className="text-sm font-medium text-gray-500 truncate">
                                {title}
                            </dt>
                            <dd className="text-lg font-medium text-gray-900">
                                {formatValue(value)}
                            </dd>
                        </dl>
                    </div>
                </div>
            </div>
            {change !== undefined && (
                <div className="bg-gray-50 px-5 py-3">
                    <div className="text-sm">
                        <span className={`font-medium ${getChangeColor()}`}>
                            {changeType === 'positive' ? '↑' : changeType === 'negative' ? '↓' : ''}
                            {Math.abs(change)}%
                        </span>
                        <span className="text-gray-500 ml-1">from last month</span>
                    </div>
                </div>
            )}
        </div>
    );
}