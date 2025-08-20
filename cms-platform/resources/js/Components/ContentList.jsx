import ContentCard from './ContentCard';
import { Link } from '@inertiajs/react';

export default function ContentList({ 
    content, 
    title = "Content", 
    showPagination = true,
    emptyMessage = "No content available",
    gridCols = "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
}) {
    
    if (!content?.data?.length && !content?.length) {
        return (
            <div className="text-center py-12">
                <div className="text-6xl mb-4">📝</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{emptyMessage}</h3>
                <p className="text-gray-600">Check back later for new content!</p>
            </div>
        );
    }

    const contentItems = content?.data || content || [];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
                <div className="text-sm text-gray-500">
                    {contentItems.length} item{contentItems.length !== 1 ? 's' : ''}
                </div>
            </div>

            <div className={`grid ${gridCols} gap-6`}>
                {contentItems.map((item) => (
                    <ContentCard key={item.id} content={item} />
                ))}
            </div>

            {showPagination && content?.links && (
                <Pagination links={content.links} />
            )}
        </div>
    );
}

function Pagination({ links }) {
    if (!links || links.length <= 3) return null;

    return (
        <nav className="flex items-center justify-center space-x-2 mt-8">
            {links.map((link, index) => {
                if (link.url === null) {
                    return (
                        <span
                            key={index}
                            className="px-3 py-2 text-gray-400 cursor-not-allowed"
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    );
                }

                return (
                    <Link
                        key={index}
                        href={link.url}
                        className={`px-3 py-2 rounded-md text-sm font-medium ${
                            link.active
                                ? 'bg-indigo-600 text-white'
                                : 'text-gray-700 hover:text-indigo-600 hover:bg-gray-100'
                        }`}
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                );
            })}
        </nav>
    );
}