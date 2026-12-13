import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Rotate3D, RotateCcw } from 'lucide-react';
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
    setTurned(false);
    model.current?.reset();
  };
  return (
    <section ref={root} className="campaign sneaker-campaign" aria-labelledby="campaign-title"
      style={{ '--finish': cw.accent, '--sky': cw.sky }} data-finish={cw.id}>
      <div className="container-app campaign-grid">
        <div className="campaign-copy">
          <p className="campaign-detail campaign-label">Sneaker collection</p>
          <h1 id="campaign-title">
            <span className="campaign-line"><span>Own your</span></span>{' '}
            <span className="campaign-line"><span>stride.</span></span>
          </h1>
          <p className="campaign-detail campaign-description">Explore everyday sneakers in three colours, then find your next pair.</p>
          <div className="campaign-detail campaign-actions">
            <Link to="/products?q=sneakers">Shop sneakers</Link>
            <Link to="/products">Shop all</Link>
          </div>
        </div>
        <div className="studio">
          <div className="orbit" aria-hidden="true">
            <div className="studio-sky" />
            <svg viewBox="0 0 640 540">
              <g fill="none" stroke="currentColor" transform="rotate(-27 320 270)">
                <ellipse cx="320" cy="270" rx="357" ry="147" opacity=".7" />
                <ellipse cx="320" cy="270" rx="376" ry="163" strokeDasharray="4 9" opacity=".7" />
                <circle fill="currentColor" cx="55" cy="172" r="6" />
                <circle fill="currentColor" cx="585" cy="368" r="6" />
              </g>
            </svg>
          </div>
          <div className="studio-product">
            <ShoeStage variant={variant} controls={model} onLive={setLive} onTurn={setTurned} />
          </div>
          <div className="studio-tools campaign-detail">
            <div className="finish-control">
              <button aria-label="Previous colour" onClick={() => choose((variant + COLORWAYS.length - 1) % COLORWAYS.length)}><ChevronLeft /></button>
              <span className="finish-name" aria-live="polite">{cw.name}</span>
              <button aria-label="Next colour" onClick={() => choose((variant + 1) % COLORWAYS.length)}><ChevronRight /></button>
            </div>
            {live && !reduced && (
              <button className="rotate-hint" onClick={() => turned ? model.current?.reset() : model.current?.rotate(Math.PI / 2)}
                aria-label={turned ? 'Reset 3D view' : 'Rotate sneaker 90 degrees'}>
                {turned ? <RotateCcw /> : <Rotate3D />} {turned ? 'Reset view' : 'Drag to rotate'}
              </button>
            )}
            <div className="finish-picker" role="group" aria-label="Sneaker colour">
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
