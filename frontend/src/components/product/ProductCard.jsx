import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Heart, Check, Plus, Star, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { addToCart } from '../../store/slices/cartSlice.js';
import { toggleWishlistItem, selectWishlist } from '../../store/slices/productSlice.js';
import { selectIsAuthenticated } from '../../store/slices/authSlice.js';
import { openAuthModal } from '../../store/slices/uiSlice.js';
import { usersAPI } from '../../api/index.js';
import QuickView from './QuickView.jsx';
import ProductImage from './ProductImage.jsx';
import { cn, formatINR } from '../../lib/utils.js';

export default function ProductCard({ product, className }) {
  const dispatch = useDispatch();
  const isAuth = useSelector(selectIsAuthenticated);
  const wishlist = useSelector(selectWishlist);
  const [state, setState] = useState('idle');
  const [quick, setQuick] = useState(false);
  const wished = wishlist.includes(product._id);
  const remaining = product.stock - (product.reservedStock || 0);
  const out = remaining <= 0;
  const discount = product.comparePrice > product.price ? Math.round((1 - product.price / product.comparePrice) * 100) : 0;

  const add = async () => {
    if (!isAuth) return dispatch(openAuthModal('login'));
    if (out || state !== 'idle') return;
    setState('adding');
    const result = await dispatch(addToCart({ productId: product._id, quantity: 1 }));
    setState(addToCart.fulfilled.match(result) ? 'added' : 'idle');
    setTimeout(() => setState('idle'), 1800);
  };

  const wish = async () => {
    if (!isAuth) return dispatch(openAuthModal('login'));
    dispatch(toggleWishlistItem(product._id));
    try { await usersAPI.toggleWishlist(product._id); }
    catch { dispatch(toggleWishlistItem(product._id)); toast.error('Could not update wishlist'); }
  };

  return (
    <article className={cn('product-tile', className)}>
      <div className="tile-picture">
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <ProductImage src={product.thumbnail} alternatives={product.images} alt={product.name}
            loading="lazy" decoding="async" className="h-full w-full object-cover" />
        </Link>
        {(discount > 0 || out || product.isFeatured) && (
          <span className="tile-flag">{out ? 'Sold out' : discount ? `−${discount}%` : 'Featured'}</span>
        )}
        <button className="tile-wish" onClick={wish} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={wished}>
          <Heart size={18} fill={wished ? 'currentColor' : 'none'} />
        </button>
        <button className="tile-preview" onClick={() => setQuick(true)}>Quick view</button>
      </div>
      <div className="tile-meta">
        <span className="truncate">{product.brand || product.category?.name}</span>
        {product.rating > 0 && <span><Star size={13} fill="currentColor" />{Number(product.rating).toFixed(1)}</span>}
      </div>
      <h3><Link to={`/product/${product.slug}`}>{product.name}</Link></h3>
      <div className="tile-price">
        <div>{formatINR(product.price)} {discount > 0 && <del>{formatINR(product.comparePrice)}</del>}</div>
        <button onClick={add} aria-label={`Add ${product.name} to bag`} disabled={out || state !== 'idle'}>
          {state === 'adding' ? <Loader2 className="animate-spin" /> : state === 'added' ? <Check /> : <Plus />}
        </button>
      </div>
      {!out && product.trackInventory !== false && remaining <= 3 && (
        <p className="tile-stock">Only {remaining} left</p>
      )}
      {quick && <QuickView product={product} open onClose={() => setQuick(false)} />}
    </article>
  );
}
