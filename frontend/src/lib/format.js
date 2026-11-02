/* Small formatting helpers shared across the app. */

const moneyFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-US");

export const money = (value, { compact = false, suffix = " DA" } = {}) => {
  const amount = Number(value || 0);

  if (compact && Math.abs(amount) >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(amount % 1_000_000 === 0 ? 0 : 1)}M${suffix}`;
  }

  if (compact && Math.abs(amount) >= 10_000) {
    return `${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k${suffix}`;
  }

  return `${moneyFormatter.format(amount)}${suffix}`;
};

export const number = (value) => numberFormatter.format(Number(value || 0));

export const date = (value, options = {}) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options,
  });
};

export const dateTime = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";

  return `${date(value)} · ${parsed.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
};

export const relative = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";

  const diff = Date.now() - parsed.getTime();
  const minutes = Math.round(diff / 60000);

  if (Math.abs(minutes) < 1) return "just now";
  if (Math.abs(minutes) < 60) return `${minutes}m ago`;

  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return `${hours}h ago`;

  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return `${days}d ago`;

  return date(value);
};

export const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "?";

export const orderRef = (id = "") => `#${String(id).slice(-6).toUpperCase()}`;

export const imageUrl = (filename) => {
  if (!filename) return "";
  if (/^(https?:|data:)/.test(filename)) return filename;
  return `/uploads/${filename}`;
};

export const classNames = (...values) => values.filter(Boolean).join(" ");
