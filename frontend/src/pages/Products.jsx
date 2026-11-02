import React, { useEffect, useMemo, useState } from "react";

import Icon from "../components/icons";
import ProductFormModal from "../components/ProductFormModal";
import StockModal from "../components/StockModal";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  IconButton,
  Pagination,
  SearchInput,
  Select,
  TableSkeleton,
} from "../components/ui";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { PRODUCT_SORTS } from "../lib/constants";
import { classNames, date, imageUrl, money, number } from "../lib/format";
import { useApiResource, useDebounced } from "../lib/hooks";

export default function Products() {
  const toast = useToast();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("createdAt");
  const [page, setPage] = useState(1);
  const [view, setView] = useState("grid");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [stockTarget, setStockTarget] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const productsRes = useApiResource(
    () => api.products.list({ search: debouncedSearch, category, sort, page, limit: 12 }),
    [debouncedSearch, category, sort, page]
  );
  const analysisRes = useApiResource(() => api.products.analysis(), []);

  const products = productsRes.data?.products || [];
  const pagination = productsRes.data?.pagnition || { page: 1, total: 0, totalPages: 1 };
  const categories = useMemo(
    () => (analysisRes.data?.byCategory || []).map((entry) => entry.category).filter(Boolean),
    [analysisRes.data]
  );

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, sort]);

  const refresh = () => {
    productsRes.refresh();
    analysisRes.refresh();
  };

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleting) return;

    setDeleteBusy(true);
    try {
      await api.products.remove(deleting._id);
      toast.success("Product deleted", `${deleting.name} was removed`);
      setDeleting(null);
      refresh();
    } catch (error) {
      toast.error("Delete failed", error.message);
    } finally {
      setDeleteBusy(false);
    }
  };

  const hasFilters = Boolean(debouncedSearch || category || sort !== "createdAt");

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Products</h1>
          <div className="page-head__meta">
            {productsRes.loading
              ? "Loading catalogue…"
              : `${number(pagination.total)} product${pagination.total === 1 ? "" : "s"} · ${number(
                  analysisRes.data?.totalStock || 0
                )} units in stock`}
          </div>
        </div>
        <div className="page-head__actions">
          <Button variant="ghost" icon="refresh" onClick={refresh} disabled={productsRes.loading}>
            Refresh
          </Button>
          <Button icon="plus" onClick={openCreate}>
            New product
          </Button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <SearchInput value={search} onChange={setSearch} placeholder="Search products by name…" />

          <Select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>

          <Select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort products">
            {PRODUCT_SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>

          <div className="spacer" />

          <div className="segmented" role="group" aria-label="Layout">
            <button className={classNames(view === "grid" && "is-active")} onClick={() => setView("grid")}>
              <Icon name="grid" size={14} /> Grid
            </button>
            <button className={classNames(view === "table" && "is-active")} onClick={() => setView("table")}>
              <Icon name="list" size={14} /> Table
            </button>
          </div>
        </div>

        {productsRes.loading ? (
          <div style={{ padding: 18 }}>
            <TableSkeleton rows={5} columns={5} />
          </div>
        ) : productsRes.error ? (
          <EmptyState
            icon="alertCircle"
            title="Could not load products"
            message={productsRes.error.message}
            action={
              <Button variant="soft" onClick={productsRes.refresh}>
                Try again
              </Button>
            }
          />
        ) : products.length === 0 ? (
          <EmptyState
            icon="box"
            title={hasFilters ? "No products match these filters" : "Your catalogue is empty"}
            message={
              hasFilters
                ? "Try another search term, category or sort order."
                : "Create your first product with a photo, price and stock level."
            }
            action={
              hasFilters ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSearch("");
                    setCategory("");
                    setSort("createdAt");
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button icon="plus" onClick={openCreate}>
                  New product
                </Button>
              )
            }
          />
        ) : view === "grid" ? (
          <div style={{ padding: 18 }}>
            <div className="product-grid">
              {products.map((product) => {
                const isOut = Number(product.stock) === 0;
                const isLow = !isOut && Number(product.stock) <= Number(product.lowStockThreshold ?? 5);

                return (
                  <article className="product-card" key={product._id}>
                    <div className="product-card__media">
                      {product.image ? (
                        <img src={imageUrl(product.image)} alt={product.name} loading="lazy" />
                      ) : (
                        <div className="thumb--placeholder" style={{ width: "100%", height: "100%" }}>
                          <Icon name="image" size={24} />
                        </div>
                      )}

                      {isOut ? (
                        <span className="badge badge--danger">Out of stock</span>
                      ) : isLow ? (
                        <span className="badge badge--warn">Low stock</span>
                      ) : null}

                      <div className="product-card__menu">
                        <IconButton icon="edit" label="Edit product" onClick={() => openEdit(product)} />
                        <IconButton icon="trash" label="Delete product" tone="danger" onClick={() => setDeleting(product)} />
                      </div>
                    </div>

                    <div className="product-card__body">
                      <div className="product-card__cat">{product.category || "Uncategorized"}</div>
                      <div className="product-card__name">{product.name}</div>

                      <div className="product-card__foot">
                        <div className="price">
                          {money(product.price)}
                        </div>
                        <span
                          className={classNames(
                            "stock-pill",
                            isOut && "is-out",
                            isLow && "is-low"
                          )}
                        >
                          <Icon name="layers" size={13} /> {number(product.stock)} left
                        </span>
                      </div>

                      <div className="row" style={{ gap: 6 }}>
                        <Button
                          variant="ghost"
                          size="sm"
                          style={{ flex: 1 }}
                          icon="trendUp"
                          onClick={() => setStockTarget({ product, direction: "in" })}
                        >
                          Stock in
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          style={{ flex: 1 }}
                          icon="trendDown"
                          onClick={() => setStockTarget({ product, direction: "out" })}
                          disabled={Number(product.stock) === 0}
                        >
                          Stock out
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="num">Price</th>
                  <th className="num">Stock</th>
                  <th>Updated</th>
                  <th className="num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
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
                          <div className="cell-main__sub">ID {String(product._id).slice(-6)}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge--neutral">{product.category || "Uncategorized"}</span>
                    </td>
                    <td className="num">{money(product.price)}</td>
                    <td className="num">
                      <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-end", gap: 3 }}>
                        <strong>{number(product.stock)}</strong>
                        <span className="soft" style={{ fontSize: 11 }}>
                          alert ≤ {number(product.lowStockThreshold ?? 5)}
                        </span>
                      </div>
                    </td>
                    <td className="muted nowrap">{date(product.updatedAt || product.createdAt)}</td>
                    <td className="cell-actions">
                      <div className="row-actions">
                        <IconButton
                          icon="trendUp"
                          label="Stock in"
                          onClick={() => setStockTarget({ product, direction: "in" })}
                        />
                        <IconButton
                          icon="trendDown"
                          label="Stock out"
                          onClick={() => setStockTarget({ product, direction: "out" })}
                        />
                        <IconButton icon="edit" label="Edit" onClick={() => openEdit(product)} />
                        <IconButton icon="trash" label="Delete" tone="danger" onClick={() => setDeleting(product)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!productsRes.loading && products.length > 0 ? (
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onChange={(nextPage) => {
              setPage(nextPage);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        ) : null}
      </div>

      <ProductFormModal
        open={formOpen}
        product={editing}
        categories={categories}
        onClose={() => setFormOpen(false)}
        onSaved={refresh}
      />

      <StockModal
        open={Boolean(stockTarget)}
        product={stockTarget?.product}
        direction={stockTarget?.direction || "in"}
        onClose={() => setStockTarget(null)}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete product?"
        message={
          deleting
            ? `“${deleting.name}” and its image will be permanently removed. Past order lines keep their recorded price.`
            : ""
        }
        confirmLabel="Delete product"
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
