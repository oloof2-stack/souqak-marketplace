import type { Metadata } from 'next';
import { AuthModal } from '../components/AuthModal';
import { CartDrawer } from '../components/CartDrawer';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { NotificationsDrawer } from '../components/NotificationsDrawer';
import { ProductModal } from '../components/ProductModal';
import { ToastStack } from '../components/ToastStack';
import { SouqakProvider } from '../context/SouqakContext';
import './globals.css';

export const metadata: Metadata = {
  title: 'سوقك | Souqak Marketplace',
  description: 'منصة سوقك متعددة التجار — تسوّق، محفظة فورية، نقاط مكافآت، وبوابة بائعين',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <SouqakProvider>
          {process.env.NEXT_PUBLIC_API_URL?.match(/^http:\/\/(localhost|127\.0\.0\.1):3002\/?$/) && (
            <div role="status" className="bg-amber-300 p-2 text-center font-bold text-black">TEST — بيئة تجريبية محلية</div>
          )}
          <Navbar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
            {children}
          </main>
          <Footer />
          <CartDrawer />
          <AuthModal />
          <ProductModal />
          <NotificationsDrawer />
          <ToastStack />
        </SouqakProvider>
      </body>
    </html>
  );
}
