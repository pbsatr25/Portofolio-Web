import Image from "next/image";

// Logo of the institution or organisation behind a work or experience entry. Until a logo file is added the badge
// shows the org's initials, so the slot keeps its place and size. Decorative (alt=""): the org name is always
// written next to it, so a screen reader would otherwise read it twice. className sets the size and the frame; sizes
// is the rendered width for next/image. Logo files are square with their margin built in (Figma page Logo).
export function OrgBadge({
  name,
  logo,
  className = "size-8 border border-line bg-surface",
  sizes = "32px",
}: {
  name: string;
  logo?: string;
  className?: string;
  sizes?: string;
}) {
  const initials = name
    .split(/[\s,·-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden font-pixel text-pixel text-ink ${className}`}
    >
      {logo ? (
        <Image src={logo} alt="" fill sizes={sizes} className="object-contain" />
      ) : (
        <span aria-hidden>{initials}</span>
      )}
    </span>
  );
}
