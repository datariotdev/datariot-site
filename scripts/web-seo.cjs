const fs = require('node:fs');
const path = require('node:path');

// Applied after every Expo export: generated HTML is never the SEO source of truth.
const cardImage = 'https://info.datariot.xyz/assets/datariot-x-card-v3.png';
const cardAlt = 'Datariot — Short videos. Sharper minds. Three screens show short videos about hurricanes, volcanoes and solar flares.';
const description = 'The feed that leaves you smarter. Short videos on science, space, tech and big ideas, with Orvelis AI to explain anything you watch.';
const publicHead = `    <title>Datariot — Short videos. Sharper minds.</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="https://datariot.xyz/" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Datariot" />
    <meta property="og:title" content="Datariot — Short videos. Sharper minds." />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="https://datariot.xyz/" />
    <meta property="og:image" content="${cardImage}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1536" />
    <meta property="og:image:height" content="768" />
    <meta property="og:image:alt" content="${cardAlt}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@datariot_xyz" />
    <meta name="twitter:title" content="Datariot" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${cardImage}" />
    <meta name="twitter:image:alt" content="${cardAlt}" />
    <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebSite","@id":"https://datariot.xyz/#website","url":"https://datariot.xyz/","name":"Datariot","description":"${description}","publisher":{"@id":"https://datariot.xyz/#organization"}},{"@type":"Organization","@id":"https://datariot.xyz/#organization","name":"Datariot","url":"https://datariot.xyz/","logo":"https://datariot.xyz/favicon.ico"}]}</script>`;
const publicFallback = `<noscript><main style="max-width:640px;margin:48px auto;padding:24px;font-family:system-ui,sans-serif"><h1>Datariot — Short videos. Sharper minds.</h1><p>${description}</p><p>Enable JavaScript to watch videos or create an account.</p><p><a href="https://info.datariot.xyz/">Learn about Datariot</a> · <a href="https://docs.datariot.xyz/">Documentation</a></p></main></noscript>`;

function replaceRequired(html, pattern, value) {
    if (!pattern.test(html)) throw new Error('Missing required Expo HTML element: ' + pattern);
    return html.replace(pattern, () => value);
}

// The opening animation has to be on screen before the app bundle, so it is part of the page itself.
function withIntro(html) {
    const intro = fs.readFileSync(path.join(__dirname, '../web-intro/intro.js'), 'utf8');
    if (/<\/script/i.test(intro)) throw new Error('web-intro/intro.js must not contain a closing script tag');
    return replaceRequired(html, /<div id="root"><\/div>/, `<div id="root"></div>\n    <script>${intro}</script>`);
}

function publicPage(html) {
    const withHead = replaceRequired(withIntro(html), /<title>[\s\S]*?<\/title>/i, publicHead);
    return replaceRequired(withHead, /<noscript>[\s\S]*?<\/noscript>/i, publicFallback);
}

function privatePage(html) {
    return replaceRequired(withIntro(html), /<title>[\s\S]*?<\/title>/i,
        '<title>Datariot</title>\n<meta name="robots" content="noindex, follow" />');
}

module.exports = { publicPage, privatePage };
