interface Banner {
  id: number;
  title: string;
  description?: string | null;
  imageUrl: string;
  linkUrl?: string | null;
  order: number;
}

interface BannerCarouselProps {
  banners: Banner[];
}

function BannerImage({ banner, eager, decorative = false }: { banner: Banner; eager: boolean; decorative?: boolean }) {
  const image = (
    <img
      src={banner.imageUrl}
      alt={decorative ? "" : banner.title || "Banner promocional MD Recargas"}
      aria-hidden={decorative}
      fetchPriority={eager ? "high" : "auto"}
      loading={eager ? "eager" : "lazy"}
      className="block h-auto w-full max-w-none select-none"
      draggable={false}
    />
  );

  if (!banner.linkUrl) {
    return <div className="flex w-screen shrink-0 items-center justify-center bg-[#171717]">{image}</div>;
  }

  return (
    <a
      href={banner.linkUrl}
      aria-label={decorative ? undefined : `Abrir banner: ${banner.title || "MD Recargas"}`}
      tabIndex={decorative ? -1 : undefined}
      className="block w-screen shrink-0 bg-[#171717] outline-none focus-visible:ring-2 focus-visible:ring-[#f5b721] focus-visible:ring-inset"
    >
      {image}
    </a>
  );
}

export default function BannerCarousel({ banners }: BannerCarouselProps) {
  if (!banners?.length) return null;

  const orderedBanners = [...banners].sort((a, b) => a.order - b.order);

  return (
    <section className="relative w-full overflow-hidden bg-[#171717]" aria-label="Banners em destaque">
      <div className="md-banner-viewport overflow-hidden">
        <div className="md-banner-track flex w-max items-start">
          <div className="flex items-start">
            {orderedBanners.map((banner, index) => (
              <BannerImage key={`banner-${banner.id}`} banner={banner} eager={index === 0} />
            ))}
          </div>
          <div className="flex items-start" aria-hidden="true">
            {orderedBanners.map((banner) => (
              <BannerImage key={`banner-duplicate-${banner.id}`} banner={banner} eager={false} decorative />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
