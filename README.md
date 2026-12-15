# Dental Haring: preview build

Static preview of the Dental Haring website, deployed by Vercel from this branch.
This branch is independent of the Keystone Films code (it has no shared history).

- `public/` is the built site (generated, do not edit by hand).
- Every page is served with `X-Robots-Tag: noindex` and robots.txt blocks crawlers, so the preview is never indexed.
- Forms show the success message but send nothing on preview hosts.
