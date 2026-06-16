// Secure PDF viewer. Renders the Cloudinary asset in a sandboxed iframe and
// offers a direct download. The URL is never injected as HTML, preventing XSS.
export function PdfViewer({
  url,
  title,
}: {
  url: string;
  title: string;
}) {
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-lg border">
        <iframe
          src={url}
          title={title}
          className="h-[70vh] w-full"
          sandbox="allow-scripts allow-same-origin"
        />
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        download
        className="inline-block rounded-md bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
      >
        Download PDF
      </a>
    </div>
  );
}
