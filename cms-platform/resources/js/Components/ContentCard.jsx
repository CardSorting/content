import { Link } from '@inertiajs/react';
import AccessLevelBadge from '@/Components/Paywall/AccessLevelBadge';

export default function ContentCard({ content }) {

    const getTypeIcon = (type) => {
        const icons = {
            article: '📄',
            video: '🎥', 
            image: '🖼️',
            audio: '🎵'
        };
        return icons[type] || '📄';
    };

    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(price);
    };

    return (
        <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-200">
            <div className="relative">
                {content.thumbnail_url ? (
                    <img 
                        src={content.thumbnail_url} 
                        alt={content.title}
                        className="w-full h-48 object-cover"
                    />
                ) : (
                    <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
                        <span className="text-4xl">{getTypeIcon(content.type)}</span>
                    </div>
                )}
                
                <div className="absolute top-2 right-2">
                    <AccessLevelBadge 
                        accessLevel={content.access_level} 
                        price={content.price}
                        size="sm"
                    />
                </div>

                {content.access_level === 'ppv' && content.price && (
                    <div className="absolute bottom-2 left-2 bg-black bg-opacity-75 text-white px-2 py-1 rounded text-sm font-medium">
                        {formatPrice(content.price)}
                    </div>
                )}
            </div>

            <div className="p-4">
                <h3 className="font-semibold text-lg mb-2 line-clamp-2">
                    {content.title}
                </h3>
                
                {content.description && (
                    <p className="text-gray-600 text-sm mb-3 line-clamp-3">
                        {content.description}
                    </p>
                )}

                <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                    <span>By {content.creator?.name}</span>
                    <span>{content.views || 0} views</span>
                </div>

                <Link
                    href={`/content/${content.id}`}
                    className="block w-full text-center bg-indigo-600 text-white py-2 px-4 rounded hover:bg-indigo-700 transition-colors duration-200"
                >
                    View Content
                </Link>
            </div>
        </div>
    );
}