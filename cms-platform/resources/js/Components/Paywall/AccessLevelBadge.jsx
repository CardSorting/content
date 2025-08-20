export default function AccessLevelBadge({ accessLevel, price, size = 'md' }) {
    const formatPrice = (price) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(price);
    };

    const getBadgeConfig = () => {
        switch (accessLevel) {
            case 'free':
                return {
                    icon: '🆓',
                    label: 'Free',
                    bgColor: 'bg-green-100',
                    textColor: 'text-green-800',
                    borderColor: 'border-green-200'
                };
            case 'premium':
                return {
                    icon: '👑',
                    label: 'Premium',
                    bgColor: 'bg-purple-100',
                    textColor: 'text-purple-800',
                    borderColor: 'border-purple-200'
                };
            case 'ppv':
                return {
                    icon: '💳',
                    label: price ? formatPrice(price) : 'PPV',
                    bgColor: 'bg-indigo-100',
                    textColor: 'text-indigo-800',
                    borderColor: 'border-indigo-200'
                };
            default:
                return {
                    icon: '📄',
                    label: 'Content',
                    bgColor: 'bg-gray-100',
                    textColor: 'text-gray-800',
                    borderColor: 'border-gray-200'
                };
        }
    };

    const getSizeClasses = () => {
        switch (size) {
            case 'sm':
                return {
                    container: 'px-2 py-1 text-xs',
                    icon: 'text-xs'
                };
            case 'lg':
                return {
                    container: 'px-4 py-2 text-base',
                    icon: 'text-base'
                };
            default: // md
                return {
                    container: 'px-3 py-1 text-sm',
                    icon: 'text-sm'
                };
        }
    };

    const config = getBadgeConfig();
    const sizeClasses = getSizeClasses();

    return (
        <span className={`
            inline-flex items-center space-x-1 rounded-full border font-medium
            ${config.bgColor} ${config.textColor} ${config.borderColor}
            ${sizeClasses.container}
        `}>
            <span className={sizeClasses.icon}>{config.icon}</span>
            <span>{config.label}</span>
        </span>
    );
}