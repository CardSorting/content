import { useState, useEffect, useCallback } from 'react';
import { router } from '@inertiajs/react';

export function usePayments() {
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    const clearMessages = useCallback(() => {
        setError(null);
        setSuccess(null);
    }, []);

    const purchaseContent = useCallback(async (contentId, amount) => {
        setProcessing(true);
        setError(null);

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
                if (data.checkout_url) {
                    // Redirect to Stripe checkout
                    window.location.href = data.checkout_url;
                } else {
                    setSuccess('Purchase completed successfully!');
                    router.reload();
                }
            } else {
                throw new Error(data.error || 'Payment failed');
            }
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setProcessing(false);
        }
    }, []);

    const subscribeToCreator = useCallback(async (subscriptionPlanId) => {
        setProcessing(true);
        setError(null);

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
                if (data.checkout_url) {
                    // Redirect to Stripe checkout
                    window.location.href = data.checkout_url;
                } else {
                    setSuccess('Subscription created successfully!');
                    router.reload();
                }
            } else if (response.status === 402) {
                // Handle SCA authentication requirement
                setError('Payment requires authentication. Please check your payment method.');
            } else {
                throw new Error(data.error || 'Subscription failed');
            }
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setProcessing(false);
        }
    }, []);

    const cancelSubscription = useCallback(async (userSubscriptionId) => {
        setProcessing(true);
        setError(null);

        try {
            const response = await fetch(`/subscriptions/${userSubscriptionId}/cancel`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                },
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess('Subscription cancelled successfully');
                router.reload();
            } else {
                throw new Error(data.error || 'Failed to cancel subscription');
            }
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setProcessing(false);
        }
    }, []);

    const requestRefund = useCallback(async (purchaseId, reason) => {
        setProcessing(true);
        setError(null);

        try {
            const response = await fetch(`/purchases/${purchaseId}/refund`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                },
                body: JSON.stringify({ reason })
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess('Refund request submitted successfully');
                router.reload();
            } else {
                throw new Error(data.error || 'Refund request failed');
            }
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setProcessing(false);
        }
    }, []);

    return {
        processing,
        error,
        success,
        clearMessages,
        purchaseContent,
        subscribeToCreator,
        cancelSubscription,
        requestRefund
    };
}

export function useCart() {
    const [cartItems, setCartItems] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    // Load cart from localStorage on component mount
    useEffect(() => {
        const savedCart = localStorage.getItem('cms_cart');
        if (savedCart) {
            try {
                setCartItems(JSON.parse(savedCart));
            } catch (error) {
                console.error('Error loading cart:', error);
                localStorage.removeItem('cms_cart');
            }
        }
    }, []);

    // Save cart to localStorage whenever it changes
    useEffect(() => {
        localStorage.setItem('cms_cart', JSON.stringify(cartItems));
    }, [cartItems]);

    const addToCart = useCallback((item) => {
        const existingItem = cartItems.find(cartItem => 
            cartItem.id === item.id && cartItem.type === item.type
        );

        if (existingItem) {
            return false; // Item already in cart
        }

        const cartItem = {
            id: item.id,
            type: item.type || 'content', // 'content' or 'subscription'
            title: item.title || item.name,
            price: item.price,
            creator: item.creator,
            thumbnail_url: item.thumbnail_url,
            description: item.description,
            addedAt: Date.now()
        };

        setCartItems(prev => [...prev, cartItem]);
        return true;
    }, [cartItems]);

    const removeFromCart = useCallback((itemId, itemType = 'content') => {
        setCartItems(prev => prev.filter(item => 
            !(item.id === itemId && item.type === itemType)
        ));
    }, []);

    const clearCart = useCallback(() => {
        setCartItems([]);
        localStorage.removeItem('cms_cart');
    }, []);

    const updateQuantity = useCallback((itemId, itemType, quantity) => {
        if (quantity <= 0) {
            removeFromCart(itemId, itemType);
            return;
        }

        setCartItems(prev => prev.map(item => 
            item.id === itemId && item.type === itemType
                ? { ...item, quantity }
                : item
        ));
    }, [removeFromCart]);

    const getTotalPrice = useCallback(() => {
        return cartItems.reduce((total, item) => {
            const quantity = item.quantity || 1;
            return total + (item.price * quantity);
        }, 0);
    }, [cartItems]);

    const getTotalItems = useCallback(() => {
        return cartItems.reduce((total, item) => {
            return total + (item.quantity || 1);
        }, 0);
    }, [cartItems]);

    const checkout = useCallback(async () => {
        if (cartItems.length === 0) {
            throw new Error('Cart is empty');
        }

        setIsLoading(true);

        try {
            const response = await fetch('/payment/cart/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                },
                body: JSON.stringify({
                    items: cartItems
                })
            });

            const data = await response.json();

            if (response.ok) {
                if (data.checkout_url) {
                    // Clear cart and redirect to checkout
                    clearCart();
                    window.location.href = data.checkout_url;
                } else {
                    clearCart();
                    router.reload();
                    return { success: true };
                }
            } else {
                throw new Error(data.error || 'Checkout failed');
            }
        } finally {
            setIsLoading(false);
        }
    }, [cartItems, clearCart]);

    const isInCart = useCallback((itemId, itemType = 'content') => {
        return cartItems.some(item => item.id === itemId && item.type === itemType);
    }, [cartItems]);

    return {
        cartItems,
        cartCount: getTotalItems(),
        totalPrice: getTotalPrice(),
        isLoading,
        addToCart,
        removeFromCart,
        clearCart,
        updateQuantity,
        checkout,
        isInCart
    };
}