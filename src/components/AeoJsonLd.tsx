interface AeoJsonLdProps {
  data: Record<string, unknown>;
}

export function AeoJsonLd({ data }: AeoJsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
