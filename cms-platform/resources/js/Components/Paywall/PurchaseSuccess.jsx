import { Link } from '@inertiajs/react';

export default function PurchaseSuccess({ content, purchase }) {
    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(price);
    };

    return (
        <div className="max-w-md mx-auto bg-white rounded-lg shadow-lg p-6 text-center">
            <div className="text-6xl mb-4">🎉</div>
            
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Purchase Successful!
            </h2>
            
            <p className="text-gray-600 mb-6">
                You now have lifetime access to "{content.title}"
            </p>

            {/* Purchase Summary */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-center space-x-3 mb-3">
                    <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                        <span className="text-xl">
                            {content.type === 'video' && '🎥'}
                            {content.type === 'audio' && '🎵'}
                            {content.type === 'image' && '🖼️'}
                            {content.type === 'article' && '📄'}
                        </span>
                    </div>
                    <div className="text-left">
                        <h3 className="font-medium text-gray-900">{content.title}</h3>
                        <p className="text-sm text-gray-600">By {content.creator.name}</p>
                    </div>
                </div>
                
                <div className="text-sm text-green-800">
                    <div className="flex justify-between">
                        <span>Amount Paid:</span>
                        <span className="font-medium">{formatPrice(purchase.amount)}</span>
                    </div>
                </div>
            </div>

            {/* Next Steps */}
            <div className="space-y-3 mb-6">
                <Link
                    href={route('content.show', content.id)}
                    className="block w-full bg-indigo-600 text-white py-3 px-4 rounded-md font-medium hover:bg-indigo-700"
                >
                    Access Your Content Now
                </Link>
                
                <Link
                    href={route('user.purchases.index')}
                    className="block w-full bg-gray-100 text-gray-700 py-2 px-4 rounded-md text-sm hover:bg-gray-200"
                >
                    View All Purchases
                </Link>
            </div>

            {/* Additional Info */}
            <div className="text-xs text-gray-500 space-y-1">
                <p>✓ Receipt sent to your email</p>
                <p>✓ 30-day refund policy applies</p>
                <p>✓ Access this content anytime from your library</p>
            </div>
        </div>
    );
}