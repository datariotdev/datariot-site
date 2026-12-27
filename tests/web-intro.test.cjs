const test = require('node:test');
const assert = require('node:assert/strict');
const { publicPage, privatePage } = require('../scripts/web-seo.cjs');

const exported = '<!doctype html><html><head><title>x</title></head><body><noscript>x</noscript><div id="root"></div><script src="/_expo/app.js" defer></script></body></html>';

test('both pages carry the opening animation ahead of the app bundle', () => {
    for (const html of [publicPage(exported), privatePage(exported)]) {
        const intro = html.indexOf('window.DatariotIntro = {');
        assert.ok(intro > html.indexOf('<div id="root"></div>'));
        assert.ok(intro < html.indexOf('/_expo/app.js'));
        assert.equal(html.split('window.DatariotIntro = {').length, 2);
    }
});
