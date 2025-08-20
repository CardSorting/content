import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import GuestLayout from '@/Layouts/GuestLayout';
import ContentDetail from '@/Components/ContentDetail';
import ContentPreview from '@/Components/Paywall/ContentPreview';
import PaywallModal from '@/Components/Paywall/PaywallModal';

export default function Show({ content, canAccess, auth, creatorSubscriptions = [] }) {
    const [showPaywallModal, setShowPaywallModal] = useState(false);
    
    const Layout = auth.user ? AuthenticatedLayout : GuestLayout;

    const handleUnlock = (content) => {
        setShowPaywallModal(true);
    };

    const handlePurchase = async (contentId, price) => {
        // This will be implemented when we add Stripe integration
        console.log('Purchase content:', contentId, price);
        // For now, just close the modal
        setShowPaywallModal(false);
        // In real implementation, this would redirect to Stripe checkout
        alert('Purchase functionality will be implemented with Stripe integration');
    };

    const handleSubscribe = async (subscriptionId) => {
        // This will be implemented when we add Stripe integration
        console.log('Subscribe to:', subscriptionId);
        // For now, just close the modal
        setShowPaywallModal(false);
        // In real implementation, this would redirect to Stripe checkout
        alert('Subscription functionality will be implemented with Stripe integration');
    };
    
    return (
        <Layout>
            <Head title={content.title} />
            
            <div className="py-12">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8">
                    {canAccess ? (
                        <ContentDetail 
                            content={content}
                            canAccess={canAccess}
                            user={auth.user}
                        />
                    ) : (
                        <ContentPreview 
                            content={content}
                            onUnlock={handleUnlock}
                        />
                    )}
                </div>
            </div>

            <PaywallModal
                isOpen={showPaywallModal}
                onClose={() => setShowPaywallModal(false)}
                content={content}
                user={auth.user}
                onPurchase={handlePurchase}
                onSubscribe={handleSubscribe}
                creatorSubscriptions={creatorSubscriptions}
            />
        </Layout>
    );
}