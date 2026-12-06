type SectionHeadingProps = {
  index: string;
  label: string;
  title: React.ReactNode;
  description?: string;
  aside?: string;
  displayFont?: "aeruno" | "avendisk";
  /** Set false when the parent section runs its own entrance animation. */
  reveal?: boolean;
};

export function SectionHeading({
  index,
  label,
  title,
  description,
  aside,
  displayFont,
  reveal = true,
}: SectionHeadingProps) {
  return (
    <div
      className="section-heading"
      data-reveal-group={reveal ? true : undefined}
    >
      <div
        className="section-heading__meta"
        data-reveal={reveal ? true : undefined}
      >
        <span className="eyebrow">
          <span className="eyebrow__mark">
            {index} {"//"}
          </span>{" "}
          {label}
        </span>
        <span className="section-heading__rule" aria-hidden="true" />
        {aside ? (
          <span className="section-heading__aside">{aside}</span>
        ) : null}
      </div>

      <div className="section-heading__body">
        <h2
          className={`section-heading__title${
            displayFont ? ` section-heading__title--${displayFont}` : ""
          }`}
          data-reveal={reveal ? true : undefined}
        >
          {title}
        </h2>
        {description ? (
          <p
            className="section-heading__copy"
            data-reveal={reveal ? true : undefined}
          >
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
