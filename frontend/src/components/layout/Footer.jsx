import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import Logo from '../ui/Logo.jsx';
import { SITE } from '../../config/site.js';

export default function Footer() {
  return (
    <footer className="store-footer">
      <div className="container-app">
        <div className="footer-main">
          <Link to="/" aria-label="ShopAI home"><Logo /></Link>
          <nav aria-label="Shop links">
            {SITE.navLinks.map(({ to, label }) => <Link key={to} to={to}>{label}</Link>)}
          </nav>
          <button onClick={() => window.scrollTo({ top: 0 })}>Back to top <ArrowUp size={16} /></button>
        </div>
        <div className="footer-credit">
          <span>© {new Date().getFullYear()} ShopAI</span>
          <span>Sneaker model <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe">Materials Variants Shoe</a> © 2021 Shopify · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></span>
        </div>
      </div>
    </footer>
  );
}
