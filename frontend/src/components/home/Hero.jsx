import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Rotate3D, RotateCcw } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { gsap } from 'gsap';
import ShoeStage from './ShoeStage.jsx';
import { COLORWAYS } from '../../config/site.js';

export default function Hero() {
  const root = useRef(null);
  const model = useRef(null);
  const reduced = useReducedMotion();
  const [variant, setVariant] = useState(0);
  const [live, setLive] = useState(false);
  const [turned, setTurned] = useState(false);
  const cw = COLORWAYS[variant];

  useLayoutEffect(() => {
    if (reduced) return;
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('.campaign-line > span', { yPercent: 108, stagger: .09, duration: .85 })
        .from('.campaign-detail', { opacity: 0, y: 15, stagger: .065, duration: .58 }, .15)
        .from('.studio-product', { xPercent: 8, rotation: -6, scale: .92, duration: 1.05 }, 0)
        .from('.orbit', { opacity: 0, scale: .9, duration: .8 }, .18);
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  useLayoutEffect(() => {
    if (reduced) return;
    const ctx = gsap.context(() => {
      gsap.from('.finish-name', { y: 6, opacity: 0, duration: .35, ease: 'power2.out' });
      gsap.from('.studio-poster.is-active', { scale: .9, duration: .55, ease: 'power3.out' });
    }, root);
    return () => ctx.revert();
  }, [variant, reduced]);

  const choose = (i) => {
    if (i === variant) return;
    setVariant(i);
    model.current?.reset();
  };
  return (
    <section ref={root} className="campaign" aria-labelledby="campaign-title"
      style={{ '--finish': cw.accent, '--sky': cw.sky }} data-finish={cw.id}>
      <div className="container-app campaign-grid">
        <div className="campaign-copy">
          <p className="campaign-detail campaign-label">The sneaker edit</p>
          <h1 id="campaign-title">
            <span className="campaign-line"><span>Find your</span></span>{' '}
            <span className="campaign-line"><span>stride.</span></span>
          </h1>
          <p className="campaign-detail campaign-description">Discover everyday sneakers and performance picks that move with you.</p>
          <div className="campaign-detail campaign-actions">
            <Link to="/products?q=sneakers">Shop sneakers <ArrowUpRight size={20} /></Link>
            <Link to="/products">Explore all</Link>
          </div>
        </div>
        <div className="studio">
          <svg className="orbit" viewBox="0 0 800 510" aria-hidden="true">
            <g transform="rotate(-20 400 254)" fill="none" stroke="white">
              <ellipse cx="400" cy="254" rx="385" ry="149" strokeWidth="1.5" />
              <ellipse cx="400" cy="254" rx="411" ry="168" opacity=".55" strokeDasharray="3 9" />
              <g fill="white"><circle cx="62" cy="183" r="5"/><circle cx="710" cy="342" r="5"/></g>
            </g>
          </svg>
          <div className="studio-product">
            <ShoeStage variant={variant} controls={model} onLive={setLive} onTurn={setTurned} />
          </div>
          <div className="studio-tools campaign-detail">
            {live && !reduced && (
              <button className="rotate-hint" onClick={() => turned ? model.current?.reset() : model.current?.rotate(Math.PI / 2)}
                aria-label={turned ? 'Reset 3D view' : 'Rotate sneaker 90 degrees'}>
                {turned ? <RotateCcw /> : <Rotate3D />} {turned ? 'Reset view' : 'Drag to rotate'}
              </button>
            )}
            <div className="finish-picker" role="group" aria-label="Sneaker colour">
              <span className="finish-name" aria-live="polite">{cw.name}</span>
              {COLORWAYS.map((c, i) => (
                <button key={c.id} aria-label={c.name} aria-pressed={variant === i} title={c.name}
                  onClick={() => choose(i)}>
                  <img src={c.poster} alt="" draggable="false" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
