export default function LinkText({ text }: { text: string }) {
  const tokens = text.split(/(\[[^\]]+\]\(https:\/\/[^)\s]+\)|https:\/\/[^\s<>()]+)/g);
  return (
    <>
      {tokens.map((token, index) => {
        const markdown = token.match(/^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/);
        const rawUrl = token.startsWith("https://") ? token : null;
        const href = markdown?.[2] ?? rawUrl?.replace(/[.,!?;:]+$/, "");
        if (!href) return <span key={index}>{token}</span>;
        const label = markdown?.[1] ?? href;
        const suffix = rawUrl ? token.slice(href.length) : "";
        return (
          <span key={index}>
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="break-all text-blue-700 underline underline-offset-2 hover:text-blue-900"
            >
              {label}
            </a>
            {suffix}
          </span>
        );
      })}
    </>
  );
}
