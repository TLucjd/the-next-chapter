import './style.css';
import './v2.css';
import './v3.css';
import './countdown.css';
import './intro-v4.css';
import './venue-map.css';
import './polish.css';
import './journey-motion.css';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/noto-serif/400.css';
import '@fontsource/noto-serif/500.css';
import '@fontsource/noto-serif/600.css';
import '@fontsource/noto-serif/400-italic.css';
import '@fontsource/fraunces/500.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/700.css';
import '@fontsource/fraunces/500-italic.css';
import '@fontsource/fraunces/600-italic.css';
export const metadata={title:'The Next Chapter | Graduation Invitation',description:'Một lời mời đặc biệt — 20.12.2026'};
export default function Layout({ children }) {
  // Browser add-ons can add classes such as "mdl-js" before React hydrates.
  return <html lang="vi" suppressHydrationWarning><body>{children}</body></html>;
}
