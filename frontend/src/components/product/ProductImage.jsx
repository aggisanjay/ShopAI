import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '../../lib/utils.js';

// When a CDN thumbnail expires, try the product's own gallery before showing a placeholder.
export default function ProductImage({ src, alternatives = [], alt = '', className, ...props }) {
  const [failed, setFailed] = useState([]);
  const image = [src, ...(alternatives || [])].find((url) => url && !failed.includes(url));
  if (!image) {
    return (
      <span className={cn(className, 'grid place-items-center bg-obsidian-800 text-obsidian-400')}
        role="img" aria-label={alt ? `Image unavailable for ${alt}` : 'Image unavailable'}>
        <ImageOff size={23} strokeWidth={1.5} aria-hidden />
      </span>
    );
  }
  return <img src={image} alt={alt} className={className} {...props}
    onError={() => setFailed((previous) => [...previous, image])} />;
}
