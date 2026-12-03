const LOGO_SRC = "/assets/image/logo.webp";

export function BrandLogo({
  className = "h-8 w-auto",
  alt = "HireJudge",
}: {
  className?: string;
  alt?: string;
}) {
  return (
    <img
      src={LOGO_SRC}
      alt={alt}
      className={`object-contain object-center ${className}`}
      draggable={false}
    />
  );
}
