
import React, { useEffect, useMemo, useState } from "react";
import "./style.css";

const initialProducts = [
  { id: 1, name: "MacBook Pro 14", sku: "ELEC-001", category: "Electronics", price: 1899, quantity: 15, minStock: 5, supplier: "Apple Inc." },
  { id: 2, name: "Wireless Mouse", sku: "ACC-002", category: "Accessories", price: 35, quantity: 42, minStock: 10, supplier: "Logitech" },
  { id: 3, name: "Mechanical Keyboard", sku: "ACC-003", category: "Accessories", price: 89, quantity: 4, minStock: 8, supplier: "Keychron" },
  { id: 4, name: "Samsung Monitor", sku: "ELEC-004", category: "Electronics", price: 350, quantity: 0, minStock: 5, supplier: "Samsung" },
  { id: 5, name: "Office Chair", sku: "FURN-005", category: "Furniture", price: 220, quantity: 12, minStock: 4, supplier: "Office Plus" },
  { id: 6, name: "USB-C Hub", sku: "ACC-006", category: "Accessories", price: 45, quantity: 3, minStock: 10, supplier: "Anker" },
  { id: 7, name: "Standing Desk", sku: "FURN-007", category: "Furniture", price: 450, quantity: 9, minStock: 3, supplier: "FlexiSpot" },
  { id: 8, name: "Webcam HD", sku: "ELEC-008", category: "Electronics", price: 75, quantity: 20, minStock: 5, supplier: "Logitech" }
];

