// Applied after every Expo export: generated HTML is never the SEO source of truth.
// Photo: NASA, STS-41B, https://commons.wikimedia.org/wiki/File:Bruce_McCandless_II_during_EVA_in_1984.jpg
const cardImage = 'https://info.datariot.xyz/assets/datariot-spacewalk-v2.jpg';
const cardAlt = 'Datariot — Short videos. Sharper minds. An astronaut floats above Earth in a vertical video. Photo by NASA.';
const publicHead = `    <title>Datariot — Short videos. Sharper minds.</title>
    <meta name="description" content="The feed that leaves you smarter. Short videos on science, space, tech and big ideas, with Orvelis AI to explain anything you watch. Now in private beta." />
    <link rel="canonical" href="https://datariot.xyz/" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Datariot" />
    <meta property="og:title" content="Datariot — Short videos. Sharper minds." />
    <meta property="og:description" content="The feed that leaves you smarter. Short videos on science, space, tech and big ideas, with Orvelis AI to explain anything you watch. Now in private beta." />
    <meta property="og:url" content="https://datariot.xyz/" />
    <meta property="og:image" content="${cardImage}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1600" />
    <meta property="og:image:height" content="800" />
    <meta property="og:image:alt" content="${cardAlt}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@datariot_xyz" />
    <meta name="twitter:title" content="Datariot" />
    <meta name="twitter:description" content="The feed that leaves you smarter. Short videos on science, space, tech and big ideas, with Orvelis AI to explain anything you watch. Now in private beta." />
    <meta name="twitter:image" content="${cardImage}" />
    <meta name="twitter:image:alt" content="${cardAlt}" />
    <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebSite","@id":"https://datariot.xyz/#website","url":"https://datariot.xyz/","name":"Datariot","description":"The feed that leaves you smarter. Short videos on science, space, tech and big ideas, with Orvelis AI to explain anything you watch. Now in private beta.","publisher":{"@id":"https://datariot.xyz/#organization"}},{"@type":"Organization","@id":"https://datariot.xyz/#organization","name":"Datariot","url":"https://datariot.xyz/","logo":"https://datariot.xyz/favicon.ico"}]}</script>`;
const publicFallback = "<noscript><main style=\"max-width:640px;margin:48px auto;padding:24px;font-family:system-ui,sans-serif\"><h1>Datariot — Short videos. Sharper minds.</h1><p>The feed that leaves you smarter. Short videos on science, space, tech and big ideas, with Orvelis AI to explain anything you watch. Now in private beta.</p><p>Enable JavaScript to enter your invite code or sign in.</p><p><a href=\"https://info.datariot.xyz/\">Learn about Datariot</a> · <a href=\"https://docs.datariot.xyz/\">Documentation</a></p></main></noscript>";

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
