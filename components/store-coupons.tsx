import type { Coupon } from "@/lib/coupons";

function formatChecked(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("da-DK", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Copenhagen",
  }).format(date);
}

/**
 * Official partner codes for one store. Only active codes are passed in
 * (lib/coupons ACTIVE_COUPONS drops expired codes), and every code shows the
 * date it was last reviewed.
 */
export default function StoreCoupons({
  storeName,
  coupons,
  checkedAt,
}: {
  storeName: string;
  coupons: Coupon[];
  checkedAt: string;
}) {
  if (coupons.length === 0) return null;
  const checked = formatChecked(checkedAt);
  return (
    <section className="store-deals-compact store-coupons" aria-label="Rabatkoder">
      <h2>Rabatkoder til {storeName}</h2>
      <ul>
        {coupons.map((coupon) => (
          <li key={`${coupon.slug}-${coupon.code}`}>
            <a
              href={coupon.url}
              target="_blank"
              rel="sponsored nofollow noopener noreferrer"
              data-affiliate="1"
              className="store-deal-link tj-affiliate-cta"
            >
              <span className="store-deal-title">{coupon.title}</span>
              <span className="store-deal-price">
                Kode <strong>{coupon.code}</strong>
              </span>
              <span className="store-deal-discount">Rabatkode</span>
              {checked && (
                <span className="store-deal-checked">Sidst tjekket {checked}</span>
              )}
              <span className="tj-reklamelink">Reklamelink</span>
            </a>
            <p className="store-deals-note">
              {coupon.description}
              {coupon.conditions ? ` ${coupon.conditions}` : ""}
              {coupon.exclusions ? ` ${coupon.exclusions}` : ""}
              {coupon.expires ? ` Udløb: ${coupon.expires}.` : ""}
            </p>
          </li>
        ))}
      </ul>
      <p className="store-deals-note">
        Koderne er officielle partnerkoder. Kontroller altid koden og vilkårene
        hos butikken, før du betaler.
      </p>
    </section>
  );
}
