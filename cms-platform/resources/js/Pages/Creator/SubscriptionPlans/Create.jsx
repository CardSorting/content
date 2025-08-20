import { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';

export default function Create({ auth }) {
    const [features, setFeatures] = useState(['']);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        description: '',
        price: '',
        billing_cycle: 'monthly',
        features: [''],
        trial_days: 0,
    });

    const addFeature = () => {
        const newFeatures = [...features, ''];
        setFeatures(newFeatures);
        setData('features', newFeatures);
    };

    const removeFeature = (index) => {
        if (features.length <= 1) return;
        const newFeatures = features.filter((_, i) => i !== index);
        setFeatures(newFeatures);
        setData('features', newFeatures);
    };

    const updateFeature = (index, value) => {
        const newFeatures = [...features];
        newFeatures[index] = value;
        setFeatures(newFeatures);
        setData('features', newFeatures);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const submitData = {
            ...data,
            features: features.filter(feature => feature.trim() !== '')
        };
        post(route('creator.subscription-plans.store'), {
            data: submitData,
            onSuccess: () => reset()
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                    Create Subscription Plan
                </h2>
            }
        >
            <Head title="Create Subscription Plan" />

            <div className="py-12">
                <div className="max-w-2xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                {/* Plan Name */}
                                <div>
                                    <InputLabel htmlFor="name" value="Plan Name" />
                                    <TextInput
                                        id="name"
                                        type="text"
                                        className="mt-1 block w-full"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        placeholder="e.g., Premium Access"
                                        required
                                    />
                                    <InputError message={errors.name} className="mt-2" />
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
                                        placeholder="Describe what subscribers will get..."
                                    />
                                    <InputError message={errors.description} className="mt-2" />
                                </div>

                                {/* Price and Billing Cycle */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <InputLabel htmlFor="price" value="Price (USD)" />
                                        <TextInput
                                            id="price"
                                            type="number"
                                            step="0.01"
                                            min="0.50"
                                            className="mt-1 block w-full"
                                            value={data.price}
                                            onChange={(e) => setData('price', e.target.value)}
                                            placeholder="9.99"
                                            required
                                        />
                                        <InputError message={errors.price} className="mt-2" />
                                    </div>

                                    <div>
                                        <InputLabel htmlFor="billing_cycle" value="Billing Cycle" />
                                        <select
                                            id="billing_cycle"
                                            className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                            value={data.billing_cycle}
                                            onChange={(e) => setData('billing_cycle', e.target.value)}
                                        >
                                            <option value="monthly">Monthly</option>
                                            <option value="yearly">Yearly</option>
                                        </select>
                                        <InputError message={errors.billing_cycle} className="mt-2" />
                                    </div>
                                </div>

                                {/* Trial Days */}
                                <div>
                                    <InputLabel htmlFor="trial_days" value="Free Trial Days (Optional)" />
                                    <TextInput
                                        id="trial_days"
                                        type="number"
                                        min="0"
                                        max="365"
                                        className="mt-1 block w-full"
                                        value={data.trial_days}
                                        onChange={(e) => setData('trial_days', parseInt(e.target.value) || 0)}
                                        placeholder="0"
                                    />
                                    <p className="mt-1 text-sm text-gray-500">
                                        Number of days subscribers can try your plan for free
                                    </p>
                                    <InputError message={errors.trial_days} className="mt-2" />
                                </div>

                                {/* Features */}
                                <div>
                                    <InputLabel value="Plan Features" />
                                    <div className="mt-2 space-y-2">
                                        {features.map((feature, index) => (
                                            <div key={index} className="flex items-center space-x-2">
                                                <TextInput
                                                    type="text"
                                                    className="flex-1"
                                                    value={feature}
                                                    onChange={(e) => updateFeature(index, e.target.value)}
                                                    placeholder="e.g., Access to all premium content"
                                                />
                                                {features.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeFeature(index)}
                                                        className="text-red-600 hover:text-red-800"
                                                    >
                                                        Remove
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                        <button
                                            type="button"
                                            onClick={addFeature}
                                            className="text-indigo-600 hover:text-indigo-800 text-sm font-medium"
                                        >
                                            + Add Feature
                                        </button>
                                    </div>
                                    <InputError message={errors.features} className="mt-2" />
                                </div>

                                {/* Stripe Integration Notice */}
                                <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                                    <div className="flex">
                                        <div className="flex-shrink-0">
                                            <span className="text-blue-400 text-xl">ℹ️</span>
                                        </div>
                                        <div className="ml-3">
                                            <h3 className="text-sm font-medium text-blue-800">
                                                Stripe Integration
                                            </h3>
                                            <div className="mt-2 text-sm text-blue-700">
                                                <p>
                                                    This will create a product and price in your Stripe account. 
                                                    Make sure your Stripe keys are configured correctly.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-end space-x-4">
                                    <button
                                        type="button"
                                        onClick={() => window.history.back()}
                                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                                    >
                                        Cancel
                                    </button>
                                    <PrimaryButton disabled={processing}>
                                        {processing ? 'Creating...' : 'Create Subscription Plan'}
                                    </PrimaryButton>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}