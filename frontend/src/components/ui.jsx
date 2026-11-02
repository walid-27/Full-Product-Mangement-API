import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import Icon from "./icons";
import { classNames, initials } from "../lib/format";

/* -------------------------------------------------------------------------- */
/* Buttons                                                                    */
/* -------------------------------------------------------------------------- */

export function Button({
  children,
  variant = "primary",
  size,
  icon,
  iconRight,
  loading = false,
  className = "",
  type = "button",
  ...rest
}) {
  return (
    <button
      type={type}
      className={classNames("btn", `btn--${variant}`, size === "sm" && "btn--sm", className)}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading ? <Spinner size={15} /> : icon ? <Icon name={icon} size={16} /> : null}
      {children}
      {iconRight && !loading ? <Icon name={iconRight} size={16} /> : null}
    </button>
  );
}

export function IconButton({ icon, label, className = "", tone, size = 17, ...rest }) {
  return (
    <button
      type="button"
      className={classNames("icon-btn", tone === "danger" && "is-danger", className)}
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon name={icon} size={size} />
    </button>
  );
}

export function Spinner({ size = 16, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={classNames("spin", className)}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Form fields                                                                */
/* -------------------------------------------------------------------------- */

export function Field({ label, hint, error, children, className = "", htmlFor, required }) {
  return (
    <div className={classNames("field", className)}>
      {label ? (
        <label className="field__label" htmlFor={htmlFor}>
          {label}
          {required ? <span style={{ color: "var(--danger)" }}>*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <span className="field__error">
          <Icon name="alertCircle" size={13} /> {error}
        </span>
      ) : hint ? (
        <span className="field__hint">{hint}</span>
      ) : null}
    </div>
  );
}

export function Input({ className = "", invalid, ...rest }) {
  return <input className={classNames("input", invalid && "has-error", className)} {...rest} />;
}

export function Select({ className = "", invalid, children, ...rest }) {
  return (
    <select className={classNames("select", invalid && "has-error", className)} {...rest}>
      {children}
    </select>
  );
}

export function Textarea({ className = "", ...rest }) {
  return <textarea className={classNames("textarea", className)} {...rest} />;
}

export function SearchInput({ value, onChange, placeholder = "Search…" }) {
  return (
    <div className="search">
      <Icon name="search" size={16} />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Badges                                                                     */
/* -------------------------------------------------------------------------- */

export function StatusBadge({ status }) {
  return <span className={`badge badge--${status}`}>{status}</span>;
}

export function StockBadge({ stock, threshold = 5 }) {
  if (Number(stock) === 0) {
    return <span className="badge badge--danger">Out of stock</span>;
  }

  if (Number(stock) <= Number(threshold)) {
    return <span className="badge badge--warn">Low stock</span>;
  }

  return <span className="badge badge--ok">In stock</span>;
}

export function Avatar({ name, size = "md" }) {
  return (
    <span className={classNames("avatar", size === "sm" && "avatar--sm", size === "lg" && "avatar--lg")}>
      {initials(name)}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Overlays                                                                   */
/* -------------------------------------------------------------------------- */

function useLockBody(open) {
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
  closeOnBackdrop = true,
  icon,
}) {
  useLockBody(open);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="overlay"
      onMouseDown={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        className={classNames("modal", size === "sm" && "modal--sm", size === "lg" && "modal--lg")}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
      >
        <div className="modal__head">
          {icon ? (
            <div className="stat__icon" style={{ marginTop: 2 }}>
              <Icon name={icon} size={18} />
            </div>
          ) : null}
          <div style={{ minWidth: 0 }}>
            <h2>{title}</h2>
            {subtitle ? <div className="modal__sub">{subtitle}</div> : null}
          </div>
          <IconButton icon="x" label="Close" onClick={onClose} className="modal__close" />
        </div>
        <div className="modal__body">{children}</div>
        {footer ? <div className="modal__foot">{footer}</div> : null}
      </div>
    </div>,
    document.body
  );
}

export function Drawer({ open, onClose, title, subtitle, children, footer }) {
  useLockBody(open);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="overlay overlay--right"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal__head" style={{ borderBottom: "1px solid var(--border)", paddingBottom: 16 }}>
          <div style={{ minWidth: 0 }}>
            <h2>{title}</h2>
            {subtitle ? <div className="modal__sub">{subtitle}</div> : null}
          </div>
          <IconButton icon="x" label="Close" onClick={onClose} className="modal__close" />
        </div>
        <div className="drawer__body">{children}</div>
        {footer ? <div className="modal__foot">{footer}</div> : null}
      </aside>
    </div>,
    document.body
  );
}

export function ConfirmDialog({
  open,
  title = "Are you sure?",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  loading = false,
  onConfirm,
  onClose,
}) {
  const headingId = useId();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={<span id={headingId}>{title}</span>}
      size="sm"
      icon={tone === "danger" ? "alert" : "info"}
      footer={
        <>
          <div className="spacer" />
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="muted" style={{ fontSize: 13.5 }}>
        {message}
      </p>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* States & layout helpers                                                    */
/* -------------------------------------------------------------------------- */

export function EmptyState({ icon = "box", title, message, action }) {
  return (
    <div className="empty">
      <div className="empty__icon">
        <Icon name={icon} size={24} />
      </div>
      <h3>{title}</h3>
      {message ? <p>{message}</p> : null}
      {action}
    </div>
  );
}

export function Skeleton({ width = "100%", height = 14, radius = 8, style }) {
  return <div className="skeleton" style={{ width, height, borderRadius: radius, ...style }} />;
}

export function TableSkeleton({ rows = 5, columns = 4 }) {
  return (
    <div style={{ padding: "6px 0" }}>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="list-row">
          <Skeleton width={42} height={42} radius={10} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7 }}>
            <Skeleton width={`${45 + ((rowIndex * 13) % 35)}%`} height={11} />
            <Skeleton width={`${22 + ((rowIndex * 7) % 18)}%`} height={9} />
          </div>
          {Array.from({ length: Math.max(columns - 2, 1) }).map((__, index) => (
            <Skeleton key={index} width={62} height={11} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Pagination({ page = 1, totalPages = 1, total = 0, limit = 12, onChange }) {
  if (!total) return null;

  const pages = [];
  const clamp = Math.min(Math.max(page, 1), Math.max(totalPages, 1));

  if (totalPages <= 7) {
    for (let index = 1; index <= totalPages; index += 1) pages.push(index);
  } else if (clamp <= 4) {
    pages.push(1, 2, 3, 4, 5, "…", totalPages);
  } else if (clamp >= totalPages - 3) {
    pages.push(1, "…", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
  } else {
    pages.push(1, "…", clamp - 1, clamp, clamp + 1, "…", totalPages);
  }

  const from = (clamp - 1) * limit + 1;
  const to = Math.min(clamp * limit, total);

  return (
    <div className="pagination">
      <span className="pagination__info">
        Showing <strong>{from}</strong>–<strong>{to}</strong> of <strong>{total}</strong>
      </span>
      <button className="page-btn" onClick={() => onChange(clamp - 1)} disabled={clamp <= 1} aria-label="Previous page">
        <Icon name="chevronLeft" size={15} />
      </button>
      {pages.map((value, index) =>
        value === "…" ? (
          <span key={`dots-${index}`} className="page-dots">
            …
          </span>
        ) : (
          <button
            key={value}
            className={classNames("page-btn", value === clamp && "is-active")}
            onClick={() => onChange(value)}
          >
            {value}
          </button>
        )
      )}
      <button
        className="page-btn"
        onClick={() => onChange(clamp + 1)}
        disabled={clamp >= totalPages}
        aria-label="Next page"
      >
        <Icon name="chevronRight" size={15} />
      </button>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          role="tab"
          aria-selected={value === tab.value}
          className={classNames("tabs__btn", value === tab.value && "is-active")}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
          {tab.count !== undefined ? <span className="badge badge--neutral badge--no-dot">{tab.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

/** Focus a ref helper used by modals/forms. */
export const useFocus = () => {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && typeof ref.current.focus === "function") {
      window.setTimeout(() => ref.current?.focus(), 60);
    }
  }, []);
  return ref;
};
