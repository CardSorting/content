import React, { useState, useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import { MagnifyingGlassIcon, FunnelIcon, PhotoIcon, VideoCameraIcon, MusicalNoteIcon, DocumentIcon, TrashIcon, EyeIcon } from '@heroicons/react/24/outline';
import { router } from '@inertiajs/react';

const MediaLibrary = ({ mediaFiles, filters, onFileSelect = null, selectable = false }) => {
    const { csrf_token } = usePage().props;
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [selectedType, setSelectedType] = useState(filters.type || '');
    const [selectedStatus, setSelectedStatus] = useState(filters.status || '');

    const fileTypes = [
        { value: '', label: 'All Types' },
        { value: 'image', label: 'Images' },
        { value: 'video', label: 'Videos' },
        { value: 'audio', label: 'Audio' },
        { value: 'document', label: 'Documents' },
    ];

    const statusOptions = [
        { value: '', label: 'All Status' },
        { value: 'pending', label: 'Pending' },
        { value: 'processing', label: 'Processing' },
        { value: 'completed', label: 'Completed' },
        { value: 'failed', label: 'Failed' },
    ];

    const getFileTypeIcon = (fileType, className = "w-6 h-6") => {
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
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusClasses[status] || statusClasses.pending}`}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
        );
    };

    const handleSearch = () => {
        router.get(route('media.index'), {
            search: searchTerm,
            type: selectedType,
            status: selectedStatus,
        }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleFilterChange = (key, value) => {
        const newFilters = { ...filters };
        if (value) {
            newFilters[key] = value;
        } else {
            delete newFilters[key];
        }

        router.get(route('media.index'), newFilters, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleFileClick = (file) => {
        if (selectable && onFileSelect) {
            onFileSelect(file);
        } else {
            router.get(route('media.show', file.id));
        }
    };

    const handleFileSelect = (file) => {
        if (!selectable) return;

        setSelectedFiles(prev => {
            const isSelected = prev.some(f => f.id === file.id);
            if (isSelected) {
                return prev.filter(f => f.id !== file.id);
            } else {
                return [...prev, file];
            }
        });
    };

    const handleDeleteFile = async (file) => {
        if (!confirm('Are you sure you want to delete this file?')) {
            return;
        }

        try {
            await fetch(route('media.destroy', file.id), {
                method: 'DELETE',
                headers: {
                    'X-CSRF-TOKEN': csrf_token,
                },
            });

            router.reload();
        } catch (error) {
            console.error('Failed to delete file:', error);
        }
    };

    return (
        <div className="space-y-6">
            {/* Search and Filters */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex flex-col sm:flex-row gap-4">
                    {/* Search */}
                    <div className="flex-1">
                        <div className="relative">
                            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search files..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>
                    </div>

                    {/* Type Filter */}
                    <div className="sm:w-40">
                        <select
                            value={selectedType}
                            onChange={(e) => {
                                setSelectedType(e.target.value);
                                handleFilterChange('type', e.target.value);
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            {fileTypes.map(type => (
                                <option key={type.value} value={type.value}>
                                    {type.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Status Filter */}
                    <div className="sm:w-40">
                        <select
                            value={selectedStatus}
                            onChange={(e) => {
                                setSelectedStatus(e.target.value);
                                handleFilterChange('status', e.target.value);
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            {statusOptions.map(status => (
                                <option key={status.value} value={status.value}>
                                    {status.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Search Button */}
                    <button
                        onClick={handleSearch}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    >
                        Search
                    </button>
                </div>
            </div>

            {/* Files Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {mediaFiles.data.map(file => (
                    <div
                        key={file.id}
                        className={`
                            relative bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer
                            ${selectable && selectedFiles.some(f => f.id === file.id) ? 'ring-2 ring-blue-500' : ''}
                        `}
                        onClick={() => handleFileClick(file)}
                    >
                        {/* Thumbnail */}
                        <div className="aspect-square bg-gray-100 flex items-center justify-center">
                            {file.thumbnail_url ? (
                                <img
                                    src={file.thumbnail_url}
                                    alt={file.original_filename}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                getFileTypeIcon(file.file_type, "w-12 h-12")
                            )}
                        </div>

                        {/* File Info */}
                        <div className="p-3">
                            <h3 className="text-sm font-medium text-gray-900 truncate" title={file.original_filename}>
                                {file.original_filename}
                            </h3>
                            <div className="mt-1 flex items-center justify-between text-xs text-gray-500">
                                <span>{file.file_size}</span>
                                <span>{file.created_at}</span>
                            </div>
                            
                            {/* Status and Dimensions */}
                            <div className="mt-2 flex items-center justify-between">
                                {getStatusBadge(file.upload_status)}
                                {file.dimensions && (
                                    <span className="text-xs text-gray-500">
                                        {file.dimensions.width} × {file.dimensions.height}
                                    </span>
                                )}
                                {file.duration && (
                                    <span className="text-xs text-gray-500">
                                        {file.duration}
                                    </span>
                                )}
                            </div>

                            {/* Content Association */}
                            {file.content && (
                                <div className="mt-2">
                                    <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                                        {file.content.title}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="absolute top-2 right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {selectable && (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleFileSelect(file);
                                    }}
                                    className={`
                                        p-1 rounded ${selectedFiles.some(f => f.id === file.id) 
                                            ? 'bg-blue-600 text-white' 
                                            : 'bg-white text-gray-700 hover:bg-gray-50'
                                        } shadow-sm border border-gray-300
                                    `}
                                >
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                </button>
                            )}
                            
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    router.get(route('media.show', file.id));
                                }}
                                className="p-1 bg-white text-gray-700 rounded hover:bg-gray-50 shadow-sm border border-gray-300"
                            >
                                <EyeIcon className="w-4 h-4" />
                            </button>
                            
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteFile(file);
                                }}
                                className="p-1 bg-white text-red-600 rounded hover:bg-red-50 shadow-sm border border-gray-300"
                            >
                                <TrashIcon className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Pagination */}
            {mediaFiles.links && mediaFiles.links.length > 3 && (
                <div className="flex justify-center space-x-1">
                    {mediaFiles.links.map((link, index) => (
                        <button
                            key={index}
                            onClick={() => link.url && router.get(link.url)}
                            disabled={!link.url}
                            className={`
                                px-3 py-2 text-sm rounded
                                ${link.active 
                                    ? 'bg-blue-600 text-white' 
                                    : link.url 
                                        ? 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300' 
                                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                }
                            `}
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    ))}
                </div>
            )}

            {/* Empty State */}
            {mediaFiles.data.length === 0 && (
                <div className="text-center py-12">
                    <PhotoIcon className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No media files found</h3>
                    <p className="text-gray-500">
                        {Object.keys(filters).length > 0 
                            ? 'Try adjusting your search or filters'
                            : 'Upload your first media file to get started'
                        }
                    </p>
                </div>
            )}
        </div>
    );
};

export default MediaLibrary;