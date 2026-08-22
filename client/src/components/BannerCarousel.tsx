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

function BannerImage({ banner, eager }: { banner: Banner; eager: boolean }) {
  const image = (
    <img
      src={banner.imageUrl}
      alt={banner.title || "Banner promocional MD Recargas"}
      fetchPriority={eager ? "high" : "auto"}
      loading={eager ? "eager" : "lazy"}
      className="block h-full w-auto max-w-none object-contain transition-transform duration-500 ease-out hover:scale-[1.012]"
    />
  );

  if (!banner.linkUrl) {
    return <div className="flex h-full shrink-0 items-center">{image}</div>;
  }

  return (
    <a
      href={banner.linkUrl}
      aria-label={`Abrir banner: ${banner.title || "MD Recargas"}`}
      className="flex h-full shrink-0 items-center outline-none focus-visible:ring-2 focus-visible:ring-[#f5b721] focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717]"
    >
      {image}
    </a>
  );
}

export default function BannerCarousel({ banners }: BannerCarouselProps) {
  if (!banners?.length) return null;

  const orderedBanners = [...banners].sort((a, b) => a.order - b.order);

  return (
    <section
      className="relative w-full overflow-hidden bg-[#171717]"
      aria-label="Banners em destaque"
    >
      <div className="md-banner-viewport overflow-hidden">
        <div className="md-banner-track flex h-[clamp(180px,31vw,430px)] w-max min-w-full items-center py-2 sm:py-3">
          <div className="flex items-center gap-4 sm:gap-6">
            {orderedBanners.map((banner, index) => (
              <BannerImage key={`banner-${banner.id}`} banner={banner} eager={index === 0} />
            ))}
          </div>
          <div className="flex items-center gap-4 sm:gap-6" aria-hidden="true">
            {orderedBanners.map((banner) => (
              <BannerImage key={`banner-duplicate-${banner.id}`} banner={banner} eager={false} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
