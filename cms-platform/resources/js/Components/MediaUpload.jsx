import React, { useState, useRef } from 'react';
import { usePage } from '@inertiajs/react';
import { CloudArrowUpIcon, PhotoIcon, VideoCameraIcon, MusicalNoteIcon, DocumentIcon } from '@heroicons/react/24/outline';

const MediaUpload = ({ onUpload, onUploadProgress, contentId = null, className = '' }) => {
    const { csrf_token } = usePage().props;
    const [isDragging, setIsDragging] = useState(false);
    const [uploadingFiles, setUploadingFiles] = useState([]);
    const fileInputRef = useRef(null);

    const getFileTypeIcon = (fileType) => {
        switch (fileType) {
            case 'image':
                return <PhotoIcon className="w-8 h-8" />;
            case 'video':
                return <VideoCameraIcon className="w-8 h-8" />;
            case 'audio':
                return <MusicalNoteIcon className="w-8 h-8" />;
            case 'document':
                return <DocumentIcon className="w-8 h-8" />;
            default:
                return <CloudArrowUpIcon className="w-8 h-8" />;
        }
    };

    const getFileType = (file) => {
        const imageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
        const videoTypes = ['video/mp4', 'video/webm', 'video/ogg', 'video/avi', 'video/quicktime'];
        const audioTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/aac', 'audio/mp4', 'audio/flac'];
        const documentTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];

        if (imageTypes.includes(file.type)) return 'image';
        if (videoTypes.includes(file.type)) return 'video';
        if (audioTypes.includes(file.type)) return 'audio';
        if (documentTypes.includes(file.type)) return 'document';
        return 'unknown';
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        if (!e.currentTarget.contains(e.relatedTarget)) {
            setIsDragging(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const files = Array.from(e.dataTransfer.files);
        handleFiles(files);
    };

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files);
        handleFiles(files);
        // Reset the input
        e.target.value = '';
    };

    const handleFiles = (files) => {
        files.forEach(file => uploadFile(file));
    };

    const uploadFile = async (file) => {
        const fileId = Date.now() + Math.random();
        const fileInfo = {
            id: fileId,
            file,
            name: file.name,
            size: formatFileSize(file.size),
            type: getFileType(file),
            progress: 0,
            status: 'uploading',
            error: null
        };

        setUploadingFiles(prev => [...prev, fileInfo]);

        const formData = new FormData();
        formData.append('file', file);
        if (contentId) {
            formData.append('content_id', contentId);
        }

        try {
            const response = await fetch(route('media.upload'), {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': csrf_token,
                },
                body: formData,
            });

            const result = await response.json();

            if (result.success) {
                setUploadingFiles(prev => 
                    prev.map(f => f.id === fileId ? { ...f, status: 'completed', progress: 100 } : f)
                );
                
                if (onUpload) {
                    onUpload(result.media_file);
                }

                // Remove completed upload after delay
                setTimeout(() => {
                    setUploadingFiles(prev => prev.filter(f => f.id !== fileId));
                }, 3000);
            } else {
                throw new Error(result.message || 'Upload failed');
            }
        } catch (error) {
            setUploadingFiles(prev => 
                prev.map(f => f.id === fileId ? { ...f, status: 'error', error: error.message } : f)
            );
        }
    };

    const removeUploadingFile = (fileId) => {
        setUploadingFiles(prev => prev.filter(f => f.id !== fileId));
    };

    return (
        <div className={`space-y-4 ${className}`}>
            {/* Drop Zone */}
            <div
                className={`
                    relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
                    ${isDragging ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
                `}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileSelect}
                    accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt,.rtf,.odt"
                />
                
                <CloudArrowUpIcon className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                <p className="text-lg font-medium text-gray-900 mb-2">
                    {isDragging ? 'Drop files here' : 'Upload media files'}
                </p>
                <p className="text-sm text-gray-500 mb-4">
                    Drag and drop files here, or click to select
                </p>
                <p className="text-xs text-gray-400">
                    Supports: Images (10MB), Videos (500MB), Audio (50MB), Documents (25MB)
                </p>
            </div>

            {/* Uploading Files */}
            {uploadingFiles.length > 0 && (
                <div className="space-y-2">
                    <h4 className="text-sm font-medium text-gray-900">Uploading Files</h4>
                    {uploadingFiles.map(file => (
                        <div key={file.id} className="bg-gray-50 rounded-lg p-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3 flex-1 min-w-0">
                                    <div className="text-gray-400">
                                        {getFileTypeIcon(file.type)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-900 truncate">
                                            {file.name}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {file.size} • {file.type}
                                        </p>
                                    </div>
                                </div>
                                
                                <div className="flex items-center space-x-2">
                                    {file.status === 'uploading' && (
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                                    )}
                                    {file.status === 'completed' && (
                                        <div className="text-green-600">
                                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                    )}
                                    {file.status === 'error' && (
                                        <button
                                            onClick={() => removeUploadingFile(file.id)}
                                            className="text-red-600 hover:text-red-800"
                                        >
                                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                            </svg>
                                        </button>
                                    )}
                                </div>
                            </div>
                            
                            {file.error && (
                                <p className="mt-2 text-xs text-red-600">{file.error}</p>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MediaUpload;