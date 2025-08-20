import { useState } from 'react';

export default function ContentFilters({ 
    filters = {}, 
    onFilterChange, 
    onClearFilters,
    showAdvanced = false 
}) {
    const [isExpanded, setIsExpanded] = useState(showAdvanced);

    const contentTypes = [
        { value: 'article', label: 'Articles', icon: '📄' },
        { value: 'video', label: 'Videos', icon: '🎥' },
        { value: 'image', label: 'Images', icon: '🖼️' },
        { value: 'audio', label: 'Audio', icon: '🎵' }
    ];

    const accessLevels = [
        { value: 'free', label: 'Free', icon: '🆓', color: 'text-green-600' },
        { value: 'premium', label: 'Premium', icon: '👑', color: 'text-purple-600' },
        { value: 'ppv', label: 'Pay-per-view', icon: '💳', color: 'text-blue-600' }
    ];

    const sortOptions = [
        { value: 'latest', label: 'Latest First' },
        { value: 'oldest', label: 'Oldest First' },
        { value: 'most_viewed', label: 'Most Viewed' },
        { value: 'most_liked', label: 'Most Liked' },
        { value: 'price_low', label: 'Price: Low to High' },
        { value: 'price_high', label: 'Price: High to Low' }
    ];

    const handleFilterChange = (key, value) => {
        const newFilters = { ...filters };
        if (value === '') {
            delete newFilters[key];
        } else {
            newFilters[key] = value;
        }
        onFilterChange?.(newFilters);
    };

    const hasActiveFilters = Object.keys(filters).length > 0;

    return (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Filters</h3>
                <div className="flex items-center space-x-3">
                    {hasActiveFilters && (
                        <button
                            onClick={onClearFilters}
                            className="text-sm text-gray-500 hover:text-gray-700"
                        >
                            Clear all
                        </button>
                    )}
                    <button
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="text-sm text-indigo-600 hover:text-indigo-800"
                    >
                        {isExpanded ? 'Less' : 'More'} options
                    </button>
                </div>
            </div>

            <div className="space-y-6">
                {/* Content Type Filter */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Content Type
                    </label>
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => handleFilterChange('type', '')}
                            className={`px-3 py-2 text-sm rounded-full border transition-colors ${
                                !filters.type
                                    ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                            }`}
                        >
                            All Types
                        </button>
                        {contentTypes.map((type) => (
                            <button
                                key={type.value}
                                onClick={() => handleFilterChange('type', type.value)}
                                className={`px-3 py-2 text-sm rounded-full border transition-colors flex items-center space-x-1 ${
                                    filters.type === type.value
                                        ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                }`}
                            >
                                <span>{type.icon}</span>
                                <span>{type.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Access Level Filter */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Access Level
                    </label>
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => handleFilterChange('access_level', '')}
                            className={`px-3 py-2 text-sm rounded-full border transition-colors ${
                                !filters.access_level
                                    ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                            }`}
                        >
                            All Content
                        </button>
                        {accessLevels.map((level) => (
                            <button
                                key={level.value}
                                onClick={() => handleFilterChange('access_level', level.value)}
                                className={`px-3 py-2 text-sm rounded-full border transition-colors flex items-center space-x-1 ${
                                    filters.access_level === level.value
                                        ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                }`}
                            >
                                <span>{level.icon}</span>
                                <span>{level.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {isExpanded && (
                    <>
                        {/* Sort Options */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Sort By
                            </label>
                            <select
                                value={filters.sort || 'latest'}
                                onChange={(e) => handleFilterChange('sort', e.target.value)}
                                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                            >
                                {sortOptions.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Price Range (for PPV content) */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Price Range
                            </label>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <input
                                        type="number"
                                        placeholder="Min price"
                                        value={filters.min_price || ''}
                                        onChange={(e) => handleFilterChange('min_price', e.target.value)}
                                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                                        min="0"
                                        step="0.01"
                                    />
                                </div>
                                <div>
                                    <input
                                        type="number"
                                        placeholder="Max price"
                                        value={filters.max_price || ''}
                                        onChange={(e) => handleFilterChange('max_price', e.target.value)}
                                        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                                        min="0"
                                        step="0.01"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Date Range */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Published Date
                            </label>
                            <div className="flex space-x-2">
                                {[
                                    { value: 'today', label: 'Today' },
                                    { value: 'week', label: 'This Week' },
                                    { value: 'month', label: 'This Month' },
                                    { value: 'year', label: 'This Year' }
                                ].map((period) => (
                                    <button
                                        key={period.value}
                                        onClick={() => handleFilterChange('date_range', period.value)}
                                        className={`px-3 py-2 text-sm rounded border transition-colors ${
                                            filters.date_range === period.value
                                                ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                                                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                        }`}
                                    >
                                        {period.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* Active Filters Display */}
            {hasActiveFilters && (
                <div className="mt-4 pt-4 border-t">
                    <div className="flex items-center flex-wrap gap-2">
                        <span className="text-sm font-medium text-gray-700">Active filters:</span>
                        {Object.entries(filters).map(([key, value]) => (
                            <span
                                key={key}
                                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800"
                            >
                                {key}: {value}
                                <button
                                    onClick={() => handleFilterChange(key, '')}
                                    className="ml-1 text-indigo-600 hover:text-indigo-800"
                                >
                                    ×
                                </button>
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}