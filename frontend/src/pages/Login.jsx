import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import AuthShell from "../components/AuthShell";
import Icon from "../components/icons";
import { Button, Field, Input } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";

const DEMO = { email: "demo@stockly.dz", password: "demo1234" };

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    api
      .health()
      .then((data) => setDemoMode(data.mode === "demo"))
      .catch(() => setDemoMode(false));
  }, []);

  const setField = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setGlobalError("");
  };

  const submit = async (event) => {
    event?.preventDefault();

    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = "Enter your email";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) nextErrors.email = "Enter a valid email";
    if (!form.password) nextErrors.password = "Enter your password";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    setGlobalError("");

    try {
      const profile = await login(form.email.trim(), form.password);
      toast.success("Welcome back", `${profile.name || profile.email} · signed in`);
      navigate(location.state?.from || "/", { replace: true });
    } catch (error) {
      setGlobalError(error.message || "Unable to sign in");
    } finally {
      setLoading(false);
    }
  };

  const useDemoAccount = async () => {
    setForm(DEMO);
    setLoading(true);
    setGlobalError("");

    try {
      await login(DEMO.email, DEMO.password);
      toast.success("Demo workspace ready", "Signed in as Amine Bensalem");
      navigate("/", { replace: true });
    } catch (error) {
      setGlobalError(error.message || "Demo account unavailable");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      subtitle="Access your catalogue, stock movements and orders."
    >
      {globalError ? (
        <div className="auth__error">
          <Icon name="alertCircle" size={16} />
          {globalError}
        </div>
      ) : null}

      <form onSubmit={submit} className="form-grid" noValidate>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@shop.dz"
            value={form.email}
            onChange={setField("email")}
            invalid={Boolean(errors.email)}
            autoFocus
          />
        </Field>

        <Field label="Password" htmlFor="password" error={errors.password}>
          <div className="input-wrap">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              value={form.password}
              onChange={setField("password")}
              invalid={Boolean(errors.password)}
              style={{ paddingRight: 44 }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              style={{
                position: "absolute",
                right: 10,
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                color: "var(--text-soft)",
                display: "grid",
                placeItems: "center",
              }}
            >
              <Icon name="eye" size={17} />
            </button>
          </div>
        </Field>

        <Button type="submit" loading={loading} className="btn--block">
          Sign in
        </Button>
      </form>

      {demoMode ? (
        <div className="auth__demo">
          <Icon name="sparkles" size={16} style={{ color: "var(--primary)", flex: "none" }} />
          <div style={{ flex: 1 }}>
            Demo workspace: <code>{DEMO.email}</code> / <code>{DEMO.password}</code>
          </div>
          <button className="btn btn--soft btn--sm" type="button" onClick={useDemoAccount} disabled={loading}>
            Use it
          </button>
        </div>
      ) : null}

      <div className="auth__foot">
        New here? <Link to="/register">Create an account</Link>
      </div>
    </AuthShell>
  );
}
