import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { selectIsAuthenticated } from '../store/slices/authSlice.js';
import { openAuthModal } from '../store/slices/uiSlice.js';
import { productsAPI, recoAPI, categoriesAPI } from '../api/index.js';
import { useRecentlyViewed } from '../hooks/useRecentlyViewed.js';
import Hero from '../components/home/Hero.jsx';
import Departments from '../components/home/Departments.jsx';
import ProductRail from '../components/product/ProductRail.jsx';

export default function HomePage() {
  const dispatch = useDispatch();
  const isAuth = useSelector(selectIsAuthenticated);
  const { items: recent } = useRecentlyViewed();
  const [featured, setFeatured] = useState(null);
  const [trending, setTrending] = useState(null);
  const [personalized, setPersonalized] = useState([]);
  const [categories, setCategories] = useState([]);
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    const load = (request, set) => request.then(({ data }) => {
      if (active) set(data.products || []);
    }).catch(() => {
      if (active) { setFailed(true); set([]); }
    });
    load(productsAPI.getFeatured(10), setFeatured);
    load(productsAPI.getTrending(10), setTrending);
    categoriesAPI.getAll().then(({ data }) => { if (active) setCategories(data.categories || []); }).catch(() => {});
    return () => { active = false; };
  }, [retry]);

  useEffect(() => {
    if (!isAuth) { setPersonalized([]); return; }
    let active = true;
    recoAPI.getPersonalized(10).then(({ data }) => {
      if (active) setPersonalized(data.products || []);
    }).catch(() => {});
    return () => { active = false; };
  }, [isAuth]);

  return (
    <>
      <Hero />
      <div className="store-sections">
        <Departments categories={categories} />
        {failed && <div className="container-app" role="status">
          Some collections couldn’t load.{' '}
          <button className="underline" onClick={() => setRetry((n) => n + 1)}>Try again</button>
        </div>}
        {isAuth && <ProductRail title="Picked for you" viewAllLink="/products" products={personalized} />}
        <ProductRail title="Trending now" viewAllLink="/products?sort=trending" products={trending || []} loading={!trending} />
        {!isAuth && <section className="container-app">
          <div className="member-banner">
            <div>
              <p className="eyebrow"><Sparkles size={16} /> ShopAI recommendations</p>
              <h2>Make it yours.</h2>
              <p>Save your favourites and get picks based on what you browse.</p>
            </div>
            <button className="btn-primary" onClick={() => dispatch(openAuthModal('register'))}>Create an account <ArrowUpRight size={18} /></button>
          </div>
        </section>}
        <ProductRail title="Featured picks" viewAllLink="/products?isFeatured=true" products={featured || []} loading={!featured} />
        {recent.length > 0 && <ProductRail title="Recently viewed" products={recent} />}
      </div>
    </>
  );
}
