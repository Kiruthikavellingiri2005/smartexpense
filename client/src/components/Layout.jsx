import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

/**
 * Full-width real website layout shell: Sticky Header -> Full-width Main -> Full Footer.
 */
export default function Layout({ fullBleed = false }) {
  return (
    <div className="flex min-h-screen flex-col bg-app-surface">
      <Navbar />
      <main
        className={
          fullBleed
            ? 'w-full flex-1'
            : 'mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8'
        }
      >
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
