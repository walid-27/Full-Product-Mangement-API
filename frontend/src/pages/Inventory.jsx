import React, { useState } from "react";

import Icon from "../components/icons";
import StockModal from "../components/StockModal";
import {
  Button,
  EmptyState,
  Pagination,
  Select,
  StockBadge,
  TableSkeleton,
  Tabs,
} from "../components/ui";
import { api } from "../lib/api";
import { dateTime, imageUrl, number, relative } from "../lib/format";
import { useApiResource } from "../lib/hooks";

const TABS = [
  { value: "movements", label: "Movement history" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
];

export default function Inventory() {
  const [tab, setTab] = useState("movements");
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const [stockTarget, setStockTarget] = useState(null);

  const analysisRes = useApiResource(() => api.products.analysis(), []);
  const movementsRes = useApiResource(
    () => api.inventory.movements({ action, page, limit: 12 }),
    [action, page]
  );
  const lowRes = useApiResource(() => api.inventory.lowStock(), []);
  const outRes = useApiResource(() => api.inventory.outOfStock(), []);

  const movements = movementsRes.data?.movements || [];
  const pagination = movementsRes.data?.pagnition || { page: 1, total: 0, totalPages: 1 };
  const lowStock = lowRes.data?.low_Quantity || [];
  const outOfStock = outRes.data?.out_Quantity || [];

  const refreshAll = () => {
    analysisRes.refresh();
    movementsRes.refresh();
    lowRes.refresh();
    outRes.refresh();
  };

  const lastMovement = movements[0];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Inventory</h1>
          <div className="page-head__meta">Every stock movement is recorded — full traceability per product.</div>
        </div>
        <div className="page-head__actions">
          <Button variant="ghost" icon="refresh" onClick={refreshAll}>
            Refresh
          </Button>
          <Button
            icon="trendUp"
            onClick={() => {
              const target = lowStock[0] || outOfStock[0];
              if (target) setStockTarget({ product: target, direction: "in" });
              else setTab("low");
            }}
          >
            Restock a product
          </Button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="stat">
          <div className="stat__top">
            <span className="stat__icon is-success">
              <Icon name="layers" size={18} />
            </span>
            <span className="stat__label">Units on hand</span>
          </div>
          <div className="stat__value">{number(analysisRes.data?.totalStock || 0)}</div>
          <div className="stat__foot">
            across {number(analysisRes.data?.totalProducts || 0)} products
          </div>
        </div>

        <div className="stat">
          <div className="stat__top">
            <span className="stat__icon is-warn">
              <Icon name="alert" size={18} />
            </span>
            <span className="stat__label">Low stock</span>
          </div>
          <div className="stat__value">{number(analysisRes.data?.lowStockCount ?? lowStock.length)}</div>
          <div className="stat__foot">below their threshold</div>
        </div>

        <div className="stat">
          <div className="stat__top">
            <span className="stat__icon is-danger">
              <Icon name="package" size={18} />
            </span>
            <span className="stat__label">Out of stock</span>
          </div>
          <div className="stat__value">{number(analysisRes.data?.outOfStockCount ?? outOfStock.length)}</div>
          <div className="stat__foot">unavailable for orders</div>
        </div>

        <div className="stat">
          <div className="stat__top">
            <span className="stat__icon is-info">
              <Icon name="clock" size={18} />
            </span>
            <span className="stat__label">Last movement</span>
          </div>
          <div className="stat__value" style={{ fontSize: 19, letterSpacing: "-0.01em" }}>
            {lastMovement ? relative(lastMovement.createdAt) : "—"}
          </div>
          <div className="stat__foot">
            {lastMovement
              ? `${lastMovement.action === "in" ? "Stock in" : "Stock out"} · ${number(lastMovement.quantity)} units`
              : "no movements yet"}
          </div>
        </div>
      </div>

      <div className="card">
        <Tabs
          tabs={TABS.map((item) => ({
            ...item,
            count:
              item.value === "low"
                ? lowStock.length
                : item.value === "out"
                ? outOfStock.length
                : pagination.total,
          }))}
          value={tab}
          onChange={(value) => {
            setTab(value);
            setPage(1);
          }}
        />

        {tab === "movements" ? (
          <>
            <div className="toolbar">
              <Select
                value={action}
                onChange={(event) => {
                  setAction(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter movements"
              >
                <option value="">All movements</option>
                <option value="in">Stock in</option>
                <option value="out">Stock out</option>
              </Select>
              <div className="spacer" />
              <span className="soft" style={{ fontSize: 12.5 }}>
                {number(pagination.total)} movement{pagination.total === 1 ? "" : "s"} recorded
              </span>
            </div>

            {movementsRes.loading ? (
              <div style={{ padding: 18 }}>
                <TableSkeleton rows={6} columns={5} />
              </div>
            ) : movements.length === 0 ? (
              <EmptyState
                icon="layers"
                title={action ? `No ${action === "in" ? "stock-in" : "stock-out"} movements` : "No movements yet"}
                message="Stock in/out operations from products and orders will show up here."
                action={
                  action ? (
                    <Button variant="ghost" onClick={() => setAction("")}>
                      Clear filter
                    </Button>
                  ) : null
                }
              />
            ) : (
              <>
                <div className="table-wrap">
                  <table className="data">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Type</th>
                        <th className="num">Quantity</th>
                        <th className="num">Stock change</th>
                        <th>When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movements.map((movement) => {
                        const product = movement.product || {};
                        return (
                          <tr key={movement._id}>
                            <td>
                              <div className="cell-main">
                                {product.image ? (
                                  <img className="thumb" src={imageUrl(product.image)} alt="" loading="lazy" />
                                ) : (
                                  <div className="thumb thumb--placeholder">
                                    <Icon name="image" size={16} />
                                  </div>
                                )}
                                <div style={{ minWidth: 0 }}>
                                  <div className="cell-main__title">{product.name || "Deleted product"}</div>
                                  <div className="cell-main__sub">{product.category || "—"}</div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className={`badge badge--${movement.action}`}>
                                {movement.action === "in" ? "Stock in" : "Stock out"}
                              </span>
                            </td>
                            <td className="num">
                              <strong>
                                {movement.action === "in" ? "+" : "−"}
                                {number(movement.quantity)}
                              </strong>
                            </td>
                            <td className="num">
                              <span className="muted">
                                {number(movement.stockBefore)} → {number(movement.stockAfter)}
                              </span>
                            </td>
                            <td className="muted nowrap">{dateTime(movement.createdAt)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  total={pagination.total}
                  limit={pagination.limit}
                  onChange={setPage}
                />
              </>
            )}
          </>
        ) : null}

        {tab === "low" || tab === "out" ? (
          <>
            <div className="toolbar">
              <span className="soft" style={{ fontSize: 12.5 }}>
                {tab === "low"
                  ? "Products at or below their low stock threshold."
                  : "Products that cannot be sold until restocked."}
              </span>
            </div>

            {(tab === "low" ? lowRes : outRes).loading ? (
              <div style={{ padding: 18 }}>
                <TableSkeleton rows={4} columns={4} />
              </div>
            ) : (tab === "low" ? lowStock : outOfStock).length === 0 ? (
              <EmptyState
                icon={tab === "low" ? "checkCircle" : "package"}
                title={tab === "low" ? "No low stock alerts" : "Nothing is out of stock"}
                message={
                  tab === "low"
                    ? "All products are above their low stock threshold. Nice work."
                    : "Every product currently has units available."
                }
              />
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Status</th>
                      <th className="num">On hand</th>
                      <th className="num">Threshold</th>
                      <th className="num">Value</th>
                      <th className="num">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(tab === "low" ? lowStock : outOfStock).map((product) => (
                      <tr key={product._id}>
                        <td>
                          <div className="cell-main">
                            {product.image ? (
                              <img className="thumb" src={imageUrl(product.image)} alt="" loading="lazy" />
                            ) : (
                              <div className="thumb thumb--placeholder">
                                <Icon name="image" size={16} />
                              </div>
                            )}
                            <div style={{ minWidth: 0 }}>
                              <div className="cell-main__title">{product.name}</div>
                              <div className="cell-main__sub">{product.category || "Uncategorized"}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <StockBadge stock={product.stock} threshold={product.lowStockThreshold} />
                        </td>
                        <td className="num">
                          <strong>{number(product.stock)}</strong>
                        </td>
                        <td className="num muted">{number(product.lowStockThreshold ?? 5)}</td>
                        <td className="num muted">{number(Number(product.price) * Number(product.stock))} DA</td>
                        <td className="cell-actions">
                          <Button
                            size="sm"
                            variant="soft"
                            icon="trendUp"
                            onClick={() => setStockTarget({ product, direction: "in" })}
                          >
                            Restock
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}
      </div>

      <div className="notice">
        <Icon name="info" size={16} />
        <div>
          <strong>How stock works.</strong> Orders automatically take stock out with a movement record.
          Manual <em>stock in</em> and <em>stock out</em> let you adjust for deliveries, damages or corrections —
          each one is stored with the quantity before and after.
        </div>
      </div>

      <StockModal
        open={Boolean(stockTarget)}
        product={stockTarget?.product}
        direction={stockTarget?.direction || "in"}
        onClose={() => setStockTarget(null)}
        onSaved={refreshAll}
      />
    </div>
  );
}
