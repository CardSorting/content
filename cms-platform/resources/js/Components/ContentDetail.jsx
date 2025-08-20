import { useState } from 'react';
import { Link } from '@inertiajs/react';

export default function ContentDetail({ content, canAccess, user }) {
    const [showPaywall, setShowPaywall] = useState(!canAccess);

    const getAccessLevelInfo = (accessLevel) => {
        const info = {
            free: { text: 'Free Content', icon: '🆓', color: 'text-green-600' },
            premium: { text: 'Premium Content', icon: '👑', color: 'text-purple-600' },
            ppv: { text: 'Pay-per-View', icon: '💳', color: 'text-blue-600' }
        };
        return info[accessLevel] || info.free;
    };

    const accessInfo = getAccessLevelInfo(content.access_level);
    const publishedDate = new Date(content.published_at).toLocaleDateString();

    const renderContent = () => {
        if (!canAccess && content.access_level !== 'free') {
            return (
                <div className="bg-gray-100 p-8 text-center rounded-lg">
                    <div className="text-6xl mb-4">🔒</div>
                    <h3 className="text-xl font-semibold mb-2">Content Locked</h3>
                    <p className="text-gray-600 mb-4">
                        {content.access_level === 'ppv' 
                            ? `Purchase this content for $${content.price}` 
                            : 'Subscribe to access premium content'
                        }
                    </p>
                    
                    {content.description && (
                        <div className="bg-white p-4 rounded mb-4">
                            <p className="text-sm text-gray-700">{content.description}</p>
                        </div>
                    )}

                    <div className="space-x-3">
                        {content.access_level === 'ppv' ? (
                            <button className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700">
                                Purchase for ${content.price}
                            </button>
                        ) : (
                            <Link
                                href="/subscriptions"
                                className="bg-purple-600 text-white px-6 py-2 rounded hover:bg-purple-700 inline-block"
                            >
                                View Subscription Plans
                            </Link>
                        )}
                        
                        {!user && (
                            <Link
                                href="/login"
                                className="bg-gray-600 text-white px-6 py-2 rounded hover:bg-gray-700 inline-block"
                            >
                                Login
                            </Link>
                        )}
                    </div>
                </div>
            );
        }

        return (
            <div className="prose max-w-none">
                {content.media_url && content.type === 'video' && (
                    <video controls className="w-full mb-6 rounded">
                        <source src={content.media_url} type="video/mp4" />
                        Your browser does not support the video tag.
                    </video>
                )}

                {content.media_url && content.type === 'audio' && (
                    <audio controls className="w-full mb-6">
                        <source src={content.media_url} type="audio/mpeg" />
                        Your browser does not support the audio tag.
                    </audio>
                )}

                {content.media_url && content.type === 'image' && (
                    <img 
                        src={content.media_url} 
                        alt={content.title}
                        className="w-full mb-6 rounded"
                    />
                )}

                {content.body && (
                    <div dangerouslySetInnerHTML={{ __html: content.body }} />
                )}
            </div>
        );
    };

    return (
        <article className="bg-white rounded-lg shadow-lg overflow-hidden">
            {content.thumbnail_url && (
                <img 
                    src={content.thumbnail_url} 
                    alt={content.title}
                    className="w-full h-64 object-cover"
                />
            )}

            <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                        <span className={`${accessInfo.color} font-medium`}>
                            {accessInfo.icon} {accessInfo.text}
                        </span>
                        {content.price && (
                            <span className="bg-gray-100 px-3 py-1 rounded-full text-sm font-medium">
                                ${content.price}
                            </span>
                        )}
                    </div>
                    <span className="text-gray-500 text-sm">{publishedDate}</span>
                </div>

                <h1 className="text-3xl font-bold mb-2">{content.title}</h1>
                
                <div className="flex items-center justify-between mb-6 text-sm text-gray-600">
                    <div className="flex items-center space-x-4">
                        <Link 
                            href={`/creator/${content.creator.creator_handle || content.creator.id}`}
                            className="flex items-center space-x-2 hover:text-indigo-600"
                        >
                            {content.creator.avatar_url ? (
                                <img 
                                    src={content.creator.avatar_url} 
                                    alt={content.creator.name}
                                    className="w-8 h-8 rounded-full"
                                />
                            ) : (
                                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                                    {content.creator.name.charAt(0).toUpperCase()}
                                </div>
                            )}
                            <span className="font-medium">{content.creator.name}</span>
                        </Link>
                        <span>•</span>
                        <span>{content.views || 0} views</span>
                        <span>•</span>
                        <span>{content.likes || 0} likes</span>
                    </div>
                </div>

                {content.description && (
                    <p className="text-gray-700 mb-6 text-lg leading-relaxed">
                        {content.description}
                    </p>
                )}

                <div className="border-t pt-6">
                    {renderContent()}
                </div>
            </div>
        </article>
    );
}