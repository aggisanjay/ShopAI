import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from './ProductCard.jsx';
import { ProductCardSkeleton } from '../ui/Skeleton.jsx';

export default function ProductRail({ title, accentWord, viewAllLink, products = [], loading }) {
  const ref = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const start = el.scrollLeft < 4;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setEdge((old) => old.start === start && old.end === end ? old : { start, end });
  }, []);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(update);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [update, products.length, loading]);
  const by = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * .85 });
  if (!loading && products.length === 0) return null;
  const heading = [title, accentWord].filter(Boolean).join(' ');
  return (
    <section className="container-app">
      <div className="collection-title">
        <h2 className="section-title">{heading}</h2>
        {viewAllLink && <Link to={viewAllLink}>View all <ArrowRight size={17} /></Link>}
        {!(edge.start && edge.end) && (
          <div className="rail-arrows">
            <button onClick={() => by(-1)} disabled={edge.start} aria-label={`Previous ${heading}`}><ChevronLeft /></button>
            <button onClick={() => by(1)} disabled={edge.end} aria-label={`Next ${heading}`}><ChevronRight /></button>
          </div>
        )}
      </div>
      <div ref={ref} onScroll={update} tabIndex={0} role="region" aria-label={heading} className="products-rail no-scrollbar">
        {loading ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : products.map((p) => <ProductCard key={p._id} product={p} />)}
      </div>
    </section>
  );
}
