import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signOutAction } from "@/app/auth/actions";

export const metadata: Metadata = {
  title: "Min konto | TilbudJagt.dk",
  description: "Se dine gemte tilbud og administrer din TilbudJagt-konto.",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    redirect(`/login?error=${encodeURIComponent("Kontoen er ikke tilgængelig lige nu. Prøv igen senere.")}`);
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className="auth-page" dir="ltr">
      <section className="auth-card">
        <Link href="/" className="auth-brand">TilbudJagt.dk</Link>
        <h1>Min konto</h1>
        <p>Du er logget ind. Her kan du se kontoen og de tilbud, du gemmer undervejs.</p>
        <div className="account-email"><strong>E-mail</strong><span>{user.email}</span></div>
        <div className="account-note">
          <strong>Gemte tilbud</strong>
          <p>Du har endnu ikke gemt nogen tilbud. Gå på opdagelse i butikkerne, og gem de tilbud, du vil vende tilbage til.</p>
          <Link href="/butikker" className="auth-back">Se alle butikker</Link>
        </div>
        <p className="auth-switch">Vil du have vores gratis tilbudsbrev? <Link href="/vip">Tilmeld tilbudsbrevet</Link></p>
        <form action={signOutAction}><button type="submit">Log ud</button></form>
        <Link href="/" className="auth-back">Tilbage til forsiden</Link>
      </section>
    </main>
  );
}
