// Run from the repository root with the local site running, Playwright and Chrome
// installed, and ffmpeg and ImageMagick on PATH:
// node tools/render-octopus.cjs http://127.0.0.1:8000/
const { chromium } = require('playwright');
const { mkdtempSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { execFileSync } = require('node:child_process');

async function render() {
    const frames = mkdtempSync(join(tmpdir(), 'garden-star-'));
    const framePath = n => join(frames, String(n).padStart(4, '0') + '.png');
    const destination = 'art/garden/octopus/';
    const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
    try {
        const page = await browser.newPage();
        await page.goto(process.argv[2] || 'http://127.0.0.1:8000/');
        await page.waitForFunction(() => typeof createGardenStarRenderer === 'function');
        const duration = await page.evaluate(async () => {
            const canvas = document.createElement('canvas');
            canvas.width = 620;
            canvas.height = 400;
            const draw = await createGardenStarRenderer(canvas);
            window.exportFrame = time => {
                draw(time);
                return canvas.toDataURL().split(',')[1];
            };
            return GardenStarMotion.duration;
        });
        const last = Math.round(60 * duration);
        for (let n = 0; n <= last; n++) {
            const pixels = await page.evaluate(t => window.exportFrame(t), n / last * duration);
            writeFileSync(framePath(n), Buffer.from(pixels, 'base64'));
        }
        execFileSync('magick', [framePath(0), '-define', 'webp:lossless=true', destination + 'etched-star-opening.webp']);
        execFileSync('magick', [framePath(last), '-quality', '94', destination + 'etched-star-finished.webp']);
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '60', '-i', join(frames, '%04d.png'),
            '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-color_primaries', 'bt709',
            '-color_trc', 'iec61966-2-1', '-colorspace', 'bt709', '-color_range', 'tv', '-c:v', 'libx264',
            '-preset', 'slow', '-crf', '17', '-movflags', '+faststart', destination + 'etched-star-solve.mp4']);
        console.log('Exported stills and movie. Source frames:', frames);
    } finally {
        await browser.close();
    }
}
render().catch(error => { console.error(error); process.exitCode = 1; });
