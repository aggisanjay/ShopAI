export const SITE = {
  name: 'ShopAI',
  freeShippingThreshold: 500,
  shippingFee: 49,
  navLinks: [
    { to: '/products', label: 'Shop all' },
    { to: '/products?sort=newest', label: 'New arrivals' },
    { to: '/products?sort=trending', label: 'Trending' },
    { to: '/products?isFeatured=true', label: 'Featured' },
  ],
  popularSearches: ['Headphones', 'Sneakers', 'Watch', 'Laptop', 'Kitchen', 'Books'],
};

// These slugs are accepted by ProductService, even before the categories API responds.
export const DEPARTMENTS = [
  ['electronics', 'Electronics'], ['fashion', 'Fashion'], ['home-kitchen', 'Home & Kitchen'],
  ['sports', 'Sports & Fitness'], ['beauty', 'Beauty'], ['books', 'Books'],
].map(([slug, name]) => ({ slug, name, image: `/studio/${slug}.webp` }));

// Keep the order of KHR_materials_variants in shoe.glb.
export const COLORWAYS = [
  { id: 'midnight', name: 'Midnight blue', accent: '#1951ed', sky: '#acd6ff', poster: '/models/shoe-midnight.webp' },
  { id: 'beach', name: 'Rose sand', accent: '#a03f58', sky: '#f9c9c7', poster: '/models/shoe-beach.webp' },
  { id: 'street', name: 'Street red', accent: '#ce1b37', sky: '#bac2d1', poster: '/models/shoe-street.webp' },
];
