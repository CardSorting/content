import { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';

export default function CartManager() {
    const [cartItems, setCartItems] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    // Load cart from localStorage on component mount
    useEffect(() => {
        const savedCart = localStorage.getItem('cms_cart');
        if (savedCart) {
            try {
                setCartItems(JSON.parse(savedCart));
            } catch (error) {
                console.error('Error loading cart:', error);
            }
        }
    }, []);

    // Save cart to localStorage whenever it changes
    useEffect(() => {
        localStorage.setItem('cms_cart', JSON.stringify(cartItems));
    }, [cartItems]);

    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(price);
    };

    const addToCart = (item) => {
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
    };

    const removeFromCart = (itemId, itemType = 'content') => {
        setCartItems(prev => prev.filter(item => 
            !(item.id === itemId && item.type === itemType)
        ));
    };

    const clearCart = () => {
        setCartItems([]);
    };

    const getTotalPrice = () => {
        return cartItems.reduce((total, item) => total + item.price, 0);
    };

    const processCheckout = async () => {
        if (cartItems.length === 0) return;

        setLoading(true);
        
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
                    alert('Checkout completed successfully!');
                    clearCart();
                    router.reload();
                }
            } else {
                alert(data.error || 'Checkout failed');
            }
        } catch (error) {
            console.error('Checkout error:', error);
            alert('Checkout processing failed');
        } finally {
            setLoading(false);
        }
    };

    const CartIcon = () => (
        <button
            onClick={() => setIsOpen(true)}
            className="relative p-2 text-gray-600 hover:text-gray-900"
        >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2 8m2-8h10m0 0v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6z" />
            </svg>
            {cartItems.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-indigo-600 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center">
                    {cartItems.length}
                </span>
            )}
        </button>
    );

    const CartDrawer = () => (
        <>
            {/* Overlay */}
            {isOpen && (
                <div 
                    className="fixed inset-0 bg-black bg-opacity-50 z-40"
                    onClick={() => setIsOpen(false)}
                />
            )}
            
            {/* Drawer */}
            <div className={`fixed right-0 top-0 h-full w-96 bg-white shadow-xl z-50 transform transition-transform duration-300 ${
                isOpen ? 'translate-x-0' : 'translate-x-full'
            }`}>
                <div className="flex flex-col h-full">
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b">
                        <h2 className="text-lg font-semibold text-gray-900">
                            Shopping Cart ({cartItems.length})
                        </h2>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="text-gray-400 hover:text-gray-600"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Cart Items */}
                    <div className="flex-1 overflow-y-auto p-4">
                        {cartItems.length === 0 ? (
                            <div className="text-center py-12">
                                <div className="text-6xl mb-4">🛒</div>
                                <h3 className="text-lg font-medium text-gray-900 mb-2">
                                    Your cart is empty
                                </h3>
                                <p className="text-gray-500">
                                    Add some content to get started!
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {cartItems.map((item) => (
                                    <div key={`${item.type}-${item.id}`} className="flex items-start space-x-3 p-3 border border-gray-200 rounded-lg">
                                        {item.thumbnail_url ? (
                                            <img 
                                                src={item.thumbnail_url} 
                                                alt={item.title}
                                                className="w-12 h-12 rounded object-cover"
                                            />
                                        ) : (
                                            <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                                                <span className="text-xl">
                                                    {item.type === 'subscription' ? '👑' : '📄'}
                                                </span>
                                            </div>
                                        )}
                                        
                                        <div className="flex-1 min-w-0">
                                            <h4 className="text-sm font-medium text-gray-900 truncate">
                                                {item.title}
                                            </h4>
                                            <p className="text-sm text-gray-600">
                                                {item.creator?.name}
                                            </p>
                                            <p className="text-sm font-medium text-gray-900">
                                                {formatPrice(item.price)}
                                            </p>
                                        </div>
                                        
                                        <button
                                            onClick={() => removeFromCart(item.id, item.type)}
                                            className="text-red-500 hover:text-red-700"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    {cartItems.length > 0 && (
                        <div className="border-t p-4 space-y-4">
                            {/* Total */}
                            <div className="flex justify-between items-center">
                                <span className="text-lg font-semibold text-gray-900">
                                    Total:
                                </span>
                                <span className="text-lg font-bold text-gray-900">
                                    {formatPrice(getTotalPrice())}
                                </span>
                            </div>

                            {/* Actions */}
                            <div className="space-y-2">
                                <button
                                    onClick={processCheckout}
                                    disabled={loading}
                                    className="w-full bg-indigo-600 text-white py-3 px-4 rounded-md font-medium hover:bg-indigo-700 disabled:opacity-50"
                                >
                                    {loading ? 'Processing...' : 'Checkout'}
                                </button>
                                
                                <button
                                    onClick={clearCart}
                                    className="w-full bg-gray-100 text-gray-700 py-2 px-4 rounded-md text-sm hover:bg-gray-200"
                                >
                                    Clear Cart
                                </button>
                            </div>

                            <p className="text-xs text-gray-500 text-center">
                                Secure checkout powered by Stripe
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </>
    );

    return {
        cartItems,
        cartCount: cartItems.length,
        addToCart,
        removeFromCart,
        clearCart,
        getTotalPrice,
        CartIcon,
        CartDrawer
    };
}