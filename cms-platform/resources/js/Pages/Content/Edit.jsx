import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ContentForm from '@/Components/Forms/ContentForm';

export default function Edit({ auth, content }) {
    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <h2 className="font-semibold text-xl text-gray-800 leading-tight">
                    Edit Content
                </h2>
            }
        >
            <Head title={`Edit: ${content.title}`} />

            <div className="py-12">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6 text-gray-900">
                            <div className="mb-6">
                                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                                    Edit Content
                                </h1>
                                <p className="text-gray-600">
                                    Update your content and republish when ready.
                                </p>
                            </div>

                            <ContentForm 
                                content={content}
                                onSubmit={() => {
                                    // Handle successful update if needed
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}