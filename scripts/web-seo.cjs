// Applied after every Expo export: generated HTML is never the SEO source of truth.
const publicHead = "    <title>Datariot — Short videos with a point</title>\n    <meta name=\"description\" content=\"Datariot is a curiosity-focused short-form video platform for useful ideas, new perspectives and AI-assisted exploration with Orvelis. Currently invite-only.\" />\n    <link rel=\"canonical\" href=\"https://datariot.xyz/\" />\n    <meta name=\"robots\" content=\"index, follow, max-image-preview:large\" />\n    <meta property=\"og:type\" content=\"website\" />\n    <meta property=\"og:site_name\" content=\"Datariot\" />\n    <meta property=\"og:title\" content=\"Datariot — Short videos with a point\" />\n    <meta property=\"og:description\" content=\"Datariot is a curiosity-focused short-form video platform for useful ideas, new perspectives and AI-assisted exploration with Orvelis. Currently invite-only.\" />\n    <meta property=\"og:url\" content=\"https://datariot.xyz/\" />\n    <meta property=\"og:image\" content=\"https://info.datariot.xyz/assets/twitter-card-brand-20261021.png\" />\n    <meta property=\"og:image:alt\" content=\"Datariot brand artwork\" />\n    <meta name=\"twitter:card\" content=\"summary_large_image\" />\n    <meta name=\"twitter:title\" content=\"Datariot — Short videos with a point\" />\n    <meta name=\"twitter:description\" content=\"Datariot is a curiosity-focused short-form video platform for useful ideas, new perspectives and AI-assisted exploration with Orvelis. Currently invite-only.\" />\n    <meta name=\"twitter:image\" content=\"https://info.datariot.xyz/assets/twitter-card-brand-20261021.png\" />\n    <script type=\"application/ld+json\">{\"@context\":\"https://schema.org\",\"@graph\":[{\"@type\":\"WebSite\",\"@id\":\"https://datariot.xyz/#website\",\"url\":\"https://datariot.xyz/\",\"name\":\"Datariot\",\"description\":\"Datariot is a curiosity-focused short-form video platform for useful ideas, new perspectives and AI-assisted exploration with Orvelis. Currently invite-only.\",\"publisher\":{\"@id\":\"https://datariot.xyz/#organization\"}},{\"@type\":\"Organization\",\"@id\":\"https://datariot.xyz/#organization\",\"name\":\"Datariot\",\"url\":\"https://datariot.xyz/\",\"logo\":\"https://datariot.xyz/favicon.ico\"}]}</script>";
const publicFallback = "<noscript><main style=\"max-width:640px;margin:48px auto;padding:24px;font-family:system-ui,sans-serif\"><h1>Datariot — Short videos with a point</h1><p>Datariot is a curiosity-focused short-form video platform for useful ideas, new perspectives and AI-assisted exploration with Orvelis. Currently invite-only.</p><p>Enable JavaScript to enter your invite code or sign in.</p><p><a href=\"https://info.datariot.xyz/\">Learn about Datariot</a> · <a href=\"https://docs.datariot.xyz/\">Documentation</a></p></main></noscript>";

function replaceRequired(html, pattern, value) {
    if (!pattern.test(html)) throw new Error('Missing required Expo HTML element: ' + pattern);
    return html.replace(pattern, () => value);
}

function publicPage(html) {
    const withHead = replaceRequired(html, /<title>[\s\S]*?<\/title>/i, publicHead);
    return replaceRequired(withHead, /<noscript>[\s\S]*?<\/noscript>/i, publicFallback);
}

function privatePage(html) {
    return replaceRequired(html, /<title>[\s\S]*?<\/title>/i,
        '<title>Datariot</title>\n<meta name="robots" content="noindex, follow" />');
}

module.exports = { publicPage, privatePage };
