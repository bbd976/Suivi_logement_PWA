
type IconProps = {
  name: string;
  size?: number;
};

export default function Icon({ name, size = 22 }: IconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const
  };

  switch (name) {
    case "home":
      return <svg {...common}><path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z" /></svg>;

    case "people":
      return <svg {...common}><circle cx="9" cy="8" r="4" /><path d="M2 21v-2a7 7 0 0 1 14 0v2M17 4a4 4 0 0 1 0 8M19 14a5 5 0 0 1 3 5v2" /></svg>;

    case "edit":
      return <svg {...common}><path d="m14 5 5 5M4 20l4-.8L20 7.2 16.8 4 4.8 16z" /></svg>;

    case "trash":
      return <svg {...common}><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" /></svg>;

    case "pin":
      return <svg {...common}><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>;

    case "user":
      return <svg {...common}><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></svg>;

    case "leaf":
      return <svg {...common}><path d="M20 4c-9 0-15 4-15 11a5 5 0 0 0 5 5c7 0 11-7 10-16Z" /><path d="M4 21c3-6 7-9 13-13" /></svg>;

    case "image":
      return <svg {...common}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m4 17 5-5 4 4 3-3 4 5" /></svg>;

    case "calendar":
      return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18" /></svg>;

    case "building":
      return <svg {...common}><rect x="4" y="3" width="16" height="18" rx="1" /><path d="M8 7h2m4 0h2M8 11h2m4 0h2M8 15h2m4 0h2M10 21v-3h4v3" /></svg>;

    case "rooms":
      return <svg {...common}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>;

    case "money":
      return <svg {...common}><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v5c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 10v5c0 1.7 3.6 3 8 3 1 0 2-.1 3-.3M4 15v4c0 1.7 3.6 3 8 3" /></svg>;

    case "file":
      return <svg {...common}><path d="M6 2h8l5 5v15H6zM14 2v6h5M9 13h7m-7 4h7" /></svg>;

    case "tools":
      return <svg {...common}><path d="m14 7 3-3a5 5 0 0 0-6 6L4 17a2 2 0 0 0 3 3l7-7a5 5 0 0 0 6-6l-3 3z" /></svg>;

    default:
      return null;
  }
}
