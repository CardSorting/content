import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import MediaLibrary from '@/Components/MediaLibrary';
import MediaUpload from '@/Components/MediaUpload';
import { PhotoIcon } from '@heroicons/react/24/outline';

export default function MediaIndex({ auth, mediaFiles, filters }) {
    const handleUpload = (mediaFile) => {
        // Refresh the page to show the new file
        window.location.reload();
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <PhotoIcon className="w-8 h-8 text-gray-700" />
                        <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                            Media Library
                        </h2>
                    </div>
                    <div className="text-sm text-gray-600">
                        {mediaFiles.total} {mediaFiles.total === 1 ? 'file' : 'files'}
                    </div>
                </div>
            }
        >
            <Head title="Media Library" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <div className="space-y-8">
                        {/* Upload Section */}
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                            <div className="p-6 border-b border-gray-200">
                                <h3 className="text-lg font-medium text-gray-900 mb-4">
                                    Upload Media Files
                                </h3>
                                <MediaUpload onUpload={handleUpload} />
                            </div>
                        </div>

                        {/* Media Library */}
                        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                            <div className="p-6">
                                <MediaLibrary 
                                    mediaFiles={mediaFiles} 
                                    filters={filters}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}