# Dental Haring: preview build

Static preview of the Dental Haring website.

**Live preview (GitHub Pages):** https://musixt.github.io/keystonefilms/  
One-time setup: repository Settings > Pages > Source: *Deploy from a branch* > Branch: `dental-haring-preview`, folder `/docs` > Save.
This branch is independent of the Keystone Films code (it has no shared history).

- `docs/` is the built site (generated, do not edit by hand). `vercel.json` also lets Vercel serve it if this branch is imported there.
- Every page is served with `X-Robots-Tag: noindex` and robots.txt blocks crawlers, so the preview is never indexed.
- Forms show the success message but send nothing on preview hosts.
