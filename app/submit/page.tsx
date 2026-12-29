import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { submitOfferAction } from "@/app/submit/actions";

type Props = { searchParams: Promise<{ error?: string; success?: string }> };

export default async function SubmitOfferPage({ searchParams }: Props) {
  const params = await searchParams;
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return <main className="auth-page" lang="da"><section className="auth-card"><h1>Tilføj et tilbud</h1><p>Indsendelse af tilbud åbner, når databasen er koblet på.</p><Link href="/">Tilbage til forsiden</Link></section></main>;
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?error=${encodeURIComponent("Log ind for at tilføje et tilbud.")}`);

  return (
    <main className="auth-page" lang="da">
      <section className="auth-card submit-card">
        <Link href="/" className="auth-brand">TilbudJagt.dk</Link>
        <h1>Del et tilbud med fællesskabet</h1>
        <p>Alle tilbud gennemgås, før de vises for besøgende. Brug ikke korte eller usikre links.</p>
        {params.error && <div className="auth-alert error">{params.error}</div>}
        {params.success && <div className="auth-alert success">Vi har modtaget dit tilbud. Det vises, når det er gennemgået og godkendt.</div>}
        <form action={submitOfferAction} className="auth-form">
          <label>Produkt eller tilbud<input name="title" required minLength={5} maxLength={120} /></label>
          <label>Kategori
            <select name="category" required defaultValue="electronics">
              <option value="electronics">Elektronik</option><option value="home">Bolig</option>
              <option value="fashion">Mode</option><option value="groceries">Dagligvarer</option>
              <option value="beauty">Skønhed</option><option value="sports">Sport og fritid</option>
              <option value="travel">Rejser</option><option value="other">Andet</option>
            </select>
          </label>
          <label>Aktuel pris (DKK)<input name="price" inputMode="decimal" placeholder="Fx 199" /></label>
          <label>Førpris (DKK)<input name="original_price" inputMode="decimal" placeholder="Fx 299" /></label>
          <label>Link til produktsiden (skal starte med https)<input name="product_url" type="url" required placeholder="https://butik.dk/produkt" /></label>
          <label>Yderligere detaljer<textarea name="description" rows={4} maxLength={2000} /></label>
          <button type="submit">Send til gennemgang</button>
        </form>
        <Link href="/" className="auth-back">Tilbage til forsiden</Link>
      </section>
    </main>
  );
}
