# ShopAI storefront

![ShopAI with the Midnight blue sneaker and the category strip](docs/shopai-studio.webp)

The homepage features a rotatable sneaker, three material finishes and a direct link to the sneaker search results. The sneaker is a campaign model. The products, inventory and prices come from the store API.

## Run locally

Use Node.js 20 or 22 and npm. Run these commands in the frontend directory.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Set `VITE_API_URL` to your backend URL including `/api`. Without a value, the frontend uses same-origin `/api`. Use a Stripe test publishable key to test checkout. Never put private keys in frontend configuration.

Build with `npm run build` and test the new build with `npm run preview`. For deployment, set the base directory to `frontend`, run the build and publish the generated `dist` directory. Rebuild from source for each release. The deployment needs a single-page app fallback for direct product links. Netlify can use the existing `public/_redirects` file.

## Design and controls

- The hero in `src/components/home/Hero.jsx` uses a scoped GSAP timeline for its entrance and colour changes. The theme and responsive layout live in `src/studio.css`.
- Drag the shoe horizontally, use the rotation button or focus the shoe and press the arrow keys. Home resets the view. The local GLB model and Draco decoder load separately from the initial page. Three.js renders on demand and pauses off screen.
- Reduced motion, Save-Data, limited memory or unavailable WebGL switch to static views of the same three finishes. Keep the poster paths and material order in `src/config/site.js` in sync with the GLB.
- The catalog preserves search, sorting and filters in the URL. Product images try other photos from the same product when a thumbnail fails. Use Ctrl+K or ⌘K for search.
- Public pages open during session restoration. Account, checkout and admin routes wait for the existing session checks.

## Quick verification

Run `node --test tests/*.test.js` to check subtotal, discount, shipping and tax estimates against the pricing rules in the order service. The server sets the final order amount.

1. Change each finish, drag the model, then reset it with Home. Repeat with reduced motion enabled and verify that each finish has a poster.
2. Open the sneaker results. Try Quick view and Add to bag as a guest. Check the sign-in prompt and Escape.
3. On a phone, open a department, change a filter and open a product. Check the gallery and buy controls.
4. With a test shopper, add a product, change the quantity and review the checkout page. Use test integrations if checking payments.
5. Simulate an unavailable catalog. Verify that the category links, hero and retry control remain available.

## Credits

The [Materials Variants Shoe](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe) model © 2021 Shopify is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The storefront changes the presentation, lighting and viewing angle. Keep the footer attribution.

Campaign and department photographs were resized and compressed from Unsplash. Original images include the [sky](https://images.unsplash.com/photo-1601297183305-6df142704ea2), [headphones](https://images.unsplash.com/photo-1505740420928-5e560c06d30e), [fashion](https://images.unsplash.com/photo-1515886657613-9f3515b0c78f), [sofa](https://images.unsplash.com/photo-1555041469-a586c61ea9bc), [fitness](https://images.unsplash.com/photo-1517836357463-d25dfeac3438), [skincare](https://images.unsplash.com/photo-1620916566398-39f1143ab7be) and [books](https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c).
