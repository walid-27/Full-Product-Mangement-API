import React from "react";
import { Link } from "react-router-dom";

import Icon from "../components/icons";

export default function NotFound() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div className="card" style={{ padding: 40, textAlign: "center", maxWidth: 440 }}>
        <div className="empty__icon" style={{ margin: "0 auto 14px" }}>
          <Icon name="search" size={24} />
        </div>
        <h2 style={{ marginBottom: 6 }}>Page not found</h2>
        <p className="muted" style={{ fontSize: 13.5, marginBottom: 20 }}>
          This route doesn’t exist in the app.
        </p>
        <Link className="btn btn--primary" to="/">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
