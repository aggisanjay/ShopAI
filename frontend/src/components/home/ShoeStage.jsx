import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { COLORWAYS } from '../../config/site.js';

const ShoeScene = lazy(() => import('../three/ShoeScene.jsx'));

// Loading errors from the GLB, its decoder or WebGL stay local to the viewer.
class ViewerBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function supported() {
  if (navigator.connection?.saveData || navigator.deviceMemory <= 1) return false;
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
  } catch { return false; }
}

export default function ShoeStage({ variant, controls, onLive, onTurn }) {
  const reduced = useReducedMotion();
  const [capable, setCapable] = useState(false);
  const [ready, setReady] = useState(false);
  const stage = useRef(null);
  const [visible, setVisible] = useState(true);
  const fail = useCallback(() => { setCapable(false); setReady(false); }, []);
  const show = useCallback(() => setReady(true), []);

  useEffect(() => {
    if (!reduced) setCapable(supported());
    else fail();
  }, [reduced, fail]);
  useEffect(() => { onLive(ready); }, [onLive, ready]);
  useEffect(() => {
    if (!capable || ready) return;
    const timer = setTimeout(fail, 18000);
    return () => clearTimeout(timer);
  }, [capable, ready, fail]);
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(stage.current);
    return () => io.disconnect();
  }, []);

  const label = `${COLORWAYS[variant].name} sneaker`;
  return (
    <div ref={stage} data-stage="" data-ready={ready} className="studio-stage">
      {COLORWAYS.map((color, i) => (
        <img key={color.id} className={`studio-poster${i === variant ? ' is-active' : ''}`}
          src={color.poster} alt={!ready && variant === i ? label : ''} width="1200" height="595"
          fetchpriority={i === 0 ? 'high' : 'low'} draggable="false" />
      ))}
      {capable && (
        <div className="studio-live" tabIndex={ready ? 0 : -1} role="group"
          aria-label={`${label}. Use left and right arrows to turn, Home to reset.`}
          onKeyDown={(e) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) return;
            e.preventDefault();
            if (e.key === 'Home') controls.current?.reset();
            else controls.current?.rotate(e.key === 'ArrowLeft' ? -.5 : .5);
          }}>
          <ViewerBoundary onFailure={fail}>
            <Suspense fallback={null}>
              <ShoeScene variant={variant} controls={controls} onTurn={onTurn}
                visible={visible} onReady={show} onFailure={fail} />
            </Suspense>
          </ViewerBoundary>
        </div>
      )}
    </div>
  );
}
