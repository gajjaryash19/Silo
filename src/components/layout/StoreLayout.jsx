import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { BackToTop } from '../ui/BackToTop';
import { MiniCartDrawer } from './MiniCartDrawer';

const FULL_BLEED_PATHS = new Set(['/', '/login', '/register', '/forgot-password', '/reset-password']);

export function StoreLayout() {
  const { pathname } = useLocation();
  const fullBleed = FULL_BLEED_PATHS.has(pathname);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Header />
      <main id="main-content" className={`flex-1 ${fullBleed ? '' : 'pt-20'}`}>
        <Outlet />
      </main>
      <Footer />
      <MiniCartDrawer />
      <BackToTop />
    </div>
  );
}
