interface VideoEmbedProps {
  url: string;
  title?: string;
}

export default function VideoEmbed({ url, title = "Vídeo" }: VideoEmbedProps) {
  if (!url) return null;

  // Extrair ID do YouTube
  const youtubeMatch = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/
  );
  if (youtubeMatch) {
    const videoId = youtubeMatch[1];
    return (
      <div className="w-full aspect-video rounded-lg overflow-hidden mb-6">
        <iframe
          width="100%"
          height="100%"
          src={`https://www.youtube.com/embed/${videoId}`}
          title={title}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full"
        />
      </div>
    );
  }

  // Extrair ID do Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) {
    const videoId = vimeoMatch[1];
    return (
      <div className="w-full aspect-video rounded-lg overflow-hidden mb-6">
        <iframe
          src={`https://player.vimeo.com/video/${videoId}`}
          width="100%"
          height="100%"
          frameBorder="0"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          title={title}
          className="w-full h-full"
        />
      </div>
    );
  }

  // Se for um link direto de vídeo (mp4, webm, etc)
  if (
    url.endsWith(".mp4") ||
    url.endsWith(".webm") ||
    url.endsWith(".ogg") ||
    url.includes("video") ||
    url.includes("stream")
  ) {
    return (
      <div className="w-full rounded-lg overflow-hidden mb-6">
        <video
          controls
          width="100%"
          className="w-full h-auto"
          title={title}
        >
          <source src={url} />
          Seu navegador não suporta reprodução de vídeo.
        </video>
      </div>
    );
  }

  // Se não conseguir identificar, mostrar como link
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
      <p className="text-sm text-blue-900">
        <strong>Vídeo:</strong>{" "}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline"
        >
          {url}
        </a>
      </p>
    </div>
  );
}
