import React, { useEffect, useMemo, useState } from "react";

import Icon from "./icons";
import { Button, Field, Input, Modal, Select, Spinner, Textarea } from "./ui";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { DELIVERY_OPTIONS, PHONE_HINT, PHONE_REGEX } from "../lib/constants";
import { classNames, money, number } from "../lib/format";
import { useApiResource } from "../lib/hooks";

const CITIES = [
  "Alger",
  "Oran",
  "Constantine",
  "Annaba",
  "Blida",
  "Batna",
  "Sétif",
  "Tlemcen",
  "Béjaïa",
  "Tizi Ouzou",
  "Djelfa",
  "Biskra",
  "Tiaret",
  "Boumerdès",
  "Chlef",
];

const EMPTY_CUSTOMER = { name: "", number: "", city: "", address: "", delivery: "Domicile" };

let rowCounter = 0;
const newRow = (productId = "") => ({ key: ++rowCounter, productId, quantity: 1 });

export default function OrderFormModal({ open, onClose, onSaved }) {
  const toast = useToast();

  const [rows, setRows] = useState([newRow()]);
  const [customer, setCustomer] = useState(EMPTY_CUSTOMER);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState("");
  const [saving, setSaving] = useState(false);

  const productsRes = useApiResource(
    () => (open ? api.products.list({ limit: 50, sort: "name" }) : Promise.resolve(null)),
    [open]
  );

  const products = productsRes.data?.products || [];

  useEffect(() => {
    if (!open) return;
    setRows([newRow()]);
    setCustomer(EMPTY_CUSTOMER);
    setErrors({});
    setGlobalError("");
  }, [open]);

  const productById = useMemo(() => {
    const map = new Map();
    products.forEach((product) => map.set(product._id, product));
    return map;
  }, [products]);

  const selectedIds = new Set(rows.map((row) => row.productId).filter(Boolean));

  const total = rows.reduce((sum, row) => {
    const product = productById.get(row.productId);
    if (!product) return sum;
    return sum + Number(product.price) * Number(row.quantity || 0);
  }, 0);

  const totalUnits = rows.reduce((sum, row) => sum + Number(row.quantity || 0), 0);

  const updateRow = (key, patch) => {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
    setErrors((current) => ({ ...current, items: undefined }));
    setGlobalError("");
  };

  const addRow = () => setRows((current) => [...current, newRow()]);
  const removeRow = (key) => setRows((current) => current.filter((row) => row.key !== key));

  const setCustomerField = (key) => (event) => {
    setCustomer((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setGlobalError("");
  };

  const submit = async () => {
    const nextErrors = {};
    const filledRows = rows.filter((row) => row.productId);

    if (filledRows.length === 0) nextErrors.items = "Add at least one product";
    if (!customer.name.trim()) nextErrors.name = "Customer name is required";
    if (!PHONE_REGEX.test(customer.number.trim())) nextErrors.number = "Use an Algerian mobile number";
    if (!customer.city.trim()) nextErrors.city = "City is required";
    if (!customer.address.trim()) nextErrors.address = "Address is required";

    rows.forEach((row) => {
      if (!row.productId) return;
      const product = productById.get(row.productId);
      if (!product) return;
      if (!Number.isInteger(Number(row.quantity)) || Number(row.quantity) < 1) {
        nextErrors.items = "Quantities must be whole numbers ≥ 1";
      } else if (Number(row.quantity) > Number(product.stock)) {
        nextErrors.items = `Only ${product.stock} × ${product.name} in stock`;
      }
    });

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setGlobalError("");

    try {
      const response = await api.orders.create({
        products: filledRows.map((row) => ({ product: row.productId, quantity: Number(row.quantity) })),
        userInfo: {
          name: customer.name.trim(),
          number: customer.number.trim(),
          city: customer.city.trim(),
          address: customer.address.trim(),
          delivery: customer.delivery,
        },
      });

      toast.success("Order created", `${money(total)} · ${totalUnits} item${totalUnits === 1 ? "" : "s"}`);
      onSaved?.(response.new_Order);
      onClose?.();
      productsRes.refresh();
    } catch (error) {
      setGlobalError(error.message || "Could not create the order");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New order"
      subtitle="Pick products, then fill in the delivery details"
      size="lg"
      icon="cart"
      footer={
        <>
          <span className="soft" style={{ fontSize: 12.5 }}>
            {totalUnits} item{totalUnits === 1 ? "" : "s"} · total <strong style={{ color: "var(--text)" }}>{money(total)}</strong>
          </span>
          <div className="spacer" />
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving} icon="check">
            Create order
          </Button>
        </>
      }
    >
      {globalError ? (
        <div className="auth__error">
          <Icon name="alertCircle" size={16} />
          {globalError}
        </div>
      ) : null}

      <div className="form-section">
        <div className="form-section__title">1 · Products</div>

        {productsRes.loading ? (
          <div className="row" style={{ padding: 14, color: "var(--text-muted)" }}>
            <Spinner size={16} /> Loading catalogue…
          </div>
        ) : products.length === 0 ? (
          <div className="notice notice--warn">
            <Icon name="alert" size={16} />
            <div>
              No products yet. Create a product first, then you can take orders for it.
            </div>
          </div>
        ) : (
          <div className="stack" style={{ gap: 10 }}>
            {rows.map((row) => {
              const product = productById.get(row.productId);
              const maxQuantity = product ? Number(product.stock) : undefined;

              return (
                <div className="line-item" key={row.key}>
                  <div className="line-item__info">
                    <Select
                      value={row.productId}
                      onChange={(event) => updateRow(row.key, { productId: event.target.value, quantity: 1 })}
                      aria-label="Product"
                    >
                      <option value="">Select a product…</option>
                      {products.map((item) => (
                        <option
                          key={item._id}
                          value={item._id}
                          disabled={selectedIds.has(item._id) && item._id !== row.productId}
                        >
                          {item.name} — {money(item.price)} ({item.stock} in stock)
                        </option>
                      ))}
                    </Select>
                    <div className="line-item__meta">
                      {product
                        ? `${money(product.price)} each · ${number(product.stock)} in stock`
                        : "Choose a product to add it to the order"}
                    </div>
                  </div>

                  <div className="qty-stepper">
                    <button
                      type="button"
                      onClick={() => updateRow(row.key, { quantity: Math.max(1, Number(row.quantity) - 1) })}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="1"
                      max={maxQuantity}
                      value={row.quantity}
                      onChange={(event) => updateRow(row.key, { quantity: event.target.value })}
                      aria-label="Quantity"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateRow(row.key, {
                          quantity: maxQuantity
                            ? Math.min(maxQuantity, Number(row.quantity) + 1)
                            : Number(row.quantity) + 1,
                        })
                      }
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <div className="line-item__total">{product ? money(product.price * Number(row.quantity || 0)) : "—"}</div>

                  <button
                    type="button"
                    className="icon-btn is-danger"
                    onClick={() => removeRow(row.key)}
                    disabled={rows.length === 1}
                    aria-label="Remove line"
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              );
            })}

            <div>
              <Button variant="ghost" size="sm" icon="plus" onClick={addRow} disabled={rows.length >= products.length}>
                Add another product
              </Button>
            </div>

            {errors.items ? (
              <span className="field__error">
                <Icon name="alertCircle" size={13} /> {errors.items}
              </span>
            ) : null}
          </div>
        )}
      </div>

      <div className="divider" />

      <div className="form-section">
        <div className="form-section__title">2 · Customer &amp; delivery</div>

        <div className="form-grid form-grid--2">
          <Field label="Full name" htmlFor="customer-name" error={errors.name} required>
            <Input
              id="customer-name"
              placeholder="Yacine Belkacem"
              value={customer.name}
              onChange={setCustomerField("name")}
              invalid={Boolean(errors.name)}
            />
          </Field>

          <Field label="Phone" htmlFor="customer-phone" error={errors.number} hint={PHONE_HINT} required>
            <Input
              id="customer-phone"
              placeholder="0551 23 45 67"
              value={customer.number}
              onChange={setCustomerField("number")}
              invalid={Boolean(errors.number)}
              inputMode="tel"
            />
          </Field>

          <Field label="City" htmlFor="customer-city" error={errors.city} required>
            <Input
              id="customer-city"
              list="city-options"
              placeholder="Blida"
              value={customer.city}
              onChange={setCustomerField("city")}
              invalid={Boolean(errors.city)}
            />
            <datalist id="city-options">
              {CITIES.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
          </Field>

          <Field label="Address" htmlFor="customer-address" error={errors.address} required>
            <Input
              id="customer-address"
              placeholder="12 Rue des Lilas, Ouled Yaïch"
              value={customer.address}
              onChange={setCustomerField("address")}
              invalid={Boolean(errors.address)}
            />
          </Field>
        </div>

        <Field label="Delivery method">
          <div className="radio-cards">
            {DELIVERY_OPTIONS.map((option) => (
              <label
                key={option.value}
                className={classNames("radio-card", customer.delivery === option.value && "is-selected")}
              >
                <input
                  type="radio"
                  name="delivery"
                  value={option.value}
                  checked={customer.delivery === option.value}
                  onChange={() => setCustomer((current) => ({ ...current, delivery: option.value }))}
                />
                <span>
                  <span style={{ display: "block" }}>{option.label}</span>
                  <span style={{ fontSize: 11.5, fontWeight: 500, opacity: 0.8 }}>{option.hint}</span>
                </span>
                <Icon name={option.value === "Desk" ? "store" : "home"} size={16} />
              </label>
            ))}
          </div>
        </Field>
      </div>

      <div className="total-box">
        <div>
          <div className="soft" style={{ fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Order total
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Stock is deducted automatically</div>
        </div>
        <span className="total-box__value">{money(total)}</span>
      </div>
    </Modal>
  );
}
