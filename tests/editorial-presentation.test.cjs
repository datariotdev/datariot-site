const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function loadModule() {
    const module = { exports: {} };
    const code = ts.transpileModule(
        fs.readFileSync('src/lib/utils/editorialPresentation.ts', 'utf8'),
        { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
    ).outputText;
    vm.runInNewContext(code, { module, exports: module.exports, URL });
    return module.exports;
}

test('editorialPresentation parses editorial batch URLs and extracts footage credit', () => {
    const { editorialPresentation } = loadModule();
    const parsed = editorialPresentation(
        'https://uycrtobdewnscwazshcu.supabase.co/storage/v1/object/public/videos/editorial/hd-2026-11/003.mp4',
        'A test firing of a 3D-printed thrust chamber.\\nFootage: NASA Marshall Space Flight Center',
    );
    assert.equal(parsed?.context, 'A test firing of a 3D-printed thrust chamber.');
    assert.equal(parsed?.credit, 'NASA Marshall Space Flight Center');
    assert.ok(editorialPresentation('https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/editorial/hd-2026-11/003.mp4'));
    assert.equal(editorialPresentation('https://example.com/regular.mp4', 'Regular video'), null);
});

test('getEditorialFrameLayout locates 16:9 footage inside 9:16 editorial export on 20:9 mobile', () => {
    const { getEditorialFrameLayout } = loadModule();
    const layout = getEditorialFrameLayout(477, 1024);
    assert.ok(layout);
    assert.equal(layout.renderedWidth, 477);
    assert.equal(Math.round(layout.renderedHeight), 848);
    assert.equal(Math.round(layout.videoTop), 88);
    assert.equal(Math.round(layout.footageTop), 378);
    assert.equal(Math.round(layout.footageBottom), 646);
    assert.equal(Math.round(layout.footageHeight), Math.round(477 * 9 / 16));
});

test('getEditorialFrameLayout centers horizontally on screens wider than 9:16', () => {
    const { getEditorialFrameLayout } = loadModule();
    const layout = getEditorialFrameLayout(720, 800);
    assert.ok(layout);
    assert.equal(layout.renderedHeight, 800);
    assert.equal(layout.renderedWidth, 450);
    assert.equal(layout.videoTop, 0);
    assert.equal(layout.videoLeft, 135);
    assert.ok(layout.footageTop > 270 && layout.footageTop < 275);
});
