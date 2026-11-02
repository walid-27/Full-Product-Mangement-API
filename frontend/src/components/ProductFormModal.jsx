import React, { useEffect, useRef, useState } from "react";

import Icon from "./icons";
import { Button, Field, Input, Modal, Select } from "./ui";
import { api } from "../lib/api";
import { imageUrl } from "../lib/format";
import { useObjectUrl } from "../lib/hooks";
import { useToast } from "../context/ToastContext";

const EMPTY = { name: "", price: "", category: "", stock: "0", lowStockThreshold: "5" };

export default function ProductFormModal({ open, product, categories = [], onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(product);

  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const preview = useObjectUrl(file);
  const existingImage = product?.image ? imageUrl(product.image) : "";

  useEffect(() => {
    if (!open) return;

    setFile(null);
    setErrors({});
    setGlobalError("");

    if (product) {
      setForm({
        name: product.name || "",
        price: String(product.price ?? ""),
        category: product.category || "",
        stock: String(product.stock ?? 0),
        lowStockThreshold: String(product.lowStockThreshold ?? 5),
      });
    } else {
      setForm(EMPTY);
    }
  }, [open, product]);

  const setField = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setGlobalError("");
  };

  const pickFile = (nextFile) => {
    if (!nextFile) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(nextFile.type)) {
      setErrors((current) => ({ ...current, image: "Use a JPG, PNG or WEBP image" }));
      return;
    }

    if (nextFile.size > 5 * 1024 * 1024) {
      setErrors((current) => ({ ...current, image: "Image must be smaller than 5 MB" }));
      return;
    }

    setFile(nextFile);
    setErrors((current) => ({ ...current, image: undefined }));
  };

  const submit = async (event) => {
    event?.preventDefault();

    const nextErrors = {};
    if (!form.name.trim() || form.name.trim().length < 3) nextErrors.name = "At least 3 characters";
    if (form.price === "" || Number(form.price) <= 0) nextErrors.price = "Price must be greater than 0";

    if (!isEdit && !file) {
      nextErrors.image = "A product image is required";
    }

    if (form.stock !== "" && Number(form.stock) < 0) nextErrors.stock = "Stock cannot be negative";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const body = new FormData();
    body.append("name", form.name.trim());
    body.append("price", String(Number(form.price)));
    body.append("category", form.category.trim() || "Uncategorized");
    body.append("stock", String(Number(form.stock || 0)));
    body.append("lowStockThreshold", String(Number(form.lowStockThreshold || 5)));
    if (file) body.append("image", file);

    setSaving(true);
    setGlobalError("");

    try {
      const response = isEdit
        ? await api.products.update(product._id, body)
        : await api.products.create(body);

      toast.success(
        isEdit ? "Product updated" : "Product created",
        isEdit ? form.name : `${form.name} was added to your catalogue`
      );

      onSaved?.(response);
      onClose?.();
    } catch (error) {
      setGlobalError(error.message || "Could not save the product");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit product" : "New product"}
      subtitle={isEdit ? product?.name : "Add an item to your catalogue"}
      icon={isEdit ? "edit" : "plus"}
      footer={
        <>
          <div className="spacer" />
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving} icon={isEdit ? "check" : "plus"}>
            {isEdit ? "Save changes" : "Create product"}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="form-grid" noValidate>
        {globalError ? (
          <div className="auth__error">
            <Icon name="alertCircle" size={16} />
            {globalError}
          </div>
        ) : null}

        <Field label="Product image" error={errors.image} required={!isEdit}>
          <div
            className={`uploader${dragging ? " is-drag" : ""}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              pickFile(event.dataTransfer.files?.[0]);
            }}
          >
            <div className="uploader__preview">
              {preview || existingImage ? (
                <img src={preview || existingImage} alt="" />
              ) : (
                <Icon name="image" size={22} />
              )}
            </div>
            <div className="uploader__meta">
              <div className="uploader__name">{file ? file.name : isEdit ? "Replace image" : "Drop an image here"}</div>
              <div className="uploader__hint">JPG, PNG or WEBP · up to 5 MB</div>
              <div className="row" style={{ gap: 8 }}>
                <Button variant="ghost" size="sm" icon="upload" onClick={() => inputRef.current?.click()}>
                  Choose file
                </Button>
                {file ? (
                  <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
                    Remove
                  </Button>
                ) : null}
              </div>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(event) => pickFile(event.target.files?.[0])}
            />
          </div>
        </Field>

        <Field label="Product name" htmlFor="product-name" error={errors.name} required>
          <Input
            id="product-name"
            placeholder="Casque Bluetooth Pro"
            value={form.name}
            onChange={setField("name")}
            invalid={Boolean(errors.name)}
          />
        </Field>

        <div className="form-grid form-grid--2">
          <Field label="Price (DA)" htmlFor="product-price" error={errors.price} required>
            <Input
              id="product-price"
              type="number"
              min="1"
              step="1"
              placeholder="18900"
              value={form.price}
              onChange={setField("price")}
              invalid={Boolean(errors.price)}
            />
          </Field>

          <Field label="Category" htmlFor="product-category" hint="Used for filters and reports">
            <Input
              id="product-category"
              list="category-options"
              placeholder="Audio"
              value={form.category}
              onChange={setField("category")}
            />
            <datalist id="category-options">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </Field>
        </div>

        <div className="form-grid form-grid--2">
          <Field
            label="Stock on hand"
            htmlFor="product-stock"
            error={errors.stock}
            hint={isEdit ? "Prefer stock in/out to keep the audit trail" : "Initial quantity"}
          >
            <Input
              id="product-stock"
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={setField("stock")}
              invalid={Boolean(errors.stock)}
            />
          </Field>

          <Field label="Low stock threshold" htmlFor="product-threshold" hint="Alerts below this level">
            <Input
              id="product-threshold"
              type="number"
              min="0"
              step="1"
              value={form.lowStockThreshold}
              onChange={setField("lowStockThreshold")}
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
