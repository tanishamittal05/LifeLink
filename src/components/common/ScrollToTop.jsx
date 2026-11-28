import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * ScrollToTop Component
 * Ensures every route change immediately resets the page scroll position to the top (0, 0).
 * Handles internal anchor hash navigation smoothly when an anchor ID is present.
 */
export const ScrollToTop = () => {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    // If navigating to a specific in-page element hash (e.g. #faq), scroll smoothly to that element
    if (hash) {
      const element = document.getElementById(hash.replace('#', ''));
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }

    // Otherwise, immediately reset page scroll position to the very top
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    });

    // Cross-browser document and body fallback
    if (document.documentElement) {
      document.documentElement.scrollTop = 0;
    }
    if (document.body) {
      document.body.scrollTop = 0;
    }
  }, [pathname, search, hash]);

  return null;
};

export default ScrollToTop;
