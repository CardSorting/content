import { useState, useRef } from 'react';

export default function MediaUpload({ 
    type = 'image', 
    onFileSelect, 
    existingUrl = null,
    accept = null,
    maxSize = 50, // MB
    className = ''
}) {
    const [dragActive, setDragActive] = useState(false);
    const [preview, setPreview] = useState(existingUrl);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [error, setError] = useState('');
    const fileInputRef = useRef(null);

    const getAcceptTypes = () => {
        if (accept) return accept;
        
        const types = {
            image: 'image/*',
            video: 'video/*',
            audio: 'audio/*'
        };
        return types[type] || '*/*';
    };

    const getFileTypeIcon = (fileType) => {
        if (fileType?.startsWith('image/')) return '🖼️';
        if (fileType?.startsWith('video/')) return '🎥';
        if (fileType?.startsWith('audio/')) return '🎵';
        return '📁';
    };

    const validateFile = (file) => {
        const maxSizeBytes = maxSize * 1024 * 1024;
        
        if (file.size > maxSizeBytes) {
            return `File size must be less than ${maxSize}MB`;
        }

        const acceptTypes = getAcceptTypes();
        if (acceptTypes !== '*/*' && !acceptTypes.split(',').some(acceptType => {
            const cleanType = acceptType.trim();
            if (cleanType.includes('*')) {
                return file.type.startsWith(cleanType.replace('*', ''));
            }
            return file.type === cleanType;
        })) {
            return `File type ${file.type} is not supported`;
        }

        return null;
    };

    const handleFileSelect = (file) => {
        const validationError = validateFile(file);
        if (validationError) {
            setError(validationError);
            return;
        }

        setError('');
        setUploadProgress(0);
        
        // Create preview for images
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => setPreview(e.target.result);
            reader.readAsDataURL(file);
        } else {
            setPreview(null);
        }

        // Simulate upload progress (replace with actual upload logic)
        const interval = setInterval(() => {
            setUploadProgress(prev => {
                if (prev >= 100) {
                    clearInterval(interval);
                    return 100;
                }
                return prev + 10;
            });
        }, 100);

        onFileSelect?.(file);
    };

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDragIn = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(true);
    };

    const handleDragOut = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        const files = [...e.dataTransfer.files];
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    };

    const handleInputChange = (e) => {
        const files = [...e.target.files];
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    };

    const removeFile = () => {
        setPreview(null);
        setUploadProgress(0);
        setError('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        onFileSelect?.(null);
    };

    return (
        <div className={className}>
            {preview ? (
                <div className="relative">
                    {type === 'image' || preview.startsWith('data:image') ? (
                        <div className="relative inline-block">
                            <img 
                                src={preview} 
                                alt="Preview" 
                                className="max-w-xs max-h-48 rounded-lg border"
                            />
                            <button
                                type="button"
                                onClick={removeFile}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600"
                            >
                                ×
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border">
                            <div className="flex items-center space-x-3">
                                <span className="text-2xl">{getFileTypeIcon(type)}</span>
                                <div>
                                    <p className="text-sm font-medium">Media file selected</p>
                                    <p className="text-xs text-gray-500">Ready to upload</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={removeFile}
                                className="text-red-600 hover:text-red-800"
                            >
                                Remove
                            </button>
                        </div>
                    )}

                    {uploadProgress > 0 && uploadProgress < 100 && (
                        <div className="mt-2">
                            <div className="bg-gray-200 rounded-full h-2">
                                <div 
                                    className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                                    style={{ width: `${uploadProgress}%` }}
                                />
                            </div>
                            <p className="text-xs text-gray-500 mt-1">Uploading... {uploadProgress}%</p>
                        </div>
                    )}
                </div>
            ) : (
                <div
                    className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                        dragActive 
                            ? 'border-indigo-400 bg-indigo-50' 
                            : error 
                                ? 'border-red-300 bg-red-50'
                                : 'border-gray-300 hover:border-gray-400'
                    }`}
                    onDragEnter={handleDragIn}
                    onDragLeave={handleDragOut}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept={getAcceptTypes()}
                        onChange={handleInputChange}
                        className="hidden"
                    />
                    
                    <div className="space-y-2">
                        <div className="text-4xl">
                            {type === 'image' && '🖼️'}
                            {type === 'video' && '🎥'}
                            {type === 'audio' && '🎵'}
                            {!['image', 'video', 'audio'].includes(type) && '📁'}
                        </div>
                        
                        <div>
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="text-indigo-600 hover:text-indigo-800 font-medium"
                            >
                                Choose file
                            </button>
                            <span className="text-gray-500"> or drag and drop</span>
                        </div>
                        
                        <p className="text-xs text-gray-500">
                            {getAcceptTypes()} up to {maxSize}MB
                        </p>
                    </div>
                </div>
            )}

            {error && (
                <p className="mt-2 text-sm text-red-600">{error}</p>
            )}
        </div>
    );
}