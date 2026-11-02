import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";

import Icon from "./icons";
import { Avatar, IconButton } from "./ui";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { api } from "../lib/api";
import { classNames } from "../lib/format";

const NAV = [
  { to: "/", label: "Dashboard", icon: "dashboard", end: true, crumb: "Overview" },
  { to: "/products", label: "Products", icon: "box", crumb: "Catalogue" },
  { to: "/inventory", label: "Inventory", icon: "layers", crumb: "Stock" },
  { to: "/orders", label: "Orders", icon: "receipt", crumb: "Sales" },
  { to: "/settings", label: "Settings", icon: "settings", crumb: "Workspace" },
];

const TITLES = {
  "/": { title: "Dashboard", crumb: "Overview" },
  "/products": { title: "Products", crumb: "Catalogue" },
  "/inventory": { title: "Inventory", crumb: "Stock" },
  "/orders": { title: "Orders", crumb: "Sales" },
  "/settings": { title: "Settings", crumb: "Workspace" },
};

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [alerts, setAlerts] = useState(0);
  const [mode, setMode] = useState(null);
  const userMenuRef = useRef(null);

  const loadBadges = useCallback(async () => {
    try {
      const [low, out] = await Promise.all([api.inventory.lowStock(), api.inventory.outOfStock()]);
      setAlerts((low.low_Quantity?.length || 0) + (out.out_Quantity?.length || 0));
    } catch {
      /* badges are not critical */
    }
  }, []);

  useEffect(() => {
    loadBadges();
    api
      .health()
      .then((data) => setMode(data.mode))
      .catch(() => setMode(null));

    const interval = window.setInterval(loadBadges, 60000);
    return () => window.clearInterval(interval);
  }, [loadBadges, location.pathname]);

  useEffect(() => {
    setMenuOpen(false);
    setUserMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) setUserMenu(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const meta = TITLES[location.pathname] || { title: "Stockly", crumb: "Workspace" };

  const sidebar = (
    <aside className={classNames("sidebar", menuOpen && "is-open")}>
      <div className="sidebar__brand">
        <div className="brand-mark">
          <Icon name="box" size={20} strokeWidth={2} />
        </div>
        <div>
          <div className="brand-name">Stockly</div>
          <div className="brand-sub">Product Manager</div>
        </div>
      </div>

      <nav className="nav">
        <div className="nav__label">Workspace</div>
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => classNames("nav__link", isActive && "is-active")}
          >
            <Icon name={item.icon} size={17.5} />
            {item.label}
            {item.to === "/inventory" && alerts > 0 ? <span className="nav__count">{alerts}</span> : null}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar__foot">
        {mode === "demo" ? (
          <div className="sidebar__card">
            <strong>Demo mode</strong>
            <div style={{ marginTop: 4 }}>
              In-memory data, reset on restart. Add <code>MONGO_URL</code> to use MongoDB.
            </div>
          </div>
        ) : null}

        <div className="sidebar__user">
          <Avatar name={user?.name || user?.email || "U"} size="sm" />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="sidebar__user-name">{user?.name || "Store owner"}</div>
            <div className="sidebar__user-mail">{user?.email}</div>
          </div>
          <button className="icon-btn icon-btn--dark" onClick={logout} title="Sign out" aria-label="Sign out">
            <Icon name="logout" size={16} />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="app-shell">
      {sidebar}
      {menuOpen ? <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} /> : null}

      <div className="main">
        <header className="topbar">
          <button
            className="icon-btn mobile-only"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation"
          >
            <Icon name="menu" size={18} />
          </button>

          <div className="topbar__title">
            <span className="topbar__crumb">{meta.crumb}</span>
            <h1 style={{ fontSize: 20 }}>{meta.title}</h1>
          </div>

          <div className="topbar__actions">
            {mode === "demo" ? (
              <span className="badge badge--warn topbar__mode" style={{ padding: "4px 10px" }}>
                Demo data
              </span>
            ) : mode === "mongodb" ? (
              <span className="badge badge--ok topbar__mode" style={{ padding: "4px 10px" }}>
                MongoDB
              </span>
            ) : null}

            <IconButton
              icon={theme === "dark" ? "sun" : "moon"}
              label={theme === "dark" ? "Light mode" : "Dark mode"}
              onClick={toggle}
            />
            <button
              className="icon-btn"
              onClick={() => navigate("/inventory")}
              aria-label="Stock alerts"
              title="Stock alerts"
              style={{ position: "relative" }}
            >
              <Icon name="bell" size={17} />
              {alerts > 0 ? (
                <span
                  style={{
                    position: "absolute",
                    top: -4,
                    right: -4,
                    minWidth: 17,
                    height: 17,
                    borderRadius: 99,
                    background: "var(--danger)",
                    color: "#fff",
                    fontSize: 10,
                    fontWeight: 700,
                    display: "grid",
                    placeItems: "center",
                    padding: "0 4px",
                    border: "2px solid var(--bg)",
                  }}
                >
                  {alerts}
                </span>
              ) : null}
            </button>

            <div ref={userMenuRef} style={{ position: "relative" }}>
              <button
                className="row"
                onClick={() => setUserMenu((open) => !open)}
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 99,
                  padding: "4px 10px 4px 4px",
                  boxShadow: "var(--shadow-xs)",
                  gap: 8,
                  color: "var(--text)",
                }}
                aria-haspopup="menu"
                aria-expanded={userMenu}
              >
                <Avatar name={user?.name || user?.email || "U"} size="sm" />
                <span className="topbar__user-name">
                  {user?.name?.split(" ")[0] || "Account"}
                </span>
                <Icon name="chevronDown" size={14} style={{ color: "var(--text-soft)" }} />
              </button>

              {userMenu ? (
                <div
                  role="menu"
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "calc(100% + 8px)",
                    width: 232,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 14,
                    boxShadow: "var(--shadow-md)",
                    padding: 6,
                    zIndex: 50,
                  }}
                >
                  <div style={{ padding: "9px 10px 10px" }}>
                    <div style={{ fontWeight: 650, fontSize: 13.5 }}>{user?.name || "Store owner"}</div>
                    <div style={{ fontSize: 11.5, color: "var(--text-soft)" }}>{user?.email}</div>
                  </div>
                  <div className="divider" />
                  <Link
                    to="/settings"
                    role="menuitem"
                    className="nav__link"
                    style={{ color: "var(--text)", padding: "9px 10px", fontSize: 13 }}
                  >
                    <Icon name="settings" size={16} /> Settings
                  </Link>
                  <button
                    role="menuitem"
                    onClick={logout}
                    className="nav__link"
                    style={{
                      color: "var(--danger)",
                      padding: "9px 10px",
                      fontSize: 13,
                      width: "100%",
                      border: "none",
                      background: "none",
                      textAlign: "left",
                    }}
                  >
                    <Icon name="logout" size={16} /> Sign out
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
