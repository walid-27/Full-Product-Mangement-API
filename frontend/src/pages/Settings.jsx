import React from "react";

import Icon from "../components/icons";
import { Avatar, Button, Skeleton } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { classNames, date } from "../lib/format";
import { useApiResource } from "../lib/hooks";

const ENDPOINTS = [
  ["POST", "/auth/register", "Create an account", "post"],
  ["POST", "/auth/login", "Get a 12h JWT", "post"],
  ["GET", "/auth/me", "Current profile", "get"],
  ["POST", "/api/product", "Create a product (multipart)", "post"],
  ["GET", "/api/product", "Search · filter · sort · paginate", "get"],
  ["PATCH", "/api/product/:id", "Update a product", "patch"],
  ["DELETE", "/api/product/:id", "Delete a product", "delete"],
  ["GET", "/api/product/analysis", "Catalogue analytics", "get"],
  ["POST", "/api/quantity/stock-in/:id", "Add stock", "post"],
  ["POST", "/api/quantity/stock-out/:id", "Remove stock", "post"],
  ["GET", "/api/quantity/low-stock", "Low stock products", "get"],
  ["GET", "/api/quantity/out-stock", "Out of stock products", "get"],
  ["GET", "/api/quantity/movements", "Movement history", "get"],
  ["POST", "/api/order", "Create order + deduct stock", "post"],
  ["GET", "/api/order", "List orders", "get"],
  ["GET", "/api/order/:id", "Order detail", "get"],
  ["PATCH", "/api/order/:id", "Update order status", "patch"],
];

export default function Settings() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();

  const profileRes = useApiResource(() => api.auth.me(), []);
  const healthRes = useApiResource(() => api.health(), []);

  const profile = profileRes.data?.user || user || {};
  const health = healthRes.data;

  const testConnection = async () => {
    try {
      const data = await api.health();
      toast.success("API reachable", `${data.status.toUpperCase()} · ${data.mode} mode`);
      healthRes.refresh();
    } catch (error) {
      toast.error("API unreachable", error.message);
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <div className="page-head__meta">Your account, the API connection and the endpoints this UI uses.</div>
        </div>
      </div>

      <div className="two-col">
        <div className="stack">
          <div className="card">
            <div className="card__head">
              <h3>Account</h3>
              <div className="card__actions">
                <span className="badge badge--ok">Signed in</span>
              </div>
            </div>
            <div className="card__body">
              <div className="row" style={{ gap: 16, alignItems: "flex-start" }}>
                <Avatar name={profile.name || profile.email || "U"} size="lg" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  {profileRes.loading && !profile.name ? (
                    <div className="stack" style={{ gap: 8 }}>
                      <Skeleton width="50%" height={18} />
                      <Skeleton width="70%" height={12} />
                    </div>
                  ) : (
                    <>
                      <div style={{ fontSize: 17, fontWeight: 680 }}>{profile.name || "Store owner"}</div>
                      <div className="muted" style={{ fontSize: 13 }}>
                        {profile.email}
                      </div>
                      <div className="soft" style={{ fontSize: 12, marginTop: 6 }}>
                        <Icon name="clock" size={12} style={{ verticalAlign: "-2px" }} />{" "}
                        {profile.createdAt ? `Member since ${date(profile.createdAt)}` : "Session active"}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="divider" style={{ margin: "18px 0" }} />

              <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
                <Button variant="ghost" icon="key" onClick={testConnection}>
                  Test API connection
                </Button>
                <Button variant="danger" icon="logout" onClick={logout}>
                  Sign out
                </Button>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card__head">
              <div>
                <h3>Appearance</h3>
                <div className="card__sub">Saved on this device</div>
              </div>
            </div>
            <div className="card__body row" style={{ gap: 12, flexWrap: "wrap" }}>
              <div className="segmented">
                <button className={classNames(theme === "light" && "is-active")} onClick={() => theme === "dark" && toggle()}>
                  <Icon name="sun" size={14} /> Light
                </button>
                <button className={classNames(theme === "dark" && "is-active")} onClick={() => theme === "light" && toggle()}>
                  <Icon name="moon" size={14} /> Dark
                </button>
              </div>
              <span className="soft" style={{ fontSize: 12.5 }}>
                Follows your system preference on first visit.
              </span>
            </div>
          </div>

          <div className="card">
            <div className="card__head">
              <div>
                <h3>Backend</h3>
                <div className="card__sub">Same origin as this frontend</div>
              </div>
              <div className="card__actions">
                <Button variant="ghost" size="sm" icon="refresh" onClick={healthRes.refresh}>
                  Reload
                </Button>
              </div>
            </div>
            <div className="card__body stack" style={{ gap: 14 }}>
              {healthRes.loading ? (
                <Skeleton height={54} radius={12} />
              ) : healthRes.error ? (
                <div className="notice notice--warn">
                  <Icon name="alert" size={16} />
                  <div>
                    <strong>API offline.</strong> {healthRes.error.message}
                  </div>
                </div>
              ) : (
                <>
                  <div className="row" style={{ gap: 10 }}>
                    <span className={`dot${health?.status === "ok" ? "" : " is-off"}`} />
                    <div>
                      <div style={{ fontWeight: 640, fontSize: 13.5 }}>
                        {health?.status === "ok" ? "Connected" : "Unavailable"} ·{" "}
                        {health?.mode === "mongodb" ? "MongoDB persistence" : "In-memory demo data"}
                      </div>
                      <div className="soft" style={{ fontSize: 11.5 }}>
                        uptime {Math.floor((health?.uptime || 0) / 60)}m {Math.round((health?.uptime || 0) % 60)}s ·{" "}
                        {health?.time ? date(health.time) : ""}
                      </div>
                    </div>
                  </div>

                  {health?.mode === "demo" ? (
                    <div className="notice">
                      <Icon name="info" size={16} />
                      <div>
                        <strong>Demo mode.</strong> The API runs without MongoDB, using in-memory data seeded with one
                        store. Demo credentials: <code>{health.demoAccount?.email}</code> /{" "}
                        <code>{health.demoAccount?.password}</code>. Add <code>MONGO_URL</code> to <code>.env</code>{" "}
                        and restart to use a real database.
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card__head">
            <div>
              <h3>API surface</h3>
              <div className="card__sub">Every endpoint this app talks to</div>
            </div>
          </div>
          <div className="card__body">
            {ENDPOINTS.map(([method, path, description, tone]) => (
              <div className="endpoint" key={`${method}-${path}`}>
                <span className={`method method--${tone}`}>{method}</span>
                <code>{path}</code>
                <span className="endpoint__desc">{description}</span>
              </div>
            ))}
            <div className="notice" style={{ marginTop: 16 }}>
              <Icon name="shield" size={16} />
              <div>
                All product, stock and order routes are protected with a Bearer JWT issued by{" "}
                <code>/auth/login</code>.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
