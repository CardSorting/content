import { Link } from '@inertiajs/react';

export function AccessLevelBadge({ accessLevel, price }) {
    const badges = {
        free: { text: 'Free', class: 'bg-green-100 text-green-800 border-green-200' },
        premium: { text: 'Premium', class: 'bg-purple-100 text-purple-800 border-purple-200' },
        ppv: { text: 'Pay-per-view', class: 'bg-blue-100 text-blue-800 border-blue-200' }
    };
    
    const badge = badges[accessLevel] || badges.free;
    
    return (
        <div className="flex items-center space-x-2">
            <span className={`px-3 py-1 rounded-full text-sm font-medium border ${badge.class}`}>
                {badge.text}
            </span>
            {price && (
                <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm font-medium">
                    ${price}
                </span>
            )}
        </div>
    );
}

export function ContentTypeBadge({ type }) {
    const types = {
        article: { icon: '📄', text: 'Article', class: 'bg-gray-100 text-gray-800' },
        video: { icon: '🎥', text: 'Video', class: 'bg-red-100 text-red-800' },
        image: { icon: '🖼️', text: 'Image', class: 'bg-yellow-100 text-yellow-800' },
        audio: { icon: '🎵', text: 'Audio', class: 'bg-green-100 text-green-800' }
    };
    
    const typeInfo = types[type] || types.article;
    
    return (
        <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${typeInfo.class}`}>
            <span className="mr-1">{typeInfo.icon}</span>
            {typeInfo.text}
        </span>
    );
}

export function CreatorInfo({ creator, showBio = false, size = 'md' }) {
    const sizeClasses = {
        sm: 'w-6 h-6 text-sm',
        md: 'w-10 h-10 text-base',
        lg: 'w-16 h-16 text-lg'
    };
    
    const avatarSize = sizeClasses[size] || sizeClasses.md;
    
    return (
        <div className="flex items-start space-x-3">
            <Link 
                href={`/creator/${creator.creator_handle || creator.id}`}
                className="flex-shrink-0"
            >
                {creator.avatar_url ? (
                    <img 
                        src={creator.avatar_url} 
                        alt={creator.name}
                        className={`${avatarSize} rounded-full object-cover hover:ring-2 hover:ring-indigo-500 transition-all`}
                    />
                ) : (
                    <div className={`${avatarSize} bg-indigo-100 rounded-full flex items-center justify-center hover:bg-indigo-200 transition-colors`}>
                        <span className="font-semibold text-indigo-600">
                            {creator.name.charAt(0).toUpperCase()}
                        </span>
                    </div>
                )}
            </Link>
            
            <div className="min-w-0 flex-1">
                <Link 
                    href={`/creator/${creator.creator_handle || creator.id}`}
                    className="font-medium text-gray-900 hover:text-indigo-600 transition-colors"
                >
                    {creator.name}
                </Link>
                
                {creator.creator_handle && (
                    <div className="text-sm text-gray-500">
                        @{creator.creator_handle}
                    </div>
                )}
                
                {showBio && creator.bio && (
                    <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                        {creator.bio}
                    </p>
                )}
            </div>
        </div>
    );
}

export function ContentStats({ views, likes, publishedAt, showDetailed = true }) {
    const formatNumber = (num) => {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num?.toString() || '0';
    };
    
    const formatDate = (date) => {
        const now = new Date();
        const published = new Date(date);
        const diffTime = Math.abs(now - published);
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
        if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
        return published.toLocaleDateString();
    };
    
    return (
        <div className="flex items-center space-x-4 text-sm text-gray-500">
            <div className="flex items-center space-x-1">
                <span>👁️</span>
                <span>{formatNumber(views)} views</span>
            </div>
            
            <span>•</span>
            
            <div className="flex items-center space-x-1">
                <span>❤️</span>
                <span>{formatNumber(likes)} likes</span>
            </div>
            
            {showDetailed && publishedAt && (
                <>
                    <span>•</span>
                    <span>{formatDate(publishedAt)}</span>
                </>
            )}
        </div>
    );
}

export function TagList({ tags, maxDisplay = 5 }) {
    if (!tags || !tags.length) return null;
    
    const displayTags = tags.slice(0, maxDisplay);
    const remainingCount = Math.max(0, tags.length - maxDisplay);
    
    return (
        <div className="flex items-center flex-wrap gap-2">
            {displayTags.map((tag, index) => (
                <Link
                    key={index}
                    href={`/content?tag=${encodeURIComponent(tag)}`}
                    className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full hover:bg-gray-200 transition-colors"
                >
                    #{tag}
                </Link>
            ))}
            
            {remainingCount > 0 && (
                <span className="px-2 py-1 bg-gray-50 text-gray-500 text-xs rounded-full">
                    +{remainingCount} more
                </span>
            )}
        </div>
    );
}

export function ContentActions({ content, user, onLike, onShare, onReport }) {
    const canEdit = user && (user.id === content.creator_id || user.role === 'admin');
    
    return (
        <div className="flex items-center justify-between border-t pt-4">
            <div className="flex items-center space-x-4">
                <button 
                    onClick={() => onLike?.(content.id)}
                    className="flex items-center space-x-1 text-gray-500 hover:text-red-500 transition-colors"
                >
                    <span>❤️</span>
                    <span className="text-sm">{content.likes || 0}</span>
                </button>
                
                <button 
                    onClick={() => onShare?.(content)}
                    className="flex items-center space-x-1 text-gray-500 hover:text-blue-500 transition-colors"
                >
                    <span>🔗</span>
                    <span className="text-sm">Share</span>
                </button>
                
                <button 
                    onClick={() => onReport?.(content.id)}
                    className="text-gray-400 hover:text-gray-600 transition-colors text-sm"
                >
                    Report
                </button>
            </div>
            
            {canEdit && (
                <div className="flex items-center space-x-2">
                    <Link
                        href={`/content/${content.id}/edit`}
                        className="text-indigo-600 hover:text-indigo-700 text-sm font-medium"
                    >
                        Edit
                    </Link>
                </div>
            )}
        </div>
    );
}