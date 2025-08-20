import { useState, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import GuestLayout from '@/Layouts/GuestLayout';
import ContentDetail from '@/Components/ContentDetail';
import ContentPreview from '@/Components/Paywall/ContentPreview';
import PaywallModal from '@/Components/Paywall/PaywallModal';
import PurchaseSuccess from '@/Components/Paywall/PurchaseSuccess';

export default function Show({ content, canAccess, auth, creatorSubscriptions = [] }) {
    const [showPaywallModal, setShowPaywallModal] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    
    const Layout = auth.user ? AuthenticatedLayout : GuestLayout;

    // Check for payment success/cancel parameters
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const paymentStatus = urlParams.get('payment');
        
        if (paymentStatus === 'success') {
            setShowSuccessModal(true);
            // Clean up URL
            window.history.replaceState({}, '', window.location.pathname);
        } else if (paymentStatus === 'cancelled') {
            alert('Payment was cancelled. You can try again anytime.');
            // Clean up URL
            window.history.replaceState({}, '', window.location.pathname);
        }
    }, []);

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

            {/* Success Modal */}
            {showSuccessModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="relative">
                        <button
                            onClick={() => setShowSuccessModal(false)}
                            className="absolute -top-2 -right-2 bg-white rounded-full p-1 shadow-lg z-10"
                        >
                            <svg className="w-6 h-6 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                        <PurchaseSuccess 
                            content={content}
                            purchase={{ amount: content.price }}
                        />
                    </div>
                </div>
            )}
        </Layout>
    );
}