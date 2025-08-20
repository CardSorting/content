import { useState, useEffect } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import PaymentForm from './PaymentForm';

export default function CheckoutProcess({
    isOpen,
    onClose,
    content,
    user,
    subscriptionPlan = null,
    onComplete
}) {
    const [currentStep, setCurrentStep] = useState(1);
    const [completedSteps, setCompletedSteps] = useState([]);
    const [customerInfo, setCustomerInfo] = useState({
        email: user?.email || '',
        name: user?.name || '',
        country: 'US'
    });

    const steps = [
        { id: 1, name: 'Review', icon: '👀' },
        { id: 2, name: 'Payment', icon: '💳' },
        { id: 3, name: 'Complete', icon: '✅' }
    ];

    const isPurchase = !subscriptionPlan;
    const item = subscriptionPlan || content;
    const price = subscriptionPlan ? subscriptionPlan.price : content.price;

    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(price);
    };

    const handleStepComplete = (stepId) => {
        setCompletedSteps(prev => [...prev, stepId]);
        if (stepId < steps.length) {
            setCurrentStep(stepId + 1);
        }
    };

    const handlePaymentSuccess = () => {
        handleStepComplete(2);
        setCurrentStep(3);
        setTimeout(() => {
            onComplete?.();
        }, 3000);
    };

    const handleClose = () => {
        if (currentStep === 3) {
            onComplete?.();
        } else {
            onClose?.();
        }
    };

    return (
        <Transition appear show={isOpen} as={Fragment}>
            <Dialog as="div" className="relative z-50" onClose={handleClose}>
                <Transition.Child
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-black bg-opacity-25" />
                </Transition.Child>

                <div className="fixed inset-0 overflow-y-auto">
                    <div className="flex min-h-full items-center justify-center p-4">
                        <Transition.Child
                            as={Fragment}
                            enter="ease-out duration-300"
                            enterFrom="opacity-0 scale-95"
                            enterTo="opacity-100 scale-100"
                            leave="ease-in duration-200"
                            leaveFrom="opacity-100 scale-100"
                            leaveTo="opacity-0 scale-95"
                        >
                            <Dialog.Panel className="w-full max-w-2xl transform overflow-hidden rounded-2xl bg-white shadow-xl transition-all">
                                {/* Header with Steps */}
                                <div className="bg-gray-50 px-6 py-4">
                                    <div className="flex items-center justify-between mb-4">
                                        <Dialog.Title className="text-lg font-semibold text-gray-900">
                                            {subscriptionPlan ? 'Subscribe' : 'Purchase'} Checkout
                                        </Dialog.Title>
                                        <button
                                            onClick={handleClose}
                                            className="text-gray-400 hover:text-gray-600"
                                        >
                                            <span className="sr-only">Close</span>
                                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>

                                    {/* Progress Steps */}
                                    <nav aria-label="Progress">
                                        <ol className="flex items-center">
                                            {steps.map((step, stepIdx) => (
                                                <li key={step.id} className={`${stepIdx !== steps.length - 1 ? 'pr-8 sm:pr-20' : ''} relative`}>
                                                    <div className="flex items-center">
                                                        <div className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                                                            completedSteps.includes(step.id)
                                                                ? 'border-indigo-600 bg-indigo-600'
                                                                : currentStep === step.id
                                                                    ? 'border-indigo-600 bg-white'
                                                                    : 'border-gray-300 bg-white'
                                                        }`}>
                                                            {completedSteps.includes(step.id) ? (
                                                                <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                                </svg>
                                                            ) : (
                                                                <span className={`text-xl ${currentStep === step.id ? 'text-indigo-600' : 'text-gray-400'}`}>
                                                                    {step.icon}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className={`ml-4 text-sm font-medium ${
                                                            currentStep === step.id || completedSteps.includes(step.id)
                                                                ? 'text-indigo-600'
                                                                : 'text-gray-500'
                                                        }`}>
                                                            {step.name}
                                                        </span>
                                                    </div>
                                                    
                                                    {stepIdx !== steps.length - 1 && (
                                                        <div className="absolute top-5 right-0 hidden h-0.5 w-full bg-gray-200 sm:block" aria-hidden="true">
                                                            <div className={`h-0.5 bg-indigo-600 ${completedSteps.includes(step.id) ? 'w-full' : 'w-0'} transition-all duration-500`} />
                                                        </div>
                                                    )}
                                                </li>
                                            ))}
                                        </ol>
                                    </nav>
                                </div>

                                {/* Content */}
                                <div className="px-6 py-6">
                                    {/* Step 1: Review */}
                                    {currentStep === 1 && (
                                        <div className="space-y-6">
                                            <div className="text-center">
                                                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                                                    Review Your Order
                                                </h2>
                                                <p className="text-gray-600">
                                                    Please review the details before proceeding to payment
                                                </p>
                                            </div>

                                            {/* Item Details */}
                                            <div className="bg-gray-50 rounded-lg p-6">
                                                <div className="flex items-start space-x-4">
                                                    {(!subscriptionPlan && content.thumbnail_url) ? (
                                                        <img 
                                                            src={content.thumbnail_url} 
                                                            alt={content.title}
                                                            className="w-20 h-20 rounded-lg object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center">
                                                            <span className="text-3xl">
                                                                {subscriptionPlan ? '👑' : (
                                                                    <>
                                                                        {content.type === 'video' && '🎥'}
                                                                        {content.type === 'audio' && '🎵'}
                                                                        {content.type === 'image' && '🖼️'}
                                                                        {content.type === 'article' && '📄'}
                                                                    </>
                                                                )}
                                                            </span>
                                                        </div>
                                                    )}
                                                    
                                                    <div className="flex-1">
                                                        <h3 className="text-lg font-semibold text-gray-900">
                                                            {subscriptionPlan ? subscriptionPlan.name : content.title}
                                                        </h3>
                                                        <p className="text-gray-600 mb-2">
                                                            {subscriptionPlan 
                                                                ? `By ${content.creator.name} • ${subscriptionPlan.billing_cycle} billing`
                                                                : `By ${content.creator.name}`
                                                            }
                                                        </p>
                                                        <p className="text-gray-500 text-sm">
                                                            {subscriptionPlan ? subscriptionPlan.description : content.description}
                                                        </p>
                                                        
                                                        {subscriptionPlan && subscriptionPlan.trial_days > 0 && (
                                                            <div className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                                {subscriptionPlan.trial_days}-day free trial
                                                            </div>
                                                        )}
                                                    </div>
                                                    
                                                    <div className="text-right">
                                                        <div className="text-2xl font-bold text-gray-900">
                                                            {formatPrice(price)}
                                                        </div>
                                                        {subscriptionPlan && (
                                                            <div className="text-sm text-gray-500">
                                                                /{subscriptionPlan.billing_cycle}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Features/Benefits */}
                                            <div>
                                                <h4 className="font-medium text-gray-900 mb-3">
                                                    {subscriptionPlan ? 'Subscription includes:' : 'What you get:'}
                                                </h4>
                                                <ul className="space-y-2 text-sm text-gray-600">
                                                    {subscriptionPlan ? (
                                                        subscriptionPlan.features?.map((feature, index) => (
                                                            <li key={index} className="flex items-center">
                                                                <span className="text-green-500 mr-3">✓</span>
                                                                {feature}
                                                            </li>
                                                        )) || [
                                                            <li key="access" className="flex items-center">
                                                                <span className="text-green-500 mr-3">✓</span>
                                                                Access to all premium content
                                                            </li>,
                                                            <li key="updates" className="flex items-center">
                                                                <span className="text-green-500 mr-3">✓</span>
                                                                Early access to new releases
                                                            </li>,
                                                            <li key="community" className="flex items-center">
                                                                <span className="text-green-500 mr-3">✓</span>
                                                                Exclusive community access
                                                            </li>
                                                        ]
                                                    ) : (
                                                        [
                                                            <li key="instant" className="flex items-center">
                                                                <span className="text-green-500 mr-3">✓</span>
                                                                Instant access after purchase
                                                            </li>,
                                                            <li key="lifetime" className="flex items-center">
                                                                <span className="text-green-500 mr-3">✓</span>
                                                                Lifetime access - no recurring fees
                                                            </li>,
                                                            <li key="download" className="flex items-center">
                                                                <span className="text-green-500 mr-3">✓</span>
                                                                Download for offline viewing
                                                            </li>,
                                                            <li key="refund" className="flex items-center">
                                                                <span className="text-green-500 mr-3">✓</span>
                                                                30-day refund policy
                                                            </li>
                                                        ]
                                                    )}
                                                </ul>
                                            </div>

                                            <div className="flex space-x-4">
                                                <button
                                                    onClick={() => handleStepComplete(1)}
                                                    className="flex-1 bg-indigo-600 text-white py-3 px-4 rounded-md font-medium hover:bg-indigo-700"
                                                >
                                                    Continue to Payment
                                                </button>
                                                <button
                                                    onClick={handleClose}
                                                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* Step 2: Payment */}
                                    {currentStep === 2 && (
                                        <PaymentForm
                                            content={content}
                                            user={user}
                                            subscriptionPlan={subscriptionPlan}
                                            onSuccess={handlePaymentSuccess}
                                            onError={(error) => console.error('Payment error:', error)}
                                            onClose={handleClose}
                                        />
                                    )}

                                    {/* Step 3: Complete */}
                                    {currentStep === 3 && (
                                        <div className="text-center py-12">
                                            <div className="text-8xl mb-6">🎉</div>
                                            <h2 className="text-2xl font-bold text-gray-900 mb-4">
                                                {subscriptionPlan ? 'Welcome to your subscription!' : 'Purchase complete!'}
                                            </h2>
                                            <p className="text-gray-600 mb-8 max-w-md mx-auto">
                                                {subscriptionPlan 
                                                    ? `You're now subscribed to ${subscriptionPlan.name}. Access all premium content and enjoy exclusive benefits.`
                                                    : `You now have lifetime access to "${content.title}". You'll receive an email receipt shortly.`
                                                }
                                            </p>
                                            
                                            <div className="space-y-4">
                                                <button
                                                    onClick={handleClose}
                                                    className="w-full bg-indigo-600 text-white py-3 px-6 rounded-md font-medium hover:bg-indigo-700"
                                                >
                                                    {subscriptionPlan ? 'Explore Premium Content' : 'Access Your Content'}
                                                </button>
                                                
                                                <p className="text-sm text-gray-500">
                                                    You'll be redirected automatically in a few seconds...
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </Dialog.Panel>
                        </Transition.Child>
                    </div>
                </div>
            </Dialog>
        </Transition>
    );
}