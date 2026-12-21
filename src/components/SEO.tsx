import React from 'react';
import { Helmet } from 'react-helmet-async';

export interface SEOFAQItem {
  question: string;
  answer: string;
}

export interface SEOBreadcrumbItem {
  name: string;
  url: string;
}

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string[];
  image?: string;
  url?: string;
  type?: string;
  noIndex?: boolean;
  faqs?: SEOFAQItem[];
  breadcrumbs?: SEOBreadcrumbItem[];
}

const SITE_ORIGIN = 'https://sutraflow.us';
const DEFAULT_IMAGE = `${SITE_ORIGIN}/images/logo512.png`;

export const SEO: React.FC<SEOProps> = ({
  title = "SutraFlow (Sutra OS) | Sovereign AI Operating System & Air-Gapped Legal AI",
  description = "SutraFlow (Sutra OS) is a Turnkey Sovereign AI Operating System featuring SutraDrive local indexing, Intelligent Canvas, Mission Control HQ agent swarms, Air-Gap Vault, and California Workers' Compensation legal automation.",
  keywords = [
    "SutraFlow",
    "Sutra OS",
    "SutraDrive",
    "Sovereign AI Operating System",
    "Air-Gapped Legal AI",
    "California Workers Compensation AI",
    "PDRS Rating Calculator",
    "Local-First Legal AI",
    "Zero-PHI AI Workspace",
    "Model Context Protocol MCP Gateway"
  ],
  image = DEFAULT_IMAGE,
  url,
  type = "website",
  noIndex = false,
  faqs,
  breadcrumbs,
}) => {
  const siteName = "SutraFlow AI";
  const fullTitle = title.includes("SutraFlow") || title.includes("Sutra OS")
    ? title
    : `${title} | ${siteName}`;

  const resolvedUrl = (() => {
    if (url) {
      return url.startsWith('http') ? url : `${SITE_ORIGIN}${url.startsWith('/') ? url : `/${url}`}`;
    }
    if (typeof window !== 'undefined' && window.location?.pathname) {
      const path = window.location.pathname === '/' ? '/' : window.location.pathname.replace(/\/+$/, '');
      return `${SITE_ORIGIN}${path}`;
    }
    return `${SITE_ORIGIN}/`;
  })();

  const resolvedImage = image.startsWith('http')
    ? image
    : `${SITE_ORIGIN}/${image.replace(/^\.?\//, '')}`;

  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebPage",
      "@id": `${resolvedUrl}#webpage`,
      "url": resolvedUrl,
      "name": fullTitle,
      "description": description,
      "isPartOf": { "@id": `${SITE_ORIGIN}/#website` },
      "inLanguage": "en-US",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_ORIGIN}/#software`,
      "name": "SutraFlow (Sutra OS)",
      "applicationCategory": "BusinessApplication",
      "applicationSubCategory": "Sovereign AI Operating System & Legal Automation",
      "operatingSystem": "Web, Windows, macOS, Linux",
      "url": SITE_ORIGIN,
      "description": description,
      "featureList": keywords.join(', '),
      "publisher": {
        "@type": "Organization",
        "name": siteName,
        "url": SITE_ORIGIN,
        "logo": DEFAULT_IMAGE,
      },
    },
  ];

  if (breadcrumbs && breadcrumbs.length > 0) {
    graph.push({
      "@type": "BreadcrumbList",
      "itemListElement": breadcrumbs.map((b, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "name": b.name,
        "item": b.url.startsWith('http') ? b.url : `${SITE_ORIGIN}${b.url}`,
      })),
    });
  }

  if (faqs && faqs.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "mainEntity": faqs.map((f) => ({
        "@type": "Question",
        "name": f.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": f.answer,
        },
      })),
    });
  }

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <link rel="canonical" href={resolvedUrl} />
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords.join(', ')} />
      <meta
        name="robots"
        content={
          noIndex
            ? 'noindex, nofollow'
            : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        }
      />

      {/* Open Graph / Facebook / LinkedIn */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={resolvedUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={resolvedImage} />
      <meta property="og:site_name" content={siteName} />

      {/* Twitter / X */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={resolvedUrl} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={resolvedImage} />

      {/* Structured Data (JSON-LD) */}
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@graph": graph,
        })}
      </script>
    </Helmet>
  );
};
