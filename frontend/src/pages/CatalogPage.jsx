import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CatalogPage() {
  const { user, pushNotification, refreshCart } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    vendor: '',
    minPrice: '',
    maxPrice: '',
    sort: 'newest',
    page: 1
  });

  useEffect(() => {
    Promise.all([api.get('/meta/categories'), api.get('/meta/vendors')])
      .then(([catRes, venRes]) => {
        setCategories(catRes.data.categories);
        setVendors(venRes.data.vendors);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = { ...filters, limit: 6 };
    api
      .get('/products', { params })
      .then((res) => {
        setProducts(res.data.products);
        setPagination(res.data.pagination);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filters]);

  async function handleAddToCart(productId, productName) {
    if (!user) {
      pushNotification('Sign in required', 'Please login as a customer to add hardware to cart.', 'warning');
      return;
    }
    try {
      await api.post('/cart/items', { productId, quantity: 1 });
      refreshCart();
      pushNotification('Added to Cart', `${productName} added to your shopping cart.`, 'success');
    } catch (err) {
      pushNotification('Cart Error', err.response?.data?.message || 'Unable to add item', 'error');
    }
  }

  return (
    <section className="container">
      <div className="page-header">
        <h1>PC Hardware Marketplace</h1>
        <p>Multi-vendor inventory with real-time logistics tracking</p>
      </div>

      <div className="filter-bar" role="search">
        <input
          type="search"
          aria-label="Search hardware"
          placeholder="Search GPU, CPU, RAM, SKU..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <select
          aria-label="Filter by category"
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by vendor"
          value={filters.vendor}
          onChange={(e) => setFilters({ ...filters, vendor: e.target.value, page: 1 })}
        >
          <option value="">All Vendors</option>
          {vendors.map((v) => (
            <option key={v._id} value={v._id}>
              {v.companyName} ({v.warehouseCity})
            </option>
          ))}
        </select>
        <input
          type="number"
          aria-label="Minimum price"
          placeholder="Min EGP"
          value={filters.minPrice}
          onChange={(e) => setFilters({ ...filters, minPrice: e.target.value, page: 1 })}
        />
        <input
          type="number"
          aria-label="Maximum price"
          placeholder="Max EGP"
          value={filters.maxPrice}
          onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value, page: 1 })}
        />
        <select
          aria-label="Sort products"
          value={filters.sort}
          onChange={(e) => setFilters({ ...filters, sort: e.target.value, page: 1 })}
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="rating">Top Rated</option>
        </select>
      </div>

      {loading ? (
        <p>Loading hardware inventory...</p>
      ) : products.length === 0 ? (
        <p>No hardware matches your criteria.</p>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <article key={product._id} className="product-card">
              <img src={product.imageUrl} alt={product.name} className="product-img" />
              <div className="product-body">
                <div className="product-meta">
                  <span className="badge">{product.category?.name}</span>
                  <span className="sku">{product.sku}</span>
                </div>
                <h2>{product.name}</h2>
                <p className="desc">{product.description}</p>
                <p className="vendor-line">
                  Vendor: {product.vendor?.companyName} ({product.vendor?.warehouseCity})
                </p>
                <div className="product-footer">
                  <div>
                    <strong className="price">{Number(product.price).toLocaleString()} EGP</strong>
                    <span className={product.stock <= product.lowStockThreshold ? 'stock-low' : 'stock-ok'}>
                      {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={product.stock === 0 || (user && user.role === 'vendor')}
                    onClick={() => handleAddToCart(product._id, product.name)}
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="pagination">
        <button
          type="button"
          className="btn btn-outline"
          disabled={pagination.page <= 1}
          onClick={() => setFilters({ ...filters, page: pagination.page - 1 })}
        >
          Previous
        </button>
        <span>
          Page {pagination.page} of {pagination.totalPages} ({pagination.total} items)
        </span>
        <button
          type="button"
          className="btn btn-outline"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => setFilters({ ...filters, page: pagination.page + 1 })}
        >
          Next
        </button>
      </div>
    </section>
  );
}