
type RichTextContentProps = {
  html?: string | null;
  className?: string;
  empty?: string;
};

function looksLikeHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

export function RichTextContent({
  html,
  className = "",
  empty = "—",
}: RichTextContentProps) {
  const value = (html || "").trim();
  if (!value) {
    return <p className={className}>{empty}</p>;
  }

  if (!looksLikeHtml(value)) {
    return (
      <div className={`whitespace-pre-wrap ${className}`.trim()}>{value}</div>
    );
  }

  return (
    <div
      className={`prose-hz ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: value }}
    />
  );
}
