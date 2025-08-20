import { useState } from 'react';

export default function ContentPreview({ content, onUnlock }) {
    const [showPaywall, setShowPaywall] = useState(false);

    const getPreviewContent = () => {
        if (content.access_level === 'free') {
            return content.body;
        }

        // For premium content, show first 200 characters
        const preview = content.description || content.body || '';
        return preview.length > 200 ? preview.substring(0, 200) + '...' : preview;
    };

    const getContentIcon = () => {
        switch (content.type) {
            case 'video': return '🎥';
            case 'audio': return '🎵';
            case 'image': return '🖼️';
            default: return '📄';
        }
    };

    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(price);
    };

    if (content.access_level === 'free') {
        return (
            <div className="prose max-w-none">
                <div dangerouslySetInnerHTML={{ __html: content.body }} />
            </div>
        );
    }

    return (
        <div className="relative">
            {/* Preview Content */}
            <div className="prose max-w-none mb-6">
                <div className="text-gray-700">
                    {getPreviewContent()}
                </div>
            </div>

            {/* Paywall Overlay */}
            <div className="relative bg-gradient-to-t from-white via-white/90 to-transparent p-8 -mt-16 pt-16">
                <div className="text-center">
                    {/* Lock Icon */}
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-100 rounded-full mb-4">
                        <span className="text-2xl">🔒</span>
                    </div>

                    {/* Content Info */}
                    <div className="mb-6">
                        <div className="flex items-center justify-center space-x-2 text-sm text-gray-500 mb-2">
                            <span>{getContentIcon()}</span>
                            <span className="capitalize">{content.type}</span>
                            {content.access_level === 'ppv' && (
                                <>
                                    <span>•</span>
                                    <span className="font-medium">{formatPrice(content.price)}</span>
                                </>
                            )}
                        </div>
                        
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">
                            Premium Content Locked
                        </h3>
                        
                        <p className="text-gray-600 max-w-md mx-auto">
                            {content.access_level === 'ppv' 
                                ? `Purchase this ${content.type} for ${formatPrice(content.price)} to unlock full access`
                                : `Subscribe to ${content.creator.name} to access this premium content`
                            }
                        </p>
                    </div>

                    {/* Action Button */}
                    <button
                        onClick={() => onUnlock(content)}
                        className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 transition-colors duration-200"
                    >
                        <span className="mr-2">🔓</span>
                        {content.access_level === 'ppv' 
                            ? `Purchase for ${formatPrice(content.price)}`
                            : 'View Subscription Options'
                        }
                    </button>

                    {/* Creator Info */}
                    <div className="mt-6 pt-6 border-t border-gray-200">
                        <div className="flex items-center justify-center space-x-3">
                            {content.creator.avatar_url ? (
                                <img 
                                    src={content.creator.avatar_url} 
                                    alt={content.creator.name}
                                    className="w-10 h-10 rounded-full"
                                />
                            ) : (
                                <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                                    <span className="text-gray-600 font-medium">
                                        {content.creator.name.charAt(0)}
                                    </span>
                                </div>
                            )}
                            <div className="text-left">
                                <p className="font-medium text-gray-900">{content.creator.name}</p>
                                <p className="text-sm text-gray-500">@{content.creator.creator_handle}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}