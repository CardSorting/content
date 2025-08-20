import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { 
    PhotoIcon, 
    VideoCameraIcon, 
    MusicalNoteIcon, 
    DocumentIcon, 
    ArrowLeftIcon,
    PencilIcon,
    TrashIcon,
    EyeIcon,
    EyeSlashIcon,
    LinkIcon
} from '@heroicons/react/24/outline';

export default function MediaShow({ auth, mediaFile }) {
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({
        filename: mediaFile.filename,
        is_public: mediaFile.is_public,
        content_id: mediaFile.content?.id || '',
    });

    const getFileTypeIcon = (fileType, className = "w-8 h-8") => {
        switch (fileType) {
            case 'image':
                return <PhotoIcon className={`${className} text-blue-500`} />;
            case 'video':
                return <VideoCameraIcon className={`${className} text-purple-500`} />;
            case 'audio':
                return <MusicalNoteIcon className={`${className} text-green-500`} />;
            case 'document':
                return <DocumentIcon className={`${className} text-red-500`} />;
            default:
                return <DocumentIcon className={`${className} text-gray-500`} />;
        }
    };

    const getStatusBadge = (status) => {
        const statusClasses = {
            pending: 'bg-yellow-100 text-yellow-800',
            processing: 'bg-blue-100 text-blue-800',
            completed: 'bg-green-100 text-green-800',
            failed: 'bg-red-100 text-red-800',
        };

        return (
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusClasses[status] || statusClasses.pending}`}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
        );
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        
        try {
            const response = await fetch(route('media.update', mediaFile.id), {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                },
                body: JSON.stringify(editForm),
            });

            if (response.ok) {
                router.reload();
                setIsEditing(false);
            }
        } catch (error) {
            console.error('Failed to update file:', error);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this file? This action cannot be undone.')) {
            return;
        }

        try {
            await fetch(route('media.destroy', mediaFile.id), {
                method: 'DELETE',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                },
            });

            router.get(route('media.index'));
        } catch (error) {
            console.error('Failed to delete file:', error);
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        // You could add a toast notification here
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <button
                            onClick={() => router.get(route('media.index'))}
                            className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
                        >
                            <ArrowLeftIcon className="w-5 h-5" />
                        </button>
                        {getFileTypeIcon(mediaFile.file_type)}
                        <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                            {mediaFile.original_filename}
                        </h2>
                    </div>
                    <div className="flex items-center space-x-2">
                        {mediaFile.is_public ? (
                            <EyeIcon className="w-5 h-5 text-green-600" title="Public" />
                        ) : (
                            <EyeSlashIcon className="w-5 h-5 text-gray-400" title="Private" />
                        )}
                        {getStatusBadge(mediaFile.upload_status)}
                    </div>
                </div>
            }
        >
            <Head title={`Media - ${mediaFile.original_filename}`} />

            <div className="py-12">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Preview */}
                        <div className="lg:col-span-2">
                            <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                                <div className="p-6">
                                    <h3 className="text-lg font-medium text-gray-900 mb-4">Preview</h3>
                                    
                                    <div className="bg-gray-100 rounded-lg aspect-video flex items-center justify-center">
                                        {mediaFile.file_type === 'image' && mediaFile.public_url && (
                                            <img
                                                src={mediaFile.public_url}
                                                alt={mediaFile.original_filename}
                                                className="max-w-full max-h-full object-contain rounded-lg"
                                            />
                                        )}
                                        
                                        {mediaFile.file_type === 'video' && mediaFile.public_url && (
                                            <video
                                                controls
                                                className="max-w-full max-h-full rounded-lg"
                                            >
                                                <source src={mediaFile.public_url} type={mediaFile.mime_type} />
                                                Your browser does not support the video tag.
                                            </video>
                                        )}
                                        
                                        {mediaFile.file_type === 'audio' && mediaFile.public_url && (
                                            <audio controls className="w-full">
                                                <source src={mediaFile.public_url} type={mediaFile.mime_type} />
                                                Your browser does not support the audio tag.
                                            </audio>
                                        )}
                                        
                                        {(mediaFile.file_type === 'document' || !mediaFile.public_url) && (
                                            <div className="text-center">
                                                {getFileTypeIcon(mediaFile.file_type, "w-16 h-16")}
                                                <p className="mt-2 text-sm text-gray-500">
                                                    {mediaFile.file_type === 'document' ? 'Document preview not available' : 'Preview not available'}
                                                </p>
                                                {mediaFile.public_url && (
                                                    <a
                                                        href={mediaFile.public_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="mt-2 inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                                                    >
                                                        Download File
                                                    </a>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Error Display */}
                                    {mediaFile.upload_status === 'failed' && mediaFile.processing_error && (
                                        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                                            <h4 className="text-sm font-medium text-red-800 mb-2">Processing Error</h4>
                                            <p className="text-sm text-red-700">{mediaFile.processing_error}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Details Panel */}
                        <div className="space-y-6">
                            {/* File Information */}
                            <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                                <div className="p-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-lg font-medium text-gray-900">File Details</h3>
                                        <div className="flex space-x-2">
                                            <button
                                                onClick={() => setIsEditing(!isEditing)}
                                                className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
                                            >
                                                <PencilIcon className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={handleDelete}
                                                className="p-2 text-red-600 hover:text-red-800 rounded-lg hover:bg-red-100"
                                            >
                                                <TrashIcon className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>

                                    {isEditing ? (
                                        <form onSubmit={handleUpdate} className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                                    Filename
                                                </label>
                                                <input
                                                    type="text"
                                                    value={editForm.filename}
                                                    onChange={(e) => setEditForm(prev => ({ ...prev, filename: e.target.value }))}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                                />
                                            </div>
                                            
                                            <div className="flex items-center">
                                                <input
                                                    type="checkbox"
                                                    id="is_public"
                                                    checked={editForm.is_public}
                                                    onChange={(e) => setEditForm(prev => ({ ...prev, is_public: e.target.checked }))}
                                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                                />
                                                <label htmlFor="is_public" className="ml-2 block text-sm text-gray-900">
                                                    Make file public
                                                </label>
                                            </div>
                                            
                                            <div className="flex space-x-2">
                                                <button
                                                    type="submit"
                                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                                                >
                                                    Save
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setIsEditing(false)}
                                                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </form>
                                    ) : (
                                        <div className="space-y-3">
                                            <div>
                                                <dt className="text-sm font-medium text-gray-500">Original Name</dt>
                                                <dd className="text-sm text-gray-900">{mediaFile.original_filename}</dd>
                                            </div>
                                            
                                            <div>
                                                <dt className="text-sm font-medium text-gray-500">File Type</dt>
                                                <dd className="text-sm text-gray-900 capitalize">{mediaFile.file_type}</dd>
                                            </div>
                                            
                                            <div>
                                                <dt className="text-sm font-medium text-gray-500">File Size</dt>
                                                <dd className="text-sm text-gray-900">{mediaFile.file_size}</dd>
                                            </div>
                                            
                                            {mediaFile.dimensions && (
                                                <div>
                                                    <dt className="text-sm font-medium text-gray-500">Dimensions</dt>
                                                    <dd className="text-sm text-gray-900">
                                                        {mediaFile.dimensions.width} × {mediaFile.dimensions.height}
                                                    </dd>
                                                </div>
                                            )}
                                            
                                            {mediaFile.duration && (
                                                <div>
                                                    <dt className="text-sm font-medium text-gray-500">Duration</dt>
                                                    <dd className="text-sm text-gray-900">{mediaFile.duration}</dd>
                                                </div>
                                            )}
                                            
                                            <div>
                                                <dt className="text-sm font-medium text-gray-500">Uploaded</dt>
                                                <dd className="text-sm text-gray-900">{mediaFile.created_at}</dd>
                                            </div>
                                            
                                            {mediaFile.processed_at && (
                                                <div>
                                                    <dt className="text-sm font-medium text-gray-500">Processed</dt>
                                                    <dd className="text-sm text-gray-900">{mediaFile.processed_at}</dd>
                                                </div>
                                            )}
                                            
                                            <div>
                                                <dt className="text-sm font-medium text-gray-500">Visibility</dt>
                                                <dd className="text-sm text-gray-900">
                                                    {mediaFile.is_public ? 'Public' : 'Private'}
                                                </dd>
                                            </div>

                                            {mediaFile.content && (
                                                <div>
                                                    <dt className="text-sm font-medium text-gray-500">Associated Content</dt>
                                                    <dd className="text-sm text-blue-600">
                                                        <a href={route('content.show', mediaFile.content.id)} className="hover:underline">
                                                            {mediaFile.content.title}
                                                        </a>
                                                    </dd>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* URLs */}
                            {mediaFile.public_url && (
                                <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                                    <div className="p-6">
                                        <h3 className="text-lg font-medium text-gray-900 mb-4">File URLs</h3>
                                        
                                        <div className="space-y-3">
                                            <div>
                                                <dt className="text-sm font-medium text-gray-500 mb-1">File URL</dt>
                                                <div className="flex items-center space-x-2">
                                                    <input
                                                        type="text"
                                                        value={mediaFile.public_url}
                                                        readOnly
                                                        className="flex-1 px-3 py-2 text-sm bg-gray-50 border border-gray-300 rounded-lg"
                                                    />
                                                    <button
                                                        onClick={() => copyToClipboard(mediaFile.public_url)}
                                                        className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
                                                        title="Copy to clipboard"
                                                    >
                                                        <LinkIcon className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                            
                                            {mediaFile.thumbnail_url && (
                                                <div>
                                                    <dt className="text-sm font-medium text-gray-500 mb-1">Thumbnail URL</dt>
                                                    <div className="flex items-center space-x-2">
                                                        <input
                                                            type="text"
                                                            value={mediaFile.thumbnail_url}
                                                            readOnly
                                                            className="flex-1 px-3 py-2 text-sm bg-gray-50 border border-gray-300 rounded-lg"
                                                        />
                                                        <button
                                                            onClick={() => copyToClipboard(mediaFile.thumbnail_url)}
                                                            className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
                                                            title="Copy to clipboard"
                                                        >
                                                            <LinkIcon className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Metadata */}
                            {mediaFile.metadata && Object.keys(mediaFile.metadata).length > 0 && (
                                <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                                    <div className="p-6">
                                        <h3 className="text-lg font-medium text-gray-900 mb-4">Metadata</h3>
                                        <div className="space-y-2">
                                            {Object.entries(mediaFile.metadata).map(([key, value]) => (
                                                <div key={key} className="flex justify-between text-sm">
                                                    <span className="text-gray-500 capitalize">{key.replace('_', ' ')}</span>
                                                    <span className="text-gray-900">{String(value)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}