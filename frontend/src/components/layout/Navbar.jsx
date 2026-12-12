import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ShoppingBag, Search, Heart, Menu, X, LogOut, Package, Settings, User, ChevronDown } from 'lucide-react';
import { selectIsAuthenticated, selectUser, logoutUser } from '../../store/slices/authSlice.js';
import { selectCartCount, toggleCart } from '../../store/slices/cartSlice.js';
import { openAuthModal } from '../../store/slices/uiSlice.js';
import Logo from '../ui/Logo.jsx';
import SearchPalette from './SearchPalette.jsx';
import { SITE, DEPARTMENTS } from '../../config/site.js';

const accountLinks = [
  { to: '/profile', icon: User, label: 'My profile' },
  { to: '/orders', icon: Package, label: 'My orders' },
  { to: '/wishlist', icon: Heart, label: 'Wishlist' },
];

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector(selectUser);
  const isAuth = useSelector(selectIsAuthenticated);
  const count = useSelector(selectCartCount);
  const [panel, setPanel] = useState(null);
  const nav = useRef(null);
  const toggle = (key) => setPanel((current) => current === key ? null : key);
  const close = () => setPanel(null);
  const login = () => { close(); dispatch(openAuthModal('login')); };
  useEffect(close, [location.key]);
  useEffect(() => {
    const keydown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); toggle('search'); }
      if (e.key === 'Escape') close();
    };
    const outside = (e) => {
      if (panel !== 'search' && !nav.current?.contains(e.target)) close();
    };
    document.addEventListener('keydown', keydown);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('keydown', keydown);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [panel]);

  const links = SITE.navLinks.map(({ to, label }) => (
    <Link key={to} to={to} onClick={close} aria-current={location.pathname + location.search === to ? 'page' : undefined}>{label}</Link>
  ));
  const departments = DEPARTMENTS.map(({ slug, name }) =>
    <Link key={slug} to={`/products?category=${slug}`} onClick={close}>{name}</Link>
  );
  return (
    <>
      <header className="site-head" ref={nav}>
        <nav className="container-app shop-nav" aria-label="Primary">
          <Link to="/" onClick={close} aria-label="ShopAI home"><Logo /></Link>
          <div className="nav-links">
            {links}
            <div className="relative">
              <button aria-expanded={panel === 'categories'} onClick={() => toggle('categories')}>Categories <ChevronDown size={15} /></button>
              {panel === 'categories' && <div className="nav-dropdown">{departments}</div>}
            </div>
          </div>
          <div className="nav-tools">
            <button aria-label="Search" onClick={() => setPanel('search')} className="nav-search">
              <Search /><span>Search products</span><kbd>⌘ K</kbd>
            </button>
            <button className="nav-save" aria-label="Wishlist" onClick={isAuth ? () => navigate('/wishlist') : login}><Heart /></button>
            <button aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`} onClick={() => { close(); dispatch(toggleCart()); }}>
              <ShoppingBag />{count > 0 && <span className="nav-count">{count > 99 ? '99+' : count}</span>}
            </button>
            {isAuth ? (
              <div className="relative">
                <button className="nav-account" aria-label="Account menu" aria-expanded={panel === 'account'} onClick={() => toggle('account')}>
                  {user?.name?.charAt(0).toUpperCase() || <User size={17} />}
                </button>
                {panel === 'account' && (
                  <div className="nav-dropdown account-dropdown">
                    <strong className="block truncate p-3">{user?.name}</strong>
                    {accountLinks.map(({ to, icon: Icon, label }) => <Link key={to} to={to} onClick={close}><Icon />{label}</Link>)}
                    {user?.role === 'admin' && <Link to="/admin"><Settings />Admin panel</Link>}
                    <button onClick={() => { close(); dispatch(logoutUser()); navigate('/'); }}><LogOut />Sign out</button>
                  </div>
                )}
              </div>
            ) : <button className="nav-login" onClick={login}>Sign in</button>}
            <button className="nav-menu" aria-label="Menu" aria-expanded={panel === 'mobile'} onClick={() => toggle('mobile')}>
              {panel === 'mobile' ? <X /> : <Menu />}
            </button>
          </div>
          {panel === 'mobile' && (
            <div className="mobile-nav">
              {links}
              <span className="eyebrow">Categories</span>
              <div>{departments}</div>
              {!isAuth && <button className="btn-primary" onClick={login}>Sign in</button>}
            </div>
          )}
        </nav>
      </header>
      <SearchPalette open={panel === 'search'} onClose={close} />
    </>
  );
}
