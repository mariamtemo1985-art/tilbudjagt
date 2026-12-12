import type { Metadata } from "next";
import Link from "next/link";
import { signInAction } from "@/app/auth/actions";

export const metadata: Metadata = {
  title: "Log ind | TilbudJagt.dk",
  description:
    "Log ind på din TilbudJagt-konto for at gemme tilbud og følge dine favoritbutikker.",
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<{ error?: string; message?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  return (
    <main className="auth-page" dir="ltr">
      <section className="auth-card">
        <Link href="/" className="auth-brand">TilbudJagt.dk</Link>
        <h1>Log ind</h1>
        <p>Log ind for at gemme tilbud, følge dine favoritbutikker og samle dine tilbud ét sted.</p>
        {params.error && <div className="auth-alert error">{params.error}</div>}
        {params.message && <div className="auth-alert success">{params.message}</div>}
        <form action={signInAction} className="auth-form">
          <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
          <label>Adgangskode<input name="password" type="password" autoComplete="current-password" required /></label>
          <button type="submit">Log ind</button>
        </form>
        <p className="auth-switch">Har du ikke en konto? <Link href="/register">Opret en gratis konto</Link></p>
        <p className="auth-switch">Vil du kun have besked om VIP? <Link href="/vip">Tilmeld tilbudsbrevet</Link></p>
        <Link href="/" className="auth-back">Tilbage til forsiden</Link>
      </section>
    </main>
  );
}
