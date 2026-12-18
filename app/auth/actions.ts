"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function redirectWithMessage(path: string, key: "error" | "message", value: string): never {
  redirect(`${path}?${key}=${encodeURIComponent(value)}`);
}

export async function signInAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) redirectWithMessage("/login", "error", "Indtast din e-mailadresse og adgangskode.");

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirectWithMessage("/login", "error", "Login er ikke tilgængeligt lige nu. Prøv igen om et øjeblik.");
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirectWithMessage("/login", "error", "Login mislykkedes. Kontrollér din e-mailadresse og adgangskode.");
  redirect("/account");
}

export async function signUpAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("display_name") ?? "").trim().slice(0, 80);
  if (!email || password.length < 8) {
    redirectWithMessage("/register", "error", "Indtast en gyldig e-mailadresse og en adgangskode på mindst 8 tegn.");
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirectWithMessage("/register", "error", "Oprettelse af konto er ikke tilgængelig lige nu. Prøv igen om et øjeblik.");
  }

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName, preferred_language: "da" },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback`,
    },
  });
  if (error) redirectWithMessage("/register", "error", "Kontoen kunne ikke oprettes. E-mailadressen kan allerede være i brug. Prøv en anden adresse.");
  redirectWithMessage("/login", "message", "Vi har sendt dig en bekræftelsesmail. Tjek din indbakke for at aktivere kontoen.");
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/");
}
