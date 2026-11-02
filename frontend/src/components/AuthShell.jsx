import React from "react";
import { Link } from "react-router-dom";

import Icon from "./icons";

const FEATURES = [
  {
    icon: "box",
    title: "Catalogue in one place",
    text: "Create products with photos, prices and categories — search, filter and sort instantly.",
  },
  {
    icon: "layers",
    title: "Stock that never lies",
    text: "Stock-in / stock-out movements, low-stock alerts and a full audit trail.",
  },
  {
    icon: "truck",
    title: "Algerian orders ready",
    text: "Home or desk delivery, 05/06/07 phone validation and live order statuses.",
  },
];

export default function AuthShell({ children, title, subtitle }) {
  return (
    <div className="auth">
      <aside className="auth__aside">
        <Link to="/" className="auth__brand" style={{ textDecoration: "none" }}>
          <span className="brand-mark">
            <Icon name="box" size={20} strokeWidth={2} />
          </span>
          Stockly
        </Link>

        <div className="auth__pitch">
          <h1>
            Every product,
            <br />
            every movement,
            <br />
            one calm dashboard.
          </h1>
          <p>
            Stockly is the front office for your product API — catalogue, inventory and delivery
            orders, wired straight to your Express backend.
          </p>

          <div className="auth__features">
            {FEATURES.map((feature) => (
              <div className="auth__feature" key={feature.title}>
                <span className="auth__feature-icon">
                  <Icon name={feature.icon} size={16} />
                </span>
                <span>
                  <strong style={{ display: "block", color: "#fff", fontWeight: 640 }}>{feature.title}</strong>
                  {feature.text}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="auth__aside-foot">
          Connected to <code style={{ color: "#b7baff" }}>/api/product</code> ·{" "}
          <code style={{ color: "#b7baff" }}>/api/quantity</code> ·{" "}
          <code style={{ color: "#b7baff" }}>/api/order</code> ·{" "}
          <code style={{ color: "#b7baff" }}>/auth</code>
        </div>
      </aside>

      <section className="auth__panel">
        <div className="auth__form">
          <div>
            <h2>{title}</h2>
            <p className="auth__sub">{subtitle}</p>
          </div>
          {children}
        </div>
      </section>
    </div>
  );
}
