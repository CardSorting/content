export default function SimpleChart({ title, data, type = 'bar', color = 'indigo' }) {
    const colorClasses = {
        indigo: 'bg-indigo-500',
        green: 'bg-green-500',
        blue: 'bg-blue-500',
        purple: 'bg-purple-500',
    };

    const maxValue = Math.max(...data.map(item => item.value));

    const renderBarChart = () => (
        <div className="space-y-3">
            {data.map((item, index) => (
                <div key={index} className="flex items-center">
                    <div className="w-20 text-sm text-gray-600 truncate">
                        {item.label}
                    </div>
                    <div className="flex-1 mx-4">
                        <div className="bg-gray-200 rounded-full h-3 relative overflow-hidden">
                            <div 
                                className={`h-full rounded-full transition-all duration-700 ${colorClasses[color]}`}
                                style={{ width: `${(item.value / maxValue) * 100}%` }}
                            />
                        </div>
                    </div>
                    <div className="w-16 text-sm text-gray-900 text-right">
                        {item.value.toLocaleString()}
                    </div>
                </div>
            ))}
        </div>
    );

    const renderLineChart = () => (
        <div className="relative h-40">
            <svg className="w-full h-full" viewBox="0 0 400 160">
                {/* Grid lines */}
                {[0, 1, 2, 3, 4].map(i => (
                    <line 
                        key={i}
                        x1="40" 
                        y1={20 + (i * 30)} 
                        x2="380" 
                        y2={20 + (i * 30)} 
                        stroke="#f3f4f6" 
                        strokeWidth="1"
                    />
                ))}
                
                {/* Line path */}
                <polyline
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="2"
                    points={data.map((item, index) => 
                        `${40 + (index * (340 / (data.length - 1)))},${140 - ((item.value / maxValue) * 120)}`
                    ).join(' ')}
                />
                
                {/* Data points */}
                {data.map((item, index) => (
                    <circle
                        key={index}
                        cx={40 + (index * (340 / (data.length - 1)))}
                        cy={140 - ((item.value / maxValue) * 120)}
                        r="4"
                        fill="#6366f1"
                        className="cursor-pointer hover:r-6 transition-all"
                    />
                ))}
            </svg>
            
            {/* X-axis labels */}
            <div className="flex justify-between mt-2 px-10">
                {data.map((item, index) => (
                    <span key={index} className="text-xs text-gray-600">
                        {item.label}
                    </span>
                ))}
            </div>
        </div>
    );

    return (
        <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-medium text-gray-900 mb-4">{title}</h3>
            {type === 'bar' ? renderBarChart() : renderLineChart()}
        </div>
    );
}