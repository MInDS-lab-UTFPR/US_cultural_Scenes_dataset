export default function Brand() {
  return (
    <a
      className="wordmark"
      href={import.meta.env.BASE_URL}
      aria-label="Cultural Scenes Database home"
    >
      <img
        className="brand-logo"
        src={`${import.meta.env.BASE_URL}logo.png`}
        alt="U.S. Cultural Scenes logo"
      />
      <span>
        <em className="brand-us">U.S.</em> Cultural Scenes Database
      </span>
    </a>
  );
}
