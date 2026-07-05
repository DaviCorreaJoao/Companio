import { Link } from "react-router-dom";

export function Logo({ size = "md", to = "/", className = "" }) {
  const dims = size === "lg" ? "h-11 w-11" : size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const text = size === "lg" ? "text-2xl" : "text-xl";
  const inner = (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <span className={`${dims} rounded-2xl bg-gradient-to-br from-primary via-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20`}>
        <span className="relative block">
          <span className="absolute -left-1 top-0 h-3 w-3 rounded-full bg-background/90" />
          <span className="block h-3 w-3 rounded-full bg-background/90 translate-x-1" />
        </span>
      </span>
      <span className={`font-heading font-extrabold tracking-tight ${text} text-foreground`}>
        Companio
      </span>
    </span>
  );
  if (to === null) return inner;
  return (
    <Link to={to} data-testid="logo-link" className="inline-flex">
      {inner}
    </Link>
  );
}
