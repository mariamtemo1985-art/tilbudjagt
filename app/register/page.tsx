import type { Metadata } from "next";
import Link from "next/link";
import { signUpAction } from "@/app/auth/actions";

export const metadata: Metadata = {
  title: "Opret konto | TilbudJagt.dk",
  description:
    "Opret en gratis TilbudJagt-konto og gem de tilbud og butikker, du vil vende tilbage til.",
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<{ error?: string }> };

export default async function RegisterPage({ searchParams }: Props) {
  const params = await searchParams;
  return (
    <main className="auth-page" dir="ltr">
      <section className="auth-card">
        <Link href="/" className="auth-brand">TilbudJagt.dk</Link>
        <h1>Opret en gratis konto</h1>
        <p>Gem tilbud, følg dine favoritbutikker og få et samlet overblik over det, du vil købe senere.</p>
        {params.error && <div className="auth-alert error">{params.error}</div>}
        <form action={signUpAction} className="auth-form">
          <label>Navn (valgfrit)<input name="display_name" type="text" autoComplete="name" maxLength={80} /></label>
          <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
          <label>Adgangskode<input name="password" type="password" autoComplete="new-password" minLength={8} required /><small>Mindst 8 tegn.</small></label>
          <button type="submit">Opret konto</button>
        </form>
        <p className="auth-switch">Har du allerede en konto? <Link href="/login">Log ind</Link></p>
        <p className="auth-switch">Vil du kun have besked om VIP? <Link href="/vip">Tilmeld VIP-interesselisten</Link></p>
        <Link href="/" className="auth-back">Tilbage til forsiden</Link>
      </section>
    </main>
  );
}
