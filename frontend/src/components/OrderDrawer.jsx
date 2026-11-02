import React, { useState } from "react";

import Icon from "./icons";
import { Button, Drawer, Select, Skeleton, StatusBadge } from "./ui";
import { ORDER_STATUSES, STATUS_FLOW } from "../lib/constants";
import { dateTime, imageUrl, money, number, orderRef } from "../lib/format";

export default function OrderDrawer({ open, order, loading, busy, onClose, onStatusChange }) {
  const [nextStatus, setNextStatus] = useState("");

  const currentStatus = order?.status || "";
  const flowIndex = STATUS_FLOW.indexOf(currentStatus);

  const items = order?.products || [];
  const itemsTotal = items.reduce((sum, line) => sum + Number(line.price) * Number(line.quantity), 0);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={order ? `Order ${orderRef(order._id)}` : "Order"}
      subtitle={order ? dateTime(order.createdAt) : ""}
      footer={
        order ? (
          <>
            <Select
              value={nextStatus || currentStatus}
              onChange={(event) => setNextStatus(event.target.value)}
              aria-label="Order status"
              style={{ maxWidth: 168 }}
            >
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
            <div className="spacer" />
            <Button
              variant="ghost"
              onClick={onClose}
              disabled={busy}
            >
              Close
            </Button>
            <Button
              icon="check"
              loading={busy}
              disabled={!nextStatus || nextStatus === currentStatus}
              onClick={() => {
                onStatusChange?.(nextStatus || currentStatus);
                setNextStatus("");
              }}
            >
              Update status
            </Button>
          </>
        ) : null
      }
    >
      {loading || !order ? (
        <div className="stack">
          <Skeleton height={54} radius={12} />
          <Skeleton height={140} radius={12} />
          <Skeleton height={90} radius={12} />
        </div>
      ) : (
        <>
          <div className="row" style={{ gap: 10 }}>
            <StatusBadge status={order.status} />
            <span className="soft" style={{ fontSize: 12.5 }}>
              {number(items.reduce((sum, line) => sum + Number(line.quantity), 0))} item(s) · {money(order.totalPrice)}
            </span>
          </div>

          <div>
            <div className="section-label">Customer</div>
            <dl className="kv">
              <dt>Name</dt>
              <dd>{order.userInfo?.name}</dd>
              <dt>Phone</dt>
              <dd>
                <a href={`tel:${order.userInfo?.number}`}>{order.userInfo?.number}</a>
              </dd>
              <dt>City</dt>
              <dd>{order.userInfo?.city}</dd>
              <dt>Address</dt>
              <dd>{order.userInfo?.address}</dd>
              <dt>Delivery</dt>
              <dd>
                <span className="badge badge--neutral badge--no-dot">
                  <Icon name={order.userInfo?.delivery === "Desk" ? "store" : "home"} size={12} />
                  {order.userInfo?.delivery}
                </span>
              </dd>
            </dl>
          </div>

          <div>
            <div className="section-label">Items</div>
            <div className="card card--flat" style={{ overflow: "hidden" }}>
              {items.map((line, index) => {
                const product = line.product || {};
                return (
                  <div className="list-row" key={`${line.product?._id || index}`}>
                    {product.image ? (
                      <img className="thumb" src={imageUrl(product.image)} alt="" />
                    ) : (
                      <div className="thumb thumb--placeholder">
                        <Icon name="image" size={16} />
                      </div>
                    )}
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="list-row__title">{product.name || "Product"}</div>
                      <div className="list-row__sub">
                        {number(line.quantity)} × {money(line.price)}
                      </div>
                    </div>
                    <strong style={{ fontVariantNumeric: "tabular-nums" }}>
                      {money(Number(line.price) * Number(line.quantity))}
                    </strong>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="total-box">
            <span className="soft" style={{ fontSize: 12.5 }}>
              Order total {itemsTotal !== Number(order.totalPrice) ? "(recomputed)" : ""}
            </span>
            <span className="total-box__value">{money(order.totalPrice)}</span>
          </div>

          <div>
            <div className="section-label">Progress</div>
            {order.status === "cancelled" ? (
              <div className="notice notice--warn">
                <Icon name="alertCircle" size={16} />
                <div>This order was cancelled. Stock was already deducted at creation time — restock it manually if the items came back.</div>
              </div>
            ) : (
              <div className="timeline">
                {STATUS_FLOW.map((status, index) => {
                  const isDone = flowIndex > index;
                  const isCurrent = flowIndex === index;

                  return (
                    <div
                      className={`timeline__item${isDone ? " is-done" : ""}${isCurrent ? " is-current" : ""}`}
                      key={status}
                    >
                      <div className="timeline__dot">
                        <Icon name={isDone ? "check" : isCurrent ? "clock" : "chevronRight"} size={12} />
                      </div>
                      <div>
                        <div className="timeline__title">{status}</div>
                        <div className="timeline__meta">
                          {isCurrent ? "Current status" : isDone ? "Completed" : "Pending"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="soft" style={{ fontSize: 11.5 }}>
            Order ID <span className="mono">{order._id}</span>
          </div>
        </>
      )}
    </Drawer>
  );
}
