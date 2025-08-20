import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import GuestLayout from '@/Layouts/GuestLayout';
import ContentList from '@/Components/ContentList';
import ContentFilters from '@/Components/ContentFilters';
import SearchBar from '@/Components/SearchBar';

export default function Index({ content, auth, filters = {} }) {
    const Layout = auth.user ? AuthenticatedLayout : GuestLayout;
    const [searchQuery, setSearchQuery] = useState(filters.search || '');
    
    const handleSearch = (query) => {
        setSearchQuery(query);
        router.get('/content', { ...filters, search: query }, {
            preserveState: true,
            preserveScroll: true
        });
    };

    const handleFilterChange = (newFilters) => {
        router.get('/content', { ...filters, ...newFilters }, {
            preserveState: true,
            preserveScroll: true
        });
    };

    const clearFilters = () => {
        router.get('/content');
    };
    
    return (
        <Layout
            header={
                <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
                    <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                        Discover Content
                    </h2>
                    <div className="flex items-center space-x-4">
                        {auth.user?.isCreator && (
                            <a
                                href="/content/create"
                                className="inline-flex items-center px-4 py-2 bg-indigo-600 border border-transparent rounded-md font-semibold text-xs text-white uppercase tracking-widest hover:bg-indigo-700 transition ease-in-out duration-150"
                            >
                                Create Content
                            </a>
                        )}
                    </div>
                </div>
            }
        >
            <Head title="Content" />
            
            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    {/* Search and Filters */}
                    <div className="mb-8 space-y-4">
                        <SearchBar 
                            value={searchQuery}
                            onSearch={handleSearch}
                            placeholder="Search content..."
                        />
                        
                        <ContentFilters 
                            filters={filters}
                            onFilterChange={handleFilterChange}
                            onClearFilters={clearFilters}
                        />
                    </div>

                    {/* Results Info */}
                    {(filters.search || filters.type || filters.access_level) && (
                        <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                            <div className="flex items-center justify-between">
                                <div className="text-sm text-blue-700">
                                    {content.total} results found
                                    {filters.search && ` for "${filters.search}"`}
                                </div>
                                <button
                                    onClick={clearFilters}
                                    className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                                >
                                    Clear filters
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Content Grid */}
                    <ContentList 
                        content={content}
                        title=""
                        emptyMessage="No content found matching your criteria"
                    />
                </div>
            </div>
        </Layout>
    );
}