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
        try {
            const response = await fetch(`/payment/content/${contentId}/purchase`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                },
            });

            const data = await response.json();

            if (response.ok) {
                // Redirect to Stripe checkout
                window.location.href = data.checkout_url;
            } else {
                alert(data.error || 'Payment failed');
            }
        } catch (error) {
            console.error('Payment error:', error);
            alert('Payment processing failed');
        } finally {
            setShowPaywallModal(false);
        }
    };

    const handleSubscribe = async (subscriptionPlanId) => {
        try {
            const response = await fetch(`/payment/subscription/${subscriptionPlanId}/subscribe`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                },
            });

            const data = await response.json();

            if (response.ok) {
                alert('Subscription created successfully!');
                router.reload();
            } else if (response.status === 402) {
                // Handle SCA authentication requirement
                alert('Payment requires authentication. Please check your payment method.');
            } else {
                alert(data.error || 'Subscription failed');
            }
        } catch (error) {
            console.error('Subscription error:', error);
            alert('Subscription processing failed');
        } finally {
            setShowPaywallModal(false);
        }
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