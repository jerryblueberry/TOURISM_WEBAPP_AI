"use client";

/**
 * Structured Data Component
 * Injects JSON-LD structured data for SEO
 */
export default function StructuredData({ data }) {
  if (!data) return null;

  // Handle single schema or array of schemas
  const schemas = Array.isArray(data) ? data : [data];

  return (
    <>
      {schemas.map((schema, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema, null, 0),
          }}
        />
      ))}
    </>
  );
}

