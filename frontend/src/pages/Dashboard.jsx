import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Icon from "../components/icons";
import StockModal from "../components/StockModal";
import { Avatar, Button, EmptyState, Skeleton, StatusBadge, StockBadge } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { date, imageUrl, money, number, orderRef, relative } from "../lib/format";
import { useApiResource } from "../lib/hooks";

const HEALTH_COLORS = {
  healthy: "#0f9d76",
  low: "#e0a03a",
  out: "#dc3f45",
};

function Donut({ healthy, low, out }) {
  const total = healthy + low + out;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { key: "healthy", value: healthy, color: HEALTH_COLORS.healthy },
    { key: "low", value: low, color: HEALTH_COLORS.low },
    { key: "out", value: out, color: HEALTH_COLORS.out },
  ];

  let offset = 0;

  return (
    <div className="donut">
      <svg width="118" height="118" viewBox="0 0 100 100" role="img" aria-label="Stock health">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--surface-3)" strokeWidth="13" />
        {total > 0
          ? segments.map((segment) => {
              if (segment.value === 0) return null;
              const length = (segment.value / total) * circumference;
              const dash = `${length} ${circumference - length}`;
              const element = (
                <circle
                  key={segment.key}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth="13"
                  strokeDasharray={dash}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                  transform="rotate(-90 50 50)"
                />
              );
              offset += length;
              return element;
            })
          : null}
        <text
          x="50"
          y="47"
          textAnchor="middle"
          fontSize="17"
          fontWeight="700"
          fill="var(--text)"
          fontFamily="inherit"
        >
          {total === 0 ? "—" : Math.round((healthy / Math.max(total, 1)) * 100) + "%"}
        </text>
        <text x="50" y="62" textAnchor="middle" fontSize="8.5" fill="var(--text-soft)" fontFamily="inherit">
          healthy
        </text>
      </svg>

      <div className="donut-legend">
        {[
          { key: "healthy", label: "In stock", value: healthy, color: HEALTH_COLORS.healthy },
          { key: "low", label: "Low stock", value: low, color: HEALTH_COLORS.low },
          { key: "out", label: "Out of stock", value: out, color: HEALTH_COLORS.out },
        ].map((item) => (
          <div className="legend-item" key={item.key}>
            <span className="legend-dot" style={{ background: item.color }} />
            {item.label}
            <b>{number(item.value)}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [restock, setRestock] = useState(null);

  const analysisRes = useApiResource(() => api.products.analysis(), []);
  const ordersRes = useApiResource(() => api.orders.list({ limit: 5 }), []);
  const productsRes = useApiResource(() => api.products.list({ limit: 4, sort: "createdAt" }), []);
  const lowRes = useApiResource(() => api.inventory.lowStock(), []);
  const outRes = useApiResource(() => api.inventory.outOfStock(), []);

  const analysis = analysisRes.data;
  const orders = ordersRes.data?.Orders?.orders || [];
  const recentProducts = productsRes.data?.products || [];
  const lowStock = lowRes.data?.low_Quantity || [];
  const outOfStock = outRes.data?.out_Quantity || [];

  const loading = analysisRes.loading || ordersRes.loading || productsRes.loading;

  const { healthy, low, out } = useMemo(() => {
    const totalProducts = Number(analysis?.totalProducts || 0);
    const lowCount = Number(analysis?.lowStockCount ?? lowStock.length);
    const outCount = Number(analysis?.outOfStockCount ?? outOfStock.length);

    return {
      healthy: Math.max(totalProducts - lowCount - outCount, 0),
      low: lowCount,
      out: outCount,
    };
  }, [analysis, lowStock.length, outOfStock.length]);

  const categories = analysis?.byCategory || [];
  const maxCategoryValue = Math.max(...categories.map((entry) => Number(entry.value)), 1);

  const firstName = (user?.name || "").split(" ")[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const refreshAll = () => {
    analysisRes.refresh();
    ordersRes.refresh();
    productsRes.refresh();
    lowRes.refresh();
    outRes.refresh();
  };

  const isEmptyWorkspace = !loading && Number(analysis?.totalProducts || 0) === 0;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>
            {greeting}
            {firstName ? `, ${firstName}` : ""} 👋
          </h1>
          <div className="page-head__meta">
            Here is what is happening in your shop today ·{" "}
            {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
          </div>
        </div>
        <div className="page-head__actions">
          <Button variant="ghost" icon="refresh" onClick={refreshAll} loading={loading}>
            Refresh
          </Button>
          <Button variant="ghost" icon="cart" onClick={() => navigate("/orders")}>
            Orders
          </Button>
          <Button icon="plus" onClick={() => navigate("/products")}>
            Add product
          </Button>
        </div>
      </div>

      {isEmptyWorkspace ? (
        <div className="card">
          <EmptyState
            icon="sparkles"
            title="Let’s set up your catalogue"
            message="You have no products yet. Add your first product with a photo and stock level — the dashboard will fill up instantly."
            action={
              <Button icon="plus" onClick={() => navigate("/products")}>
                Create your first product
              </Button>
            }
          />
        </div>
      ) : null}

      <div className="kpi-grid">
        <div className="stat">
          <div className="stat__top">
            <span className="stat__icon is-success">
              <Icon name="coins" size={18} />
            </span>
            <span className="stat__label">Inventory value</span>
          </div>
          {analysisRes.loading ? (
            <Skeleton width="70%" height={28} />
          ) : (
            <div className="stat__value">
              {money(analysis?.totalStockValue ?? analysis?.totalstockValue ?? 0, { compact: true })}
            </div>
          )}
          <div className="stat__foot">
            <Icon name="tag" size={13} /> avg. price {money(analysis?.averagePrice || 0)}
          </div>
        </div>

        <div className="stat">
          <div className="stat__top">
            <span className="stat__icon">
              <Icon name="box" size={18} />
            </span>
            <span className="stat__label">Products</span>
          </div>
          {analysisRes.loading ? (
            <Skeleton width="40%" height={28} />
          ) : (
            <div className="stat__value">{number(analysis?.totalProducts || 0)}</div>
          )}
          <div className="stat__foot">
            <Icon name="layers" size={13} /> {number(analysis?.totalStock || 0)} units on hand
          </div>
        </div>

        <div className="stat">
          <div className="stat__top">
            <span className="stat__icon is-info">
              <Icon name="receipt" size={18} />
            </span>
            <span className="stat__label">Orders</span>
          </div>
          {ordersRes.loading ? (
            <Skeleton width="35%" height={28} />
          ) : (
            <div className="stat__value">{number(ordersRes.data?.Orders?.pagnition?.total || 0)}</div>
          )}
          <div className="stat__foot">
            <Icon name="clock" size={13} />
            {orders[0] ? `last ${relative(orders[0].createdAt)}` : "no orders yet"}
          </div>
        </div>

        <div className="stat">
          <div className="stat__top">
            <span className="stat__icon is-warn">
              <Icon name="alert" size={18} />
            </span>
            <span className="stat__label">Stock alerts</span>
          </div>
          {analysisRes.loading ? (
            <Skeleton width="35%" height={28} />
          ) : (
            <div className="stat__value">
              {number(low + out)}
              <small>products</small>
            </div>
          )}
          <div className="stat__foot">
            {number(out)} out of stock · {number(low)} running low
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card__head">
            <div>
              <h3>Recent orders</h3>
              <div className="card__sub">Latest deliveries and their status</div>
            </div>
            <div className="card__actions">
              <Link to="/orders" className="btn btn--ghost btn--sm">
                View all <Icon name="arrowRight" size={14} />
              </Link>
            </div>
          </div>

          {ordersRes.loading ? (
            <div style={{ padding: 18 }} className="stack">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} height={44} radius={10} />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              icon="receipt"
              title="No orders yet"
              message="Once you take an order, it will appear here with its delivery status."
              action={
                <Button variant="soft" size="sm" onClick={() => navigate("/orders")}>
                  Create an order
                </Button>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data" style={{ minWidth: 520 }}>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th className="num">Total</th>
                    <th>Status</th>
                    <th className="num">Placed</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id} onClick={() => navigate("/orders")} style={{ cursor: "pointer" }}>
                      <td>
                        <div className="cell-main">
                          <Avatar name={order.userInfo?.name || "?"} size="sm" />
                          <div style={{ minWidth: 0 }}>
                            <div className="cell-main__title">{order.userInfo?.name}</div>
                            <div className="cell-main__sub">
                              {orderRef(order._id)} · {order.userInfo?.city}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="num">
                        <strong>{money(order.totalPrice)}</strong>
                      </td>
                      <td>
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="num muted nowrap">{date(order.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card">
            <div className="card__head">
              <div>
                <h3>Stock health</h3>
                <div className="card__sub">Across your whole catalogue</div>
              </div>
            </div>
            <div className="card__body">
              {analysisRes.loading ? (
                <Skeleton height={118} radius={12} />
              ) : (
                <Donut healthy={healthy} low={low} out={out} />
              )}
            </div>
          </div>

          <div className="card">
            <div className="card__head">
              <div>
                <h3>Needs attention</h3>
                <div className="card__sub">{low + out} products to restock</div>
              </div>
              <div className="card__actions">
                <Link to="/inventory" className="btn btn--ghost btn--sm">
                  Inventory
                </Link>
              </div>
            </div>

            {lowRes.loading ? (
              <div className="card__body stack">
                <Skeleton height={38} radius={10} />
                <Skeleton height={38} radius={10} />
              </div>
            ) : lowStock.length + outOfStock.length === 0 ? (
              <div className="card__body">
                <div className="row" style={{ gap: 10, color: "var(--text-muted)", fontSize: 13 }}>
                  <Icon name="checkCircle" size={18} style={{ color: "var(--success)" }} />
                  Everything is well stocked.
                </div>
              </div>
            ) : (
              <div>
                {[...outOfStock, ...lowStock].slice(0, 4).map((product) => (
                  <div className="list-row" key={product._id}>
                    {product.image ? (
                      <img className="thumb" src={imageUrl(product.image)} alt="" loading="lazy" />
                    ) : (
                      <div className="thumb thumb--placeholder">
                        <Icon name="image" size={16} />
                      </div>
                    )}
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="list-row__title">{product.name}</div>
                      <div className="list-row__sub">
                        {number(product.stock)} in stock · alert ≤ {number(product.lowStockThreshold ?? 5)}
                      </div>
                    </div>
                    <button
                      className="btn btn--soft btn--sm"
                      onClick={() => setRestock({ product, direction: "in" })}
                    >
                      Restock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card__head">
            <div>
              <h3>Inventory value by category</h3>
              <div className="card__sub">Where your money is sitting</div>
            </div>
          </div>
          <div className="card__body">
            {analysisRes.loading ? (
              <div className="stack">
                {[0, 1, 2, 3].map((index) => (
                  <Skeleton key={index} height={14} radius={6} />
                ))}
              </div>
            ) : categories.length === 0 ? (
              <EmptyState icon="tag" title="No categories yet" message="Add a category when creating products to see the split." />
            ) : (
              <div className="bars">
                {categories.slice(0, 6).map((entry) => (
                  <div className="bar-row" key={entry.category}>
                    <span className="bar-row__label">{entry.category}</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ width: `${Math.max((Number(entry.value) / maxCategoryValue) * 100, 2)}%` }}
                      />
                    </div>
                    <span className="bar-row__value">{money(entry.value, { compact: true })}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card__head">
            <div>
              <h3>Recently added</h3>
              <div className="card__sub">Newest products in the catalogue</div>
            </div>
            <div className="card__actions">
              <Link to="/products" className="btn btn--ghost btn--sm">
                Catalogue
              </Link>
            </div>
          </div>

          {productsRes.loading ? (
            <div className="card__body stack">
              <Skeleton height={44} radius={10} />
              <Skeleton height={44} radius={10} />
            </div>
          ) : recentProducts.length === 0 ? (
            <EmptyState icon="box" title="No products yet" message="Create your first product to get started." />
          ) : (
            <div>
              {recentProducts.map((product) => (
                <div className="list-row" key={product._id}>
                  {product.image ? (
                    <img className="thumb" src={imageUrl(product.image)} alt="" loading="lazy" />
                  ) : (
                    <div className="thumb thumb--placeholder">
                      <Icon name="image" size={16} />
                    </div>
                  )}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="list-row__title">{product.name}</div>
                    <div className="list-row__sub">
                      {product.category || "Uncategorized"} · {money(product.price)}
                    </div>
                  </div>
                  <StockBadge stock={product.stock} threshold={product.lowStockThreshold} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <StockModal
        open={Boolean(restock)}
        product={restock?.product}
        direction={restock?.direction || "in"}
        onClose={() => setRestock(null)}
        onSaved={refreshAll}
      />
    </div>
  );
}
