import { useState, useEffect } from 'react';

export default function SearchBar({ 
    value = '', 
    onSearch, 
    placeholder = 'Search...', 
    debounceMs = 500 
}) {
    const [query, setQuery] = useState(value);
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        setQuery(value);
    }, [value]);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (query !== value) {
                setIsSearching(true);
                onSearch?.(query);
                setTimeout(() => setIsSearching(false), 200);
            }
        }, debounceMs);

        return () => clearTimeout(timeoutId);
    }, [query, value, onSearch, debounceMs]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (query !== value) {
            setIsSearching(true);
            onSearch?.(query);
            setTimeout(() => setIsSearching(false), 200);
        }
    };

    const clearSearch = () => {
        setQuery('');
        onSearch?.('');
    };

    return (
        <form onSubmit={handleSubmit} className="relative">
            <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    {isSearching ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-400 border-t-transparent"></div>
                    ) : (
                        <svg 
                            className="h-5 w-5 text-gray-400" 
                            fill="none" 
                            stroke="currentColor" 
                            viewBox="0 0 24 24"
                        >
                            <path 
                                strokeLinecap="round" 
                                strokeLinejoin="round" 
                                strokeWidth={2} 
                                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
                            />
                        </svg>
                    )}
                </div>
                
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={placeholder}
                    className="block w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                />
                
                {query && (
                    <div className="absolute inset-y-0 right-0 flex items-center">
                        <button
                            type="button"
                            onClick={clearSearch}
                            className="p-2 text-gray-400 hover:text-gray-600 focus:outline-none"
                        >
                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                )}
            </div>
            
            {/* Search suggestions or recent searches could go here */}
        </form>
    );
}