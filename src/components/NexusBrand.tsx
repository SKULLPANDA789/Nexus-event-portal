import Link from "next/link";

type Props = {
  subtitle: string;
  href?: string;
};

export default function NexusBrand({ subtitle, href = "/" }: Props) {
  return (
    <Link href={href} className="brand-lockup nexus-brand" aria-label="Nexus home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="nexus-logo-badge" src="/nexus-logo.png" alt="Nexus Logo" />
      <span>NEXUS<small>{subtitle}</small></span>
    </Link>
  );
}
