import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import RichTextEditor from './RichTextEditor';
import MediaUpload from './MediaUpload';

export default function ContentForm({ content = null, onSubmit }) {
    const isEditing = !!content;
    
    const { data, setData, post, put, processing, errors, reset } = useForm({
        title: content?.title || '',
        description: content?.description || '',
        body: content?.body || '',
        type: content?.type || 'article',
        access_level: content?.access_level || 'free',
        price: content?.price || '',
        published: content?.published || false,
        media_file: null,
        thumbnail_file: null
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        
        if (isEditing) {
            put(route('content.update', content.id), {
                onSuccess: () => onSubmit?.()
            });
        } else {
            post(route('content.store'), {
                onSuccess: () => {
                    reset();
                    onSubmit?.();
                }
            });
        }
    };

    const handleAccessLevelChange = (accessLevel) => {
        setData('access_level', accessLevel);
        if (accessLevel !== 'ppv') {
            setData('price', '');
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div>
                <InputLabel htmlFor="title" value="Title" />
                <TextInput
                    id="title"
                    type="text"
                    className="mt-1 block w-full"
                    value={data.title}
                    onChange={(e) => setData('title', e.target.value)}
                    placeholder="Enter content title..."
                    required
                />
                <InputError message={errors.title} className="mt-2" />
            </div>

            {/* Description */}
            <div>
                <InputLabel htmlFor="description" value="Description" />
                <textarea
                    id="description"
                    className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                    rows={3}
                    value={data.description}
                    onChange={(e) => setData('description', e.target.value)}
                    placeholder="Brief description of your content..."
                />
                <InputError message={errors.description} className="mt-2" />
            </div>

            {/* Content Type */}
            <div>
                <InputLabel value="Content Type" />
                <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                        { value: 'article', label: 'Article', icon: '📄' },
                        { value: 'video', label: 'Video', icon: '🎥' },
                        { value: 'image', label: 'Image', icon: '🖼️' },
                        { value: 'audio', label: 'Audio', icon: '🎵' }
                    ].map((type) => (
                        <label
                            key={type.value}
                            className={`relative flex cursor-pointer rounded-lg border p-4 focus:outline-none ${
                                data.type === type.value
                                    ? 'border-indigo-600 ring-2 ring-indigo-600'
                                    : 'border-gray-300'
                            }`}
                        >
                            <input
                                type="radio"
                                className="sr-only"
                                value={type.value}
                                checked={data.type === type.value}
                                onChange={(e) => setData('type', e.target.value)}
                            />
                            <span className="flex flex-1 flex-col">
                                <span className="block text-2xl mb-2">{type.icon}</span>
                                <span className="block text-sm font-medium text-gray-900">
                                    {type.label}
                                </span>
                            </span>
                        </label>
                    ))}
                </div>
                <InputError message={errors.type} className="mt-2" />
            </div>

            {/* Media Upload */}
            {data.type !== 'article' && (
                <div>
                    <InputLabel value="Media File" />
                    <MediaUpload
                        type={data.type}
                        onFileSelect={(file) => setData('media_file', file)}
                        existingUrl={content?.media_url}
                        className="mt-2"
                    />
                    <InputError message={errors.media_file} className="mt-2" />
                </div>
            )}

            {/* Thumbnail Upload */}
            <div>
                <InputLabel value="Thumbnail (Optional)" />
                <MediaUpload
                    type="image"
                    onFileSelect={(file) => setData('thumbnail_file', file)}
                    existingUrl={content?.thumbnail_url}
                    className="mt-2"
                    accept="image/*"
                />
                <InputError message={errors.thumbnail_file} className="mt-2" />
            </div>

            {/* Content Body */}
            {data.type === 'article' && (
                <div>
                    <InputLabel value="Content" />
                    <div className="mt-2">
                        <RichTextEditor
                            value={data.body}
                            onChange={(value) => setData('body', value)}
                            placeholder="Write your content here..."
                        />
                    </div>
                    <InputError message={errors.body} className="mt-2" />
                </div>
            )}

            {/* Access Level */}
            <div>
                <InputLabel value="Access Level" />
                <div className="mt-2 space-y-3">
                    {[
                        { 
                            value: 'free', 
                            label: 'Free', 
                            description: 'Anyone can access this content',
                            icon: '🆓'
                        },
                        { 
                            value: 'premium', 
                            label: 'Premium', 
                            description: 'Only subscribers can access',
                            icon: '👑'
                        },
                        { 
                            value: 'ppv', 
                            label: 'Pay-per-View', 
                            description: 'Users pay once to access',
                            icon: '💳'
                        }
                    ].map((level) => (
                        <label
                            key={level.value}
                            className={`relative flex cursor-pointer rounded-lg border p-4 focus:outline-none ${
                                data.access_level === level.value
                                    ? 'border-indigo-600 ring-2 ring-indigo-600'
                                    : 'border-gray-300'
                            }`}
                        >
                            <input
                                type="radio"
                                className="sr-only"
                                value={level.value}
                                checked={data.access_level === level.value}
                                onChange={(e) => handleAccessLevelChange(e.target.value)}
                            />
                            <span className="flex flex-1">
                                <span className="text-2xl mr-3">{level.icon}</span>
                                <span className="flex flex-1 flex-col">
                                    <span className="block text-sm font-medium text-gray-900">
                                        {level.label}
                                    </span>
                                    <span className="block text-sm text-gray-500">
                                        {level.description}
                                    </span>
                                </span>
                            </span>
                        </label>
                    ))}
                </div>
                <InputError message={errors.access_level} className="mt-2" />
            </div>

            {/* Price (for PPV) */}
            {data.access_level === 'ppv' && (
                <div>
                    <InputLabel htmlFor="price" value="Price ($)" />
                    <TextInput
                        id="price"
                        type="number"
                        step="0.01"
                        min="0.01"
                        className="mt-1 block w-full"
                        value={data.price}
                        onChange={(e) => setData('price', e.target.value)}
                        placeholder="9.99"
                        required
                    />
                    <InputError message={errors.price} className="mt-2" />
                </div>
            )}

            {/* Publishing Options */}
            <div className="border-t pt-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-medium">Publishing</h3>
                        <p className="text-sm text-gray-500">
                            Choose whether to publish immediately or save as draft
                        </p>
                    </div>
                    
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={data.published}
                            onChange={(e) => setData('published', e.target.checked)}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                        <span className="ml-3 text-sm font-medium text-gray-900">
                            {data.published ? 'Published' : 'Draft'}
                        </span>
                    </label>
                </div>
            </div>

            {/* Submit Button */}
            <div className="flex items-center justify-end pt-6 border-t">
                <PrimaryButton disabled={processing}>
                    {processing ? 'Saving...' : (isEditing ? 'Update Content' : 'Create Content')}
                </PrimaryButton>
            </div>
        </form>
    );
}