import { site } from '../data/site';
// Search engines and AI assistants are explicitly welcome: being quoted by ChatGPT, Perplexity,
// Claude and Google AI Overviews is part of local visibility now.
export const GET = () => new Response(`User-agent: *
Allow: /
Disallow: /api/
Disallow: /stil

# AI search & assistants (allowed on purpose)
User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: Applebot-Extended
Allow: /

Sitemap: ${site.url}/sitemap-index.xml
`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
