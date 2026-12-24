# Google Search Console setup

The public website is prepared for `payginsure.com`. Add it to Google Search Console as a **Domain** property so Google can cover the root domain and subdomains.

## Finish ownership verification

1. In [Google Search Console](https://search.google.com/search-console), add the Domain property `payginsure.com`.
2. Copy the TXT record Google provides. Add it at the DNS host for `payginsure.com` with host/name `@` (or the provider's equivalent). Keep the full Google-provided value unchanged.
3. Wait for DNS to publish, then select **Verify** in Search Console. Keep the TXT record in DNS after verification.
4. In Search Console, submit `https://www.payginsure.com/sitemap.xml` under **Sitemaps**.

## Before requesting indexing

- Point the domain at the production Vercel project and confirm Vercel marks it as configured. Metadata uses `https://www.payginsure.com/`; redirect the root domain to `www` if both are connected.
- Publish the production deployment, then confirm `/`, `/about`, `/choose-insurance`, `/robots.txt`, and `/sitemap.xml` load on the custom domain.
- Request indexing for the public marketing pages after DNS and deployment checks pass.

The domain is currently documented as planned. The Google TXT record cannot be committed here because Google generates a unique value for the Search Console property and account.
