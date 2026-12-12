import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function VendorPortalPage() {
  const { pushNotification } = useAuth();
  const [shipments, setShipments] = useState([]);
  const [products, setProducts] = useState([]);
  const [restockAmounts, setRestockAmounts] = useState({});
  const [priceInputs, setPriceInputs] = useState({});
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [userRole, setUserRole] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [form, setForm] = useState({
    name: '',
    sku: '',
    brand: '',
    description: '',
    price: '',
    stock: '',
    category: '',
    vendor: ''
  });

  async function loadPortalData() {
    const [meRes, shipRes, catRes, venRes] = await Promise.all([
      api.get('/auth/me'),
      api.get('/orders/fulfillment'),
      api.get('/meta/categories'),
      api.get('/meta/vendors')
    ]);

    const currentUser = meRes.data.user;
    setUserRole(currentUser.role);

    const productParams = { limit: 50 };
    if (currentUser.role === 'vendor' && currentUser.vendor) {
      productParams.vendor = currentUser.vendor._id;
    }
    const prodRes = await api.get('/products', { params: productParams });

    setProducts(prodRes.data.products);
    setShipments(shipRes.data.shipments);
    setCategories(catRes.data.categories);
    setVendors(venRes.data.vendors);

    setForm((prev) => ({
      ...prev,
      category: prev.category || (catRes.data.categories[0]?._id || ''),
      vendor: prev.vendor || (venRes.data.vendors[0]?._id || '')
    }));
  }

  useEffect(() => {
    loadPortalData().catch(() => {});
  }, []);

  async function handleStatusChange(shipmentId, status) {
    try {
      await api.patch(`/orders/shipments/${shipmentId}`, { status, location: 'Vendor Warehouse' });
      pushNotification('Fulfillment Updated', `Shipment marked as ${status}.`, 'success');
      loadPortalData();
    } catch (err) {
      pushNotification('Error', err.response?.data?.message || 'Status update failed', 'error');
    }
  }

  async function handleUpdatePrice(product) {
    const rawValue = priceInputs[product._id] !== undefined ? priceInputs[product._id] : product.price;
    const newPrice = Number(rawValue);
    if (!newPrice || newPrice < 1) {
      pushNotification('Invalid Price', 'Enter a valid price of 1 EGP or more.', 'warning');
      return;
    }
    try {
      await api.put(`/products/${product._id}`, { price: newPrice });
      pushNotification('Price Updated', `${product.name} price updated to ${newPrice.toLocaleString()} EGP.`, 'success');
      setPriceInputs((prev) => {
        const next = { ...prev };
        delete next[product._id];
        return next;
      });
      loadPortalData();
    } catch (err) {
      pushNotification('Update Failed', err.response?.data?.message || 'Unable to update price', 'error');
    }
  }

  async function handleAddStock(product) {
    const addQty = Number(restockAmounts[product._id] || 1);
    if (!addQty || addQty < 1) {
      pushNotification('Invalid Quantity', 'Enter a quantity of 1 or more.', 'warning');
      return;
    }
    try {
      const nextStock = Number(product.stock) + addQty;
      await api.put(`/products/${product._id}`, { stock: nextStock });
      pushNotification('Stock Updated', `${product.name} stock increased to ${nextStock}.`, 'success');
      setRestockAmounts((prev) => ({ ...prev, [product._id]: '' }));
      loadPortalData();
    } catch (err) {
      pushNotification('Restock Failed', err.response?.data?.message || 'Unable to update stock', 'error');
    }
  }

  async function handleCreateProduct(e) {
    e.preventDefault();
    try {
      const fd = new FormData();
      Object.keys(form).forEach((key) => {
        if (form[key] !== '') {
          fd.append(key, form[key]);
        }
      });
      if (imageFile) {
        fd.append('image', imageFile);
      }
      await api.post('/products', fd);
      pushNotification('Product Added', `${form.name} listed in inventory.`, 'success');
      setForm({
        name: '',
        sku: '',
        brand: '',
        description: '',
        price: '',
        stock: '',
        category: categories[0]?._id || '',
        vendor: vendors[0]?._id || ''
      });
      setImageFile(null);
      loadPortalData();
    } catch (err) {
      pushNotification('Error', err.response?.data?.message || 'Creation failed', 'error');
    }
  }

  return (
    <section className="container">
      <h1>Vendor Logistics & Fulfillment Portal</h1>

      <div className="card">
        <h2>Manage Existing Inventory, Pricing & Restock</h2>
        {products.length === 0 ? (
          <p>No products found in inventory.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Price (EGP)</th>
                  <th>Current Stock</th>
                  <th>Add to Stock</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p._id}>
                    <td>{p.name}</td>
                    <td>{p.sku}</td>
                    <td>
                      <div className="qty-controls">
                        <input
                          type="number"
                          min="1"
                          aria-label={`Price for ${p.name}`}
                          style={{ width: '105px' }}
                          value={priceInputs[p._id] !== undefined ? priceInputs[p._id] : p.price}
                          onChange={(e) =>
                            setPriceInputs((prev) => ({ ...prev, [p._id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => handleUpdatePrice(p)}
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className={p.stock <= p.lowStockThreshold ? 'stock-low' : 'stock-ok'}>
                        {p.stock} units
                      </span>
                    </td>
                    <td>
                      <div className="qty-controls">
                        <input
                          type="number"
                          min="1"
                          placeholder="1"
                          aria-label={`Quantity to add for ${p.name}`}
                          style={{ width: '80px' }}
                          value={restockAmounts[p._id] ?? ''}
                          onChange={(e) =>
                            setRestockAmounts((prev) => ({ ...prev, [p._id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleAddStock(p)}
                        >
                          + Add Stock
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="two-col">
        <div className="card">
          <h2>Order Fulfillment Queue</h2>
          {shipments.length === 0 ? (
            <p>No active shipments in queue.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Tracking</th>
                    <th>Order</th>
                    <th>Status</th>
                    <th>Update</th>
                  </tr>
                </thead>
                <tbody>
                  {shipments.map((s) => (
                    <tr key={s._id}>
                      <td>{s.trackingCode}</td>
                      <td>{s.order?.orderNumber}</td>
                      <td>
                        <span className="badge">{s.status}</span>
                      </td>
                      <td>
                        <select
                          aria-label={`Update status for ${s.trackingCode}`}
                          value={s.status}
                          onChange={(e) => handleStatusChange(s._id, e.target.value)}
                        >
                          <option value="queued">queued</option>
                          <option value="picking">picking</option>
                          <option value="packed">packed</option>
                          <option value="dispatched">dispatched</option>
                          <option value="in_transit">in_transit</option>
                          <option value="delivered">delivered</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <form className="card" onSubmit={handleCreateProduct}>
          <h2>Add PC Hardware Inventory</h2>
          <label htmlFor="p-name">Product Name</label>
          <input
            id="p-name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <label htmlFor="p-sku">SKU</label>
          <input
            id="p-sku"
            required
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
          />
          <label htmlFor="p-brand">Brand</label>
          <input
            id="p-brand"
            required
            value={form.brand}
            onChange={(e) => setForm({ ...form, brand: e.target.value })}
          />
          <label htmlFor="p-cat">Category</label>
          <select
            id="p-cat"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          {userRole === 'admin' && (
            <>
              <label htmlFor="p-vendor">Vendor</label>
              <select
                id="p-vendor"
                value={form.vendor}
                onChange={(e) => setForm({ ...form, vendor: e.target.value })}
              >
                {vendors.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.companyName}
                  </option>
                ))}
              </select>
            </>
          )}
          <label htmlFor="p-price">Price (EGP)</label>
          <input
            id="p-price"
            type="number"
            min="1"
            required
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />
          <label htmlFor="p-stock">Initial Stock</label>
          <input
            id="p-stock"
            type="number"
            min="0"
            required
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })}
          />
          <label htmlFor="p-desc">Description</label>
          <textarea
            id="p-desc"
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <label htmlFor="p-img">Product Image (Cloudinary Upload)</label>
          <input
            id="p-img"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => setImageFile(e.target.files[0])}
          />
          <button type="submit" className="btn btn-primary full-width">
            Publish Product
          </button>
        </form>
      </div>
    </section>
  );
}