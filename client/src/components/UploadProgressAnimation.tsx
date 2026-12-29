import { DotLottieReact } from "@lottiefiles/dotlottie-react";

const UPLOAD_ANIMATION_URL =
  "https://lottie.host/e16f1ebb-8812-4862-b943-ad20d8fb0aaa/uSFnzMtW8p.lottie";

export default function UploadProgressAnimation() {
  return (
    <div
      className="mt-6 flex min-h-[250px] flex-col items-center justify-center border border-[#f5b721]/45 bg-white/75 px-5 py-6 text-center"
      role="status"
      aria-live="polite"
      aria-label="A enviar o comprovativo de pagamento"
    >
      <div className="h-40 w-40 sm:h-44 sm:w-44">
        <DotLottieReact
          src={UPLOAD_ANIMATION_URL}
          loop
          autoplay
          style={{ width: "100%", height: "100%" }}
        />
      </div>
      <p className="mt-2 text-sm font-black uppercase tracking-[.12em] text-[#171717]">
        A enviar o comprovativo...
      </p>
      <p className="mt-2 max-w-md text-xs leading-5 text-black/55">
        Estamos a processar o ficheiro e a enviar os dados do pagamento.
        Aguarde pela confirmação antes de sair desta página.
      </p>
    </div>
  );
}
