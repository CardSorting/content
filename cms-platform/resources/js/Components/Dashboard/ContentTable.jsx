import { Link } from '@inertiajs/react';
import { AccessLevelBadge, ContentTypeBadge } from '../ContentMetadata';

export default function ContentTable({ content, onEdit, onDelete, onTogglePublish }) {
    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const getStatusBadge = (published, publishedAt) => {
        if (published && publishedAt) {
            return (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Published
                </span>
            );
        }
        return (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                Draft
            </span>
        );
    };

    if (!content || content.length === 0) {
        return (
            <div className="bg-white rounded-lg shadow">
                <div className="p-6 text-center">
                    <div className="text-4xl mb-4">📝</div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No content yet</h3>
                    <p className="text-gray-600 mb-4">Start creating content to build your audience</p>
                    <Link
                        href="/content/create"
                        className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                    >
                        Create Your First Content
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-medium text-gray-900">Your Content</h2>
                    <Link
                        href="/content/create"
                        className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                    >
                        + New Content
                    </Link>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Content
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Type & Access
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Status
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Performance
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Date
                            </th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {content.map((item) => (
                            <tr key={item.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-start space-x-3">
                                        {item.thumbnail_url ? (
                                            <img 
                                                src={item.thumbnail_url} 
                                                alt={item.title}
                                                className="w-12 h-12 rounded object-cover"
                                            />
                                        ) : (
                                            <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                                                <span className="text-lg">
                                                    {item.type === 'video' && '🎥'}
                                                    {item.type === 'audio' && '🎵'}
                                                    {item.type === 'image' && '🖼️'}
                                                    {item.type === 'article' && '📄'}
                                                </span>
                                            </div>
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <Link 
                                                href={`/content/${item.id}`}
                                                className="text-sm font-medium text-gray-900 hover:text-indigo-600 line-clamp-2"
                                            >
                                                {item.title}
                                            </Link>
                                            {item.description && (
                                                <p className="text-sm text-gray-500 line-clamp-2 mt-1">
                                                    {item.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="space-y-2">
                                        <ContentTypeBadge type={item.type} />
                                        <AccessLevelBadge 
                                            accessLevel={item.access_level} 
                                            price={item.price}
                                        />
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    {getStatusBadge(item.published, item.published_at)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                    <div className="space-y-1">
                                        <div className="flex items-center text-xs text-gray-500">
                                            <span>👁️ {item.views || 0}</span>
                                        </div>
                                        <div className="flex items-center text-xs text-gray-500">
                                            <span>❤️ {item.likes || 0}</span>
                                        </div>
                                        <div className="flex items-center text-xs text-gray-500">
                                            <span>💰 {item.purchases_count || 0}</span>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {item.published_at ? (
                                        <div>
                                            <div className="font-medium">Published</div>
                                            <div>{formatDate(item.published_at)}</div>
                                        </div>
                                    ) : (
                                        <div>
                                            <div className="font-medium">Created</div>
                                            <div>{formatDate(item.created_at)}</div>
                                        </div>
                                    )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <div className="flex items-center justify-end space-x-2">
                                        <Link
                                            href={`/content/${item.id}`}
                                            className="text-indigo-600 hover:text-indigo-900"
                                        >
                                            View
                                        </Link>
                                        <Link
                                            href={`/content/${item.id}/edit`}
                                            className="text-indigo-600 hover:text-indigo-900"
                                        >
                                            Edit
                                        </Link>
                                        <button
                                            onClick={() => onTogglePublish?.(item)}
                                            className="text-yellow-600 hover:text-yellow-900"
                                        >
                                            {item.published ? 'Unpublish' : 'Publish'}
                                        </button>
                                        <button
                                            onClick={() => onDelete?.(item)}
                                            className="text-red-600 hover:text-red-900"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}