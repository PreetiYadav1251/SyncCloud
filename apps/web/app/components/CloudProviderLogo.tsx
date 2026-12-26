import Image from "next/image";

const logos: Record<string, string> = {
  google_drive: "google-drive.svg",
  dropbox: "dropbox.svg",
  onedrive: "onedrive.svg",
  box: "box.svg",
  sharefile: "sharefile.svg",
};

const aliases: Record<string, string> = {
  google: "google_drive",
  googledrive: "google_drive",
  microsoft_onedrive: "onedrive",
  one_drive: "onedrive",
  share_file: "sharefile",
};

type CloudProviderLogoProps = {
  provider: string;
  className?: string;
  size?: number;
};

/** Use alongside a visible provider name. The icon itself is decorative. */
export default function CloudProviderLogo({
  provider,
  className,
  size = 32,
}: CloudProviderLogoProps) {
  const normalized = provider.trim().toLowerCase().replace(/[\s-]+/g, "_");
const key =
  (Object.prototype.hasOwnProperty.call(aliases, normalized)
    ? aliases[normalized]
    : undefined) ?? normalized;

const file = Object.prototype.hasOwnProperty.call(logos, key)
  ? logos[key]
  : undefined;

  const wide = key === "sharefile" && Boolean(file);
  const imageWidth = wide ? Math.max(size, 90) : size;

  return (
    <span className={className} aria-hidden="true" style={wide ? { width: imageWidth } : undefined}>
      {file ? (
        <Image
          src={`/cloud-logos/${file}`}
          alt=""
          width={imageWidth}
          height={size}
          unoptimized
          style={{ objectFit: "contain", display: "block" }}
        />
      ) : (
        "☁"
      )}
    </span>
  );
}
