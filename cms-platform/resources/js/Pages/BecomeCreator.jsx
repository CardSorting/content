import { Head, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';

export default function BecomeCreator({ auth }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        creator_handle: '',
        bio: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('creator.register'), {
            onSuccess: () => reset()
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                    Become a Creator
                </h2>
            }
        >
            <Head title="Become a Creator" />

            <div className="py-12">
                <div className="max-w-2xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6">
                            <div className="mb-6">
                                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                                    Start Your Creator Journey
                                </h1>
                                <p className="text-gray-600">
                                    Join our platform as a content creator and start monetizing your expertise.
                                </p>
                            </div>

                            {/* Benefits Section */}
                            <div className="mb-8 bg-gradient-to-r from-indigo-50 to-purple-50 p-6 rounded-lg">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4">Why become a creator?</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="flex items-start space-x-3">
                                        <span className="text-2xl">💰</span>
                                        <div>
                                            <h4 className="font-medium">Multiple Revenue Streams</h4>
                                            <p className="text-sm text-gray-600">PPV content, subscriptions, and more</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start space-x-3">
                                        <span className="text-2xl">📊</span>
                                        <div>
                                            <h4 className="font-medium">Detailed Analytics</h4>
                                            <p className="text-sm text-gray-600">Track your audience and performance</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start space-x-3">
                                        <span className="text-2xl">🎯</span>
                                        <div>
                                            <h4 className="font-medium">Built-in Audience</h4>
                                            <p className="text-sm text-gray-600">Reach engaged users ready to pay</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start space-x-3">
                                        <span className="text-2xl">🛠️</span>
                                        <div>
                                            <h4 className="font-medium">Creator Tools</h4>
                                            <p className="text-sm text-gray-600">Everything you need to create and sell</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div>
                                    <InputLabel htmlFor="creator_handle" value="Creator Handle" />
                                    <TextInput
                                        id="creator_handle"
                                        type="text"
                                        className="mt-1 block w-full"
                                        value={data.creator_handle}
                                        onChange={(e) => setData('creator_handle', e.target.value)}
                                        placeholder="@yourcreatorhandle"
                                        required
                                    />
                                    <p className="mt-1 text-sm text-gray-500">
                                        This will be your unique identifier. Choose carefully as it can't be changed easily.
                                    </p>
                                    <InputError message={errors.creator_handle} className="mt-2" />
                                </div>

                                <div>
                                    <InputLabel htmlFor="bio" value="Bio" />
                                    <textarea
                                        id="bio"
                                        className="mt-1 block w-full border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 rounded-md shadow-sm"
                                        rows={4}
                                        value={data.bio}
                                        onChange={(e) => setData('bio', e.target.value)}
                                        placeholder="Tell your audience about yourself and what kind of content you create..."
                                        required
                                    />
                                    <InputError message={errors.bio} className="mt-2" />
                                </div>

                                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                                    <h4 className="font-medium text-yellow-800 mb-2">Important Notes:</h4>
                                    <ul className="text-sm text-yellow-700 space-y-1">
                                        <li>• You agree to our creator terms and conditions</li>
                                        <li>• Platform fee: 5% of all earnings</li>
                                        <li>• Payouts processed weekly to your connected account</li>
                                        <li>• Content must comply with our community guidelines</li>
                                    </ul>
                                </div>

                                <div className="flex items-center justify-end">
                                    <PrimaryButton disabled={processing}>
                                        {processing ? 'Setting up your creator account...' : 'Become a Creator'}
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