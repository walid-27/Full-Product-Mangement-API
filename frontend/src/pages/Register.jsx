import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthShell from "../components/AuthShell";
import Icon from "../components/icons";
import { Button, Field, Input } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState("");
  const [loading, setLoading] = useState(false);

  const setField = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setGlobalError("");
  };

  const submit = async (event) => {
    event.preventDefault();

    const nextErrors = {};
    if (form.name.trim().length < 2) nextErrors.name = "Enter your full name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) nextErrors.email = "Enter a valid email";
    if (form.password.length < 6) nextErrors.password = "At least 6 characters";
    if (form.password !== form.confirm) nextErrors.confirm = "Passwords do not match";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    setGlobalError("");

    try {
      const profile = await register(form.name.trim(), form.email.trim(), form.password);
      toast.success("Account created", `Welcome aboard, ${profile.name || form.name}`);
      navigate("/", { replace: true });
    } catch (error) {
      setGlobalError(error.message || "Unable to create the account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Set up your shop in a few seconds — no credit card, no setup.">
      {globalError ? (
        <div className="auth__error">
          <Icon name="alertCircle" size={16} />
          {globalError}
        </div>
      ) : null}

      <form onSubmit={submit} className="form-grid" noValidate>
        <Field label="Full name" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            placeholder="Amine Bensalem"
            autoComplete="name"
            value={form.name}
            onChange={setField("name")}
            invalid={Boolean(errors.name)}
            autoFocus
          />
        </Field>

        <Field label="Email" htmlFor="email" error={errors.email}>
          <Input
            id="email"
            type="email"
            placeholder="you@shop.dz"
            autoComplete="email"
            value={form.email}
            onChange={setField("email")}
            invalid={Boolean(errors.email)}
          />
        </Field>

        <div className="form-grid form-grid--2" style={{ gap: 12 }}>
          <Field label="Password" htmlFor="password" error={errors.password} hint="6+ characters">
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              value={form.password}
              onChange={setField("password")}
              invalid={Boolean(errors.password)}
            />
          </Field>

          <Field label="Confirm" htmlFor="confirm" error={errors.confirm}>
            <Input
              id="confirm"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              value={form.confirm}
              onChange={setField("confirm")}
              invalid={Boolean(errors.confirm)}
            />
          </Field>
        </div>

        <Button type="submit" loading={loading} className="btn--block">
          Create account
        </Button>
      </form>

      <div className="auth__foot">
        Already have an account? <Link to="/login">Sign in</Link>
      </div>
    </AuthShell>
  );
}
