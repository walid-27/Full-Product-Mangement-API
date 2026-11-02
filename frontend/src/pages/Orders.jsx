import React, { useEffect, useState } from "react";

import Icon from "../components/icons";
import OrderDrawer from "../components/OrderDrawer";
import OrderFormModal from "../components/OrderFormModal";
import {
  Avatar,
  Button,
  EmptyState,
  IconButton,
  Pagination,
  SearchInput,
  Select,
  StatusBadge,
  TableSkeleton,
} from "../components/ui";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { ORDER_SORTS, ORDER_STATUSES, STATUS_FLOW } from "../lib/constants";
import { classNames, date, money, number, orderRef } from "../lib/format";
import { useApiResource, useDebounced } from "../lib/hooks";

const STATUS_FILTERS = [{ value: "", label: "All orders" }, ...ORDER_STATUSES.map((status) => ({ value: status, label: status }))];

export default function Orders() {
  const toast = useToast();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("createdAt");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [rowBusy, setRowBusy] = useState(null);

  const ordersRes = useApiResource(
    () => api.orders.list({ name: debouncedSearch, status, sort, page, limit: 12 }),
    [debouncedSearch, status, sort, page]
  );

  const countsRes = useApiResource(async () => {
    const responses = await Promise.all([
      api.orders.list({ limit: 1 }),
      ...ORDER_STATUSES.map((value) => api.orders.list({ status: value, limit: 1 })),
    ]);

    return responses.reduce((accumulator, response, index) => {
      const key = index === 0 ? "all" : ORDER_STATUSES[index - 1];
      accumulator[key] = response?.Orders?.pagnition?.total || 0;
      return accumulator;
    }, {});
  }, []);

  const orders = ordersRes.data?.Orders?.orders || [];
  const pagination = ordersRes.data?.Orders?.pagnition || { page: 1, total: 0, totalPages: 1 };
  const counts = countsRes.data || {};

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, sort]);

  const refreshAll = () => {
    ordersRes.refresh();
    countsRes.refresh();
  };

  const openOrder = async (order) => {
    setSelected(order);
    setDrawerOpen(true);
    setDetailLoading(true);

    try {
      const response = await api.orders.get(order._id);
      setSelected(response.Order);
    } catch {
      /* keep the list row as a fallback */
    } finally {
      setDetailLoading(false);
    }
  };

  const changeStatus = async (orderId, nextStatus) => {
    if (!nextStatus) return;

    setStatusBusy(true);
    setRowBusy(orderId);

    try {
      const response = await api.orders.setStatus(orderId, nextStatus);
      toast.success("Order updated", `${orderRef(orderId)} is now ${nextStatus}`);

      if (selected?._id === orderId && response?.order) setSelected(response.order);
      refreshAll();
    } catch (error) {
      toast.error("Status update failed", error.message);
    } finally {
      setStatusBusy(false);
      setRowBusy(null);
    }
  };

  const nextStatusFor = (order) => {
    const index = STATUS_FLOW.indexOf(order.status);
    if (index === -1 || index === STATUS_FLOW.length - 1) return null;
    return STATUS_FLOW[index + 1];
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Orders</h1>
          <div className="page-head__meta">
            {number(counts.all || 0)} orders · {number(counts.pending || 0)} awaiting confirmation
          </div>
        </div>
        <div className="page-head__actions">
          <Button variant="ghost" icon="refresh" onClick={refreshAll} disabled={ordersRes.loading}>
            Refresh
          </Button>
          <Button icon="plus" onClick={() => setFormOpen(true)}>
            New order
          </Button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by customer name or city…"
          />
          <Select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort orders">
            {ORDER_SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="chip-row" style={{ padding: "12px 18px", borderBottom: "1px solid var(--border)" }}>
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value || "all"}
              className={classNames("chip", status === filter.value && "is-active")}
              onClick={() => setStatus(filter.value)}
            >
              {filter.label}
              <span className="chip__count">{number(counts[filter.value || "all"] || 0)}</span>
            </button>
          ))}
        </div>

        {ordersRes.loading ? (
          <div style={{ padding: 18 }}>
            <TableSkeleton rows={6} columns={5} />
          </div>
        ) : ordersRes.error ? (
          <EmptyState
            icon="alertCircle"
            title="Could not load orders"
            message={ordersRes.error.message}
            action={
              <Button variant="soft" onClick={ordersRes.refresh}>
                Try again
              </Button>
            }
          />
        ) : orders.length === 0 ? (
          <EmptyState
            icon="receipt"
            title={status || debouncedSearch ? "No orders match these filters" : "No orders yet"}
            message={
              status || debouncedSearch
                ? "Try clearing the status filter or searching for another customer."
                : "Create your first order — stock will be deducted automatically."
            }
            action={
              status || debouncedSearch ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setStatus("");
                    setSearch("");
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button icon="plus" onClick={() => setFormOpen(true)}>
                  New order
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th className="num">Total</th>
                    <th>Status</th>
                    <th>Placed</th>
                    <th className="num">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const nextStatus = nextStatusFor(order);
                    const itemCount = (order.products || []).reduce((sum, line) => sum + Number(line.quantity), 0);

                    return (
                      <tr key={order._id}>
                        <td>
                          <div className="cell-main">
                            <div
                              className="thumb thumb--placeholder"
                              style={{ background: "var(--primary-soft)", color: "var(--primary)", border: "none" }}
                            >
                              <Icon name="receipt" size={17} />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div className="cell-main__title">{orderRef(order._id)}</div>
                              <div className="cell-main__sub">
                                {number(itemCount)} item{itemCount === 1 ? "" : "s"} ·{" "}
                                {order.userInfo?.delivery || "—"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="cell-main">
                            <Avatar name={order.userInfo?.name || "?"} size="sm" />
                            <div style={{ minWidth: 0 }}>
                              <div className="cell-main__title">{order.userInfo?.name}</div>
                              <div className="cell-main__sub">
                                {order.userInfo?.city} · {order.userInfo?.number}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="num">
                          <strong>{money(order.totalPrice)}</strong>
                        </td>
                        <td>
                          <Select
                            value={order.status}
                            onChange={(event) => changeStatus(order._id, event.target.value)}
                            disabled={rowBusy === order._id}
                            aria-label={`Change status for ${orderRef(order._id)}`}
                            style={{ minWidth: 132, minHeight: 34, padding: "4px 30px 4px 10px", fontSize: 12.5, backgroundPosition: "calc(100% - 15px) 14px, calc(100% - 10px) 14px" }}
                          >
                            {ORDER_STATUSES.map((value) => (
                              <option key={value} value={value}>
                                {value}
                              </option>
                            ))}
                          </Select>
                        </td>
                        <td className="muted nowrap">{date(order.createdAt)}</td>
                        <td className="cell-actions">
                          <div className="row-actions">
                            {nextStatus ? (
                              <Button
                                size="sm"
                                variant="soft"
                                loading={rowBusy === order._id}
                                onClick={() => changeStatus(order._id, nextStatus)}
                              >
                                Mark {nextStatus}
                              </Button>
                            ) : (
                              <StatusBadge status={order.status} />
                            )}
                            <IconButton icon="eye" label="View order" onClick={() => openOrder(order)} />
                          </div>
                        </td>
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
      </div>

      <div className="notice">
        <Icon name="info" size={16} />
        <div>
          <strong>Stock &amp; orders.</strong> Creating an order deducts each product’s stock inside a transaction and
          writes a movement. Statuses follow <em>pending → confirmed → shipped → delivered</em>.
        </div>
      </div>

      <OrderFormModal open={formOpen} onClose={() => setFormOpen(false)} onSaved={refreshAll} />

      <OrderDrawer
        open={drawerOpen}
        order={selected}
        loading={detailLoading}
        busy={statusBusy}
        onClose={() => {
          setDrawerOpen(false);
          setSelected(null);
        }}
        onStatusChange={(nextStatus) => selected && changeStatus(selected._id, nextStatus)}
      />
    </div>
  );
}