const initialCategories = [
  "Electronics",
  "Accessories",
  "Furniture",
  "Stationery"
];

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [products, setProducts] = useState(
    () => readStorage("inventory_products", initialProducts)
  );

  const [categories, setCategories] = useState(
    () => readStorage("inventory_categories", initialCategories)
  );

  const [activities, setActivities] = useState(
    () => readStorage("inventory_activities", [])
  );

  const [page, setPage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [stockFilter, setStockFilter] = useState("All");
  const [modal, setModal] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("inventory_products", JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem("inventory_categories", JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem("inventory_activities", JSON.stringify(activities));
  }, [activities]);

  const stats = useMemo(() => {
    const totalUnits = products.reduce((s, p) => s + Number(p.quantity), 0);
    const totalValue = products.reduce((s, p) => s + p.price * p.quantity, 0);
    const lowStock = products.filter(
      p => p.quantity > 0 && p.quantity <= p.minStock
    ).length;
    const outOfStock = products.filter(p => p.quantity === 0).length;

    return {
      products: products.length,
      totalUnits,
      totalValue,
      lowStock,
      outOfStock
    };
  }, [products]);

  const filteredProducts = products.filter(p => {
    const term = search.toLowerCase();

    const matchesSearch =
      p.name.toLowerCase().includes(term) ||
      p.sku.toLowerCase().includes(term) ||
      p.supplier.toLowerCase().includes(term);

    const matchesCategory =
      categoryFilter === "All" || p.category === categoryFilter;

    const matchesStock =
      stockFilter === "All" ||
      (stockFilter === "Low Stock" && p.quantity > 0 && p.quantity <= p.minStock) ||
      (stockFilter === "Out of Stock" && p.quantity === 0) ||
      (stockFilter === "In Stock" && p.quantity > p.minStock);

    const matchesPage =
      page !== "Low Stock" ||
      (p.quantity > 0 && p.quantity <= p.minStock);

    return matchesSearch && matchesCategory && matchesStock && matchesPage;
  });

  function addActivity(action, product, amount) {
    setActivities(old => [
      {
        id: Date.now(),
        action,
        product: product.name,
        amount,
        date: new Date().toLocaleString()
      },
      ...old
    ].slice(0, 30));
  }

  function saveProduct(form) {
    const quantity = Math.max(0, Number(form.quantity));
    const price = Math.max(0, Number(form.price));
    const minStock = Math.max(0, Number(form.minStock));

    if (form.id) {
      const oldProduct = products.find(p => p.id === form.id);
      const updated = {
        ...form,
        price,
        quantity,
        minStock
      };

      setProducts(old => old.map(p => p.id === form.id ? updated : p));

      if (oldProduct.quantity !== quantity) {
        addActivity("Stock adjusted", updated, quantity - oldProduct.quantity);
      }
    } else {
      const newProduct = {
        ...form,
        id: Date.now(),
        price,
        quantity,
        minStock
      };

      setProducts(old => [newProduct, ...old]);
      addActivity("Product added", newProduct, quantity);
    }

    setModal(null);
  }

  function deleteProduct(product) {
    if (!window.confirm(`Delete ${product.name}?`)) return;

    setProducts(old => old.filter(p => p.id !== product.id));
    addActivity("Product deleted", product, -product.quantity);
  }

  function updateStock(product, amount, type) {
    const newQuantity = type === "Stock In"
      ? product.quantity + amount
      : product.quantity - amount;

    if (newQuantity < 0) {
      alert("Not enough stock available!");
      return;
    }

    setProducts(old => old.map(p =>
      p.id === product.id ? { ...p, quantity: newQuantity } : p
    ));

    addActivity(type, product, type === "Stock In" ? amount : -amount);
    setModal(null);
  }

  function addCategory(name) {
    const clean = name.trim();

    if (!clean || categories.some(c => c.toLowerCase() === clean.toLowerCase())) {
      return false;
    }

    setCategories(old => [...old, clean]);
    return true;
  }

  const navigation = [
    { name: "Dashboard", icon: "▦" },
    { name: "Products", icon: "▤" },
    { name: "Low Stock", icon: "⚠" },
    { name: "Categories", icon: "▣" },
    { name: "Activity", icon: "◷" }
  ];

  return (
    <div className="app">

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">I</div>
          <span>StockFlow</span>
        </div>

        <p className="nav-title">MAIN MENU</p>

        {navigation.map(item => (
          <button
            key={item.name}
            className={`nav-item ${page === item.name ? "active" : ""}`}
            onClick={() => {
              setPage(item.name);
              setSidebarOpen(false);
              setSearch("");
              setStockFilter("All");
              setCategoryFilter("All");
            }}
          >
            <span>{item.icon}</span>
            {item.name}
            {item.name === "Low Stock" && stats.lowStock > 0 &&
              <span className="nav-count">{stats.lowStock}</span>}
          </button>
        ))}

        <div className="sidebar-footer">
          <div className="profile">
            <div className="avatar">AD</div>
            <div>
              <strong>Admin User</strong>
              <small>Administrator</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main">

        <header className="topbar">
          <button className="menu-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}>☰</button>

          <div>
            <h2>{page}</h2>
            <small>Inventory management system</small>
          </div>

          <button className="primary-btn"
            onClick={() => setModal({ type: "product" })}>
            + Add Product
          </button>
        </header>

        {page === "Dashboard" && (
          <>
            <section className="welcome">
              <div>
                <h1>Inventory Overview 👋</h1>
                <p>Monitor your inventory and stock performance.</p>
              </div>
              <span className="date-label">
                {new Date().toLocaleDateString()}
              </span>
            </section>

            <section className="stats-grid">
              <Stat title="Total Products" value={stats.products}
                icon="▤" color="purple" />
              <Stat title="Total Units" value={stats.totalUnits.toLocaleString()}
                icon="▦" color="blue" />
              <Stat title="Inventory Value"
                value={`$${stats.totalValue.toLocaleString()}`}
                icon="$" color="green" />
              <Stat title="Low Stock Items" value={stats.lowStock}
                icon="⚠" color="orange" />
            </section>

            <div className="dashboard-grid">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Recent Products</h3>
                    <p>Recently added inventory items</p>
                  </div>
                  <button className="text-btn"
                    onClick={() => setPage("Products")}>
                    View All →
                  </button>
                </div>

                <ProductTable
                  products={products.slice(0, 5)}
                  onEdit={p => setModal({ type: "product", product: p })}
                  onDelete={deleteProduct}
                  onStock={p => setModal({ type: "stock", product: p })}
                />
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Stock Alerts</h3>
                    <p>Products requiring attention</p>
                  </div>
                  <span className="alert-number">{stats.lowStock + stats.outOfStock}</span>
                </div>

                {products.filter(p =>
                  p.quantity <= p.minStock
                ).map(p => (
                  <div className="alert-item" key={p.id}>
                    <div>
                      <strong>{p.name}</strong>
                      <small>{p.sku}</small>
                    </div>
                    <span className={p.quantity === 0 ? "out-text" : "low-text"}>
                      {p.quantity === 0 ? "Out of stock" : `${p.quantity} left`}
                    </span>
                  </div>
                ))}

                {stats.lowStock + stats.outOfStock === 0 &&
                  <p className="empty">All stock levels are healthy!</p>}
              </section>
            </div>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent Activity</h3>
                  <p>Latest inventory transactions</p>
                </div>
                <button className="text-btn"
                  onClick={() => setPage("Activity")}>
                  View All →
                </button>
              </div>
              <ActivityTable activities={activities.slice(0, 5)} />
            </section>
          </>
        )}

        {(page === "Products" || page === "Low Stock") && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h3>{page === "Low Stock" ? "Low Stock Products" : "All Products"}</h3>
                <p>Manage and monitor your inventory</p>
              </div>
              <button className="primary-btn"
                onClick={() => setModal({ type: "product" })}>
                + Add Product
              </button>
            </div>

            <div className="toolbar">
              <input
                placeholder="Search product name, SKU or supplier..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              <select value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}>
                <option value="All">All Categories</option>
                {categories.map(c => <option key={c}>{c}</option>)}
              </select>

              <select value={stockFilter}
                onChange={e => setStockFilter(e.target.value)}>
                <option value="All">All Stock</option>
                <option>In Stock</option>
                <option>Low Stock</option>
                <option>Out of Stock</option>
              </select>
            </div>

            <ProductTable
              products={filteredProducts}
              onEdit={p => setModal({ type: "product", product: p })}
              onDelete={deleteProduct}
              onStock={p => setModal({ type: "stock", product: p })}
            />

            <p className="results">
              Showing {filteredProducts.length} of {products.length} products
            </p>
          </section>
        )}

        {page === "Categories" && (
          <Categories
            categories={categories}
            products={products}
            onAdd={addCategory}
            onDelete={name => {
              if (products.some(p => p.category === name)) {
                alert("Move or delete the products in this category first.");
                return;
              }
              if (window.confirm(`Delete ${name}?`)) {
                setCategories(old => old.filter(c => c !== name));
              }
            }}
          />
        )}

        {page === "Activity" && (
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h3>Inventory Activity</h3>
                <p>History of inventory operations</p>
              </div>
            </div>
            <ActivityTable activities={activities} />
          </section>
        )}

        <footer>© 2026 StockFlow · Inventory Management</footer>
      </main>

      {modal && (
        <div className="modal-backdrop"
          onClick={() => setModal(null)}>
          <div className="modal"
            onClick={e => e.stopPropagation()}>
            <button className="close-btn"
              onClick={() => setModal(null)}>×</button>

            {modal.type === "product" ? (
              <ProductForm
                product={modal.product}
                categories={categories}
                onSave={saveProduct}
                onCancel={() => setModal(null)}
              />
            ) : (
              <StockModal
                product={modal.product}
                onSave={updateStock}
                onCancel={() => setModal(null)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ title, value, icon, color }) {
  return (
    <div className="stat-card">
      <div>
        <p>{title}</p>
        <h2>{value}</h2>
      </div>
      <div className={`stat-icon ${color}`}>{icon}</div>
    </div>
  );
}

function ProductTable({ products, onEdit, onDelete, onStock }) {
  if (!products.length) {
    return <p className="empty">No products found.</p>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>PRODUCT</th>
            <th>SKU</th>
            <th>CATEGORY</th>
            <th>PRICE</th>
            <th>QUANTITY</th>
            <th>STOCK STATUS</th>
            <th>ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {products.map(p => {
            const status = p.quantity === 0
              ? "Out of Stock"
              : p.quantity <= p.minStock
              ? "Low Stock" : "In Stock";

            return (
              <tr key={p.id}>
                <td><strong>{p.name}</strong><small>{p.supplier}</small></td>
                <td>{p.sku}</td>
                <td>{p.category}</td>
                <td>${p.price.toLocaleString()}</td>
                <td>{p.quantity}</td>
                <td>
                  <span className={`status ${status.toLowerCase().replaceAll(" ", "-")}`}>
                    {status}
                  </span>
                </td>
                <td>
                  <div className="actions">
                    <button title="Edit" onClick={() => onEdit(p)}>✎</button>
                    <button title="Stock In/Out" onClick={() => onStock(p)}>⇄</button>
                    <button title="Delete" className="delete"
                      onClick={() => onDelete(p)}>×</button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ProductForm({ product, categories, onSave, onCancel }) {
  const [form, setForm] = useState({
    id: product?.id || null,
    name: product?.name || "",
    sku: product?.sku || "",
    category: product?.category || categories[0] || "",
    price: product?.price ?? "",
    quantity: product?.quantity ?? "",
    minStock: product?.minStock ?? 5,
    supplier: product?.supplier || ""
  });

  const update = (key, value) =>
    setForm(old => ({ ...old, [key]: value }));

  return (
    <form onSubmit={e => {
      e.preventDefault();
      onSave(form);
    }}>
      <h3>{product ? "Edit Product" : "Add New Product"}</h3>
      <p className="form-subtitle">Enter your product information.</p>

      <label>Product Name</label>
      <input required maxLength="100"
        value={form.name}
        onChange={e => update("name", e.target.value)}
        placeholder="Product name" />

      <div className="form-row">
        <div>
          <label>SKU</label>
          <input required value={form.sku}
            onChange={e => update("sku", e.target.value)}
            placeholder="PRD-001" />
        </div>
        <div>
          <label>Category</label>
          <select required value={form.category}
            onChange={e => update("category", e.target.value)}>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div>
          <label>Unit Price ($)</label>
          <input type="number" min="0" step="0.01" required
            value={form.price}
            onChange={e => update("price", e.target.value)} />
        </div>
        <div>
          <label>Quantity</label>
          <input type="number" min="0" step="1" required
            value={form.quantity}
            onChange={e => update("quantity", e.target.value)} />
        </div>
      </div>

      <div className="form-row">
        <div>
          <label>Minimum Stock</label>
          <input type="number" min="0" required
            value={form.minStock}
            onChange={e => update("minStock", e.target.value)} />
        </div>
        <div>
          <label>Supplier</label>
          <input required value={form.supplier}
            onChange={e => update("supplier", e.target.value)} />
        </div>
      </div>

      <div className="form-actions">
        <button type="button" className="secondary-btn"
          onClick={onCancel}>Cancel</button>
        <button className="primary-btn">Save Product</button>
      </div>
    </form>
  );
}

function StockModal({ product, onSave, onCancel }) {
  const [type, setType] = useState("Stock In");
  const [amount, setAmount] = useState(1);

  return (
    <div>
      <h3>Update Stock</h3>
      <p className="form-subtitle">{product.name} · {product.sku}</p>

      <div className="stock-current">
        Current Quantity <strong>{product.quantity} units</strong>
      </div>

      <label>Transaction Type</label>
      <select value={type} onChange={e => setType(e.target.value)}>
        <option>Stock In</option>
        <option>Stock Out</option>
      </select>

      <label>Quantity</label>
      <input type="number" min="1" step="1"
        value={amount}
        onChange={e => setAmount(Math.max(1, Number(e.target.value)))} />

      <div className="form-actions">
        <button className="secondary-btn" onClick={onCancel}>Cancel</button>
        <button className="primary-btn"
          onClick={() => onSave(product, Number(amount), type)}>
          Confirm Transaction
        </button>
      </div>
    </div>
  );
}

function Categories({ categories, products, onAdd, onDelete }) {
  const [name, setName] = useState("");

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h3>Product Categories</h3>
          <p>Organize your inventory products</p>
        </div>
      </div>

      <form className="category-form"
        onSubmit={e => {
          e.preventDefault();
          if (onAdd(name)) setName("");
          else alert("Please enter a unique category name.");
        }}>
        <input placeholder="New category name..."
          value={name}
          onChange={e => setName(e.target.value)} />
        <button className="primary-btn">+ Add Category</button>
      </form>

      <div className="category-grid">
        {categories.map(c => (
          <div className="category-card" key={c}>
            <div className="category-icon">▣</div>
            <div>
              <strong>{c}</strong>
              <small>{products.filter(p => p.category === c).length} products</small>
            </div>
            <button className="delete-category"
              onClick={() => onDelete(c)}>×</button>
          </div>
        ))}
      </div>
    </section>
  );
}

function ActivityTable({ activities }) {
  if (!activities.length) {
    return <p className="empty">No inventory activity recorded yet.</p>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>ACTION</th>
            <th>PRODUCT</th>
            <th>QUANTITY CHANGE</th>
            <th>DATE</th>
          </tr>
        </thead>
        <tbody>
          {activities.map(a => (
            <tr key={a.id}>
              <td><strong>{a.action}</strong></td>
              <td>{a.product}</td>
              <td className={a.amount >= 0 ? "positive" : "negative"}>
                {a.amount > 0 ? "+" : ""}{a.amount}
              </td>
              <td>{a.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
