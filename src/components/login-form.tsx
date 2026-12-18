"use client";

import { createAuthClient } from "better-auth/react";
import { useForm } from "react-hook-form";
import { adminGet } from "@/lib/api/admin";
import { ApiError, apiRequest } from "@/lib/api/client";

const auth = createAuthClient({ basePath: "/api/auth" });

type LoginFields = { email: string; password: string };

export function LoginForm() {
  const { register, handleSubmit, resetField, setError, formState: { errors, isSubmitting } } =
    useForm<LoginFields>();
  const genericError = "Connexion impossible. Vérifiez vos identifiants et réessayez.";

  return (
    <form className="login-fields" onSubmit={handleSubmit(async ({ email, password }) => {
      try {
        const result = await auth.signIn.email({ email: email.trim(), password, rememberMe: false });
        if (result.error) {
          setError("root", { message: genericError });
          return;
        }
        try {
          await adminGet("/api/v1/admin/session");
        } catch (error) {
          if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
            await apiRequest("/api/auth/sign-out", () => undefined, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: "{}",
            }).catch(() => undefined);
          }
          throw error;
        }
        window.location.replace("/");
      } catch {
        setError("root", { message: genericError });
      } finally {
        resetField("password");
      }
    })}>
      <label htmlFor="email">Adresse e-mail</label>
      <input id="email" type="email" autoComplete="username" required maxLength={254} disabled={isSubmitting}
        {...register("email", { required: true, maxLength: 254 })} />
      <label htmlFor="password">Mot de passe</label>
      <input id="password" type="password" autoComplete="current-password" required maxLength={128}
        disabled={isSubmitting} {...register("password", { required: true, maxLength: 128 })} />
      {errors.root?.message && <p className="form-error" role="alert">{errors.root.message}</p>}
      <button className="button button-primary" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Connexion en cours…" : "Se connecter"}
      </button>
    </form>
  );
}
