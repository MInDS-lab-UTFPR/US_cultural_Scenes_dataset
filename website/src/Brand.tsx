import { site } from "./copy";
export default function Brand() {
  return (
    <a
      className="wordmark"
      href={import.meta.env.BASE_URL}
      aria-label={site.homeLabel}
    >
      <img
        className="brand-logo"
        src={`${import.meta.env.BASE_URL}logo.png`}
        alt={site.logoAlt}
      />
      <span>
        <em className="brand-us">{site.nameUs}</em> {site.nameRest}
      </span>
    </a>
  );
}
