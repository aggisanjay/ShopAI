import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { DEPARTMENTS } from '../../config/site.js';

export default function Departments({ categories }) {
  const list = categories.length ? categories : DEPARTMENTS;
  return (
    <section className="container-app" aria-labelledby="dept-title">
      <div className="collection-title">
        <h2 className="section-title" id="dept-title">Shop by category</h2>
        <Link to="/products">View all <ArrowRight size={17} /></Link>
      </div>
      <div className="departments">
        {list.map((category) => {
          const image = DEPARTMENTS.find((entry) => entry.slug === category.slug)?.image || category.image;
          return (
            <Link key={category._id || category.slug} to={`/products?category=${encodeURIComponent(category.slug || category._id)}`}>
              {image && <img src={image} alt="" onError={(e) => { e.currentTarget.hidden = true; }} />}
              <span>{category.name}<ArrowUpRight /></span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
