import { Link, Head } from '@inertiajs/react';

export default function Home({ canLogin, canRegister }) {
    return (
        <>
            <Head title="CMS Platform" />
            <div className="bg-gray-50 text-black/50 dark:bg-black dark:text-white/50">
                <div className="relative min-h-screen flex flex-col items-center justify-center">
                    <div className="relative w-full max-w-2xl px-6 lg:max-w-7xl">
                        <header className="grid grid-cols-2 items-center gap-2 py-10 lg:grid-cols-3">
                            <div className="flex lg:justify-center lg:col-start-2">
                                <h1 className="text-3xl font-bold text-gray-900">CMS Platform</h1>
                            </div>
                            <nav className="-mx-3 flex flex-1 justify-end">
                                {canLogin && (
                                    <>
                                        <Link
                                            href="/login"
                                            className="rounded-md px-3 py-2 text-black ring-1 ring-transparent transition hover:text-black/70 focus:outline-none focus-visible:ring-[#FF2D20]"
                                        >
                                            Log in
                                        </Link>
                                        {canRegister && (
                                            <Link
                                                href="/register"
                                                className="rounded-md px-3 py-2 text-black ring-1 ring-transparent transition hover:text-black/70 focus:outline-none focus-visible:ring-[#FF2D20]"
                                            >
                                                Register
                                            </Link>
                                        )}
                                    </>
                                )}
                            </nav>
                        </header>

                        <main className="mt-6">
                            <div className="bg-white overflow-hidden shadow rounded-lg">
                                <div className="px-4 py-5 sm:p-6">
                                    <h2 className="text-2xl font-medium text-gray-900 mb-4">
                                        Content Monetization Platform
                                    </h2>
                                    <p className="text-gray-600 mb-8">
                                        Create, publish, and monetize your content with pay-per-view, subscriptions, and content feeds.
                                    </p>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="bg-gray-50 p-6 rounded-lg">
                                            <h3 className="font-semibold text-gray-900 mb-2">Pay-Per-View</h3>
                                            <p className="text-gray-600 text-sm">Sell individual content pieces for one-time payments</p>
                                        </div>
                                        <div className="bg-gray-50 p-6 rounded-lg">
                                            <h3 className="font-semibold text-gray-900 mb-2">Subscriptions</h3>
                                            <p className="text-gray-600 text-sm">Offer recurring subscription plans for premium content</p>
                                        </div>
                                        <div className="bg-gray-50 p-6 rounded-lg">
                                            <h3 className="font-semibold text-gray-900 mb-2">Content Feeds</h3>
                                            <p className="text-gray-600 text-sm">Curated content streams for engaged audiences</p>
                                        </div>
                                    </div>
                                    <div className="mt-8 text-center">
                                        <Link
                                            href="/register"
                                            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                                        >
                                            Get Started
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </main>
                    </div>
                </div>
            </div>
        </>
    );
}