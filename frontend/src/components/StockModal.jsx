import React, { useEffect, useState } from "react";

import Icon from "./icons";
import { Button, Field, Input, Modal } from "./ui";
import { api } from "../lib/api";
import { imageUrl, number } from "../lib/format";
import { useToast } from "../context/ToastContext";

const PRESETS = [1, 5, 10, 25];

export default function StockModal({ open, product, direction = "in", onClose, onSaved }) {
  const toast = useToast();
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const isIn = direction === "in";
  const currentStock = Number(product?.stock ?? 0);
  const requested = Number(quantity || 0);
  const projected = isIn ? currentStock + requested : currentStock - requested;

  useEffect(() => {
    if (open) {
      setQuantity("1");
      setNote("");
      setError("");
    }
  }, [open, product?._id, direction]);

  const submit = async () => {
    if (!Number.isInteger(requested) || requested <= 0) {
      setError("Enter a whole number greater than 0");
      return;
    }

    if (!isIn && requested > currentStock) {
      setError(`Only ${currentStock} unit${currentStock === 1 ? "" : "s"} available`);
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = isIn
        ? await api.inventory.stockIn(product._id, requested)
        : await api.inventory.stockOut(product._id, requested);

      const movement = response.new_Quantity || {};
      toast.success(
        isIn ? "Stock added" : "Stock removed",
        `${product.name}: ${number(movement.stockBefore)} → ${number(movement.stockAfter)}`
      );

      onSaved?.(movement);
      onClose?.();
    } catch (err) {
      setError(err.message || "Could not update the stock");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isIn ? "Stock in" : "Stock out"}
      subtitle={product?.name}
      size="sm"
      icon={isIn ? "trendUp" : "trendDown"}
      footer={
        <>
          <div className="spacer" />
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving}>
            {isIn ? "Add stock" : "Remove stock"}
          </Button>
        </>
      }
    >
      <div className="row" style={{ gap: 12 }}>
        {product?.image ? (
          <img className="thumb thumb--lg" src={imageUrl(product.image)} alt="" />
        ) : (
          <div className="thumb thumb--lg thumb--placeholder">
            <Icon name="image" size={18} />
          </div>
        )}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 640, fontSize: 13.5 }}>{product?.name}</div>
          <div className="soft" style={{ fontSize: 12 }}>
            {product?.category || "Uncategorized"} · {number(currentStock)} in stock
          </div>
        </div>
      </div>

      {error ? (
        <div className="auth__error">
          <Icon name="alertCircle" size={16} />
          {error}
        </div>
      ) : null}

      <Field label={isIn ? "Quantity to add" : "Quantity to remove"} htmlFor="stock-quantity">
        <Input
          id="stock-quantity"
          type="number"
          min="1"
          step="1"
          value={quantity}
          onChange={(event) => {
            setQuantity(event.target.value);
            setError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") submit();
          }}
          autoFocus
        />
      </Field>

      <div className="chip-row">
        {PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            className="chip"
            onClick={() => {
              setQuantity(String(preset));
              setError("");
            }}
          >
            +{preset}
          </button>
        ))}
        {!isIn && currentStock > 0 ? (
          <button type="button" className="chip" onClick={() => setQuantity(String(currentStock))}>
            All ({currentStock})
          </button>
        ) : null}
      </div>

      <Field label="Note (optional)" htmlFor="stock-note" hint="Stored with the movement for your records">
        <Input
          id="stock-note"
          placeholder={isIn ? "Supplier delivery, restock…" : "Damaged, correction…"}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>

      <div className="total-box">
        <span className="muted" style={{ fontSize: 12.5 }}>
          New stock level
        </span>
        <span className="total-box__value" style={{ color: projected < 0 ? "var(--danger)" : "var(--success)" }}>
          {number(projected)}
        </span>
      </div>
    </Modal>
  );
}
