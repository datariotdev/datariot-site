export const css = `
.wi-overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#08172da6;backdrop-filter:blur(6px);padding:16px;box-sizing:border-box}
.wi-dialog{width:min(100%,492px);height:min(830px,100%);border-radius:24px;overflow:hidden;box-shadow:0 22px 80px #030d2638}
.wi{--ink:#17263d;--sub:#57677c;--accent:#355d8d;--line:#e4eaf2;--card:#fff;--tint:#ecf3fb;--button:#182940;--on:#fff;--track:#dbe4f0;--active:#5986b8;display:block;overflow:auto;overscroll-behavior:contain;height:100%;min-height:0;background:var(--card);color:var(--ink);font:14px/1.4 Outfit_400Regular,system-ui,sans-serif;scrollbar-width:thin;color-scheme:light}
.wi[data-dark=true]{--ink:#f3f7ff;--sub:#adbbd0;--accent:#b7d6fc;--line:#2f3e55;--card:#111a28;--tint:#1d2c40;--button:#dbe8f8;--on:#142339;--track:#304159;--active:#89b6e7;color-scheme:dark}
.wi *{box-sizing:border-box}
.wi-inner{max-width:560px;margin:0 auto}
.wi button,.wi select,.wi summary{font:inherit;font-family:Outfit_500Medium,system-ui,sans-serif;color:var(--ink);border:0;background:transparent;cursor:pointer;min-height:40px}
.wi button{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0}
.wi button:active:not(:disabled){opacity:.7}
.wi button:disabled{cursor:default;opacity:.58}
.wi :focus-visible{outline:2px solid var(--active);outline-offset:2px}
.wi header,.wi-compare,.wi-world,.wi-controls label>span,.wi-actions,.wi-brand{display:flex;align-items:center;gap:8px}
.wi header{position:sticky;top:0;z-index:2;background:var(--card);padding:10px 18px;border-bottom:1px solid var(--line)}
.wi-brand{font:21px Outfit_600SemiBold,system-ui,sans-serif;letter-spacing:-.7px;white-space:nowrap}
.wi-brand svg{color:var(--accent);width:22px;height:22px}
.wi-picker{margin-left:auto}
.wi select{font-size:14px;max-width:139px;background:var(--tint);padding:0 9px;border-radius:11px;color:var(--accent)}
.wi .wi-close{width:40px;flex-shrink:0}
.wi .wi-close svg{width:22px;height:22px}
.wi-body{padding:16px 20px calc(20px + env(safe-area-inset-bottom))}
.wi-source{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:13px;color:var(--sub);margin-bottom:6px}
.wi h1{font:24px/1.14 Outfit_600SemiBold,system-ui,sans-serif;letter-spacing:-.65px;margin:0 0 15px;text-wrap:balance}
.wi-stage{position:relative;isolation:isolate;aspect-ratio:400/190;border-radius:18px;overflow:hidden;background:radial-gradient(ellipse at 82% 70%,#264f7f,#112947 53%,#0d1b31);color:#fff}
.wi-art{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
.wi-output{position:absolute;top:10%;left:5%;display:flex;gap:3px;flex-direction:column;font-size:13px;color:#d2e7ff;text-shadow:0 1px 6px #001026}
.wi-output strong{font:clamp(23px,6.7vw,32px)/1.18 Outfit_600SemiBold,system-ui,sans-serif;color:white;letter-spacing:-.6px}
.wi-output .wi-long{font-size:clamp(19px,5.6vw,26px)}
.wi-output .wi-delta{color:#a4eddf;font-size:12px}
.wi-compare{font-size:12px;justify-content:space-between;color:var(--sub);flex-wrap:wrap;gap:0 6px}
.wi-compare button{font-size:12px;color:var(--accent)}
.wi-compare svg{width:14px}
.wi-controls{display:grid;gap:10px;padding:12px 0 18px;border-top:1px solid var(--line)}
.wi-controls label>span{justify-content:space-between}
.wi-controls b{font:15px Outfit_600SemiBold,system-ui,sans-serif;color:var(--accent)}
.wi input[type=range]{appearance:none;display:block;width:100%;height:33px;margin:0;cursor:pointer;background:transparent;touch-action:pan-y}
.wi input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:4px;background:linear-gradient(to right,var(--active) var(--fill),var(--track) var(--fill))}
.wi input[type=range]::-moz-range-track{height:5px;border-radius:4px;background:linear-gradient(to right,var(--active) var(--fill),var(--track) var(--fill))}
.wi input[type=range]::-webkit-slider-thumb{appearance:none;background:white;border:3px solid var(--active);border-radius:100%;width:20px;height:20px;margin-top:-7.5px;box-shadow:0 2px 6px #172a4226}
.wi input[type=range]::-moz-range-thumb{background:white;border:3px solid var(--active);border-radius:100%;width:15px;height:15px}
.wi-world{gap:5px}.wi-world span{margin-right:auto}
.wi-world button{min-width:21%;border-radius:11px;background:var(--tint);font-size:14px}
.wi-world button[aria-pressed=true],.wi-actions .wi-primary{background:var(--button);color:var(--on)}
.wi-actions button{min-height:46px;background:var(--tint);border-radius:13px;flex:1}
.wi-actions .wi-primary{flex:1.27}
.wi-confirm{margin-top:18px}.wi-confirm p,.wi-explain p,.wi details p{margin:10px 0 14px;line-height:1.55;color:var(--sub)}
.wi-link{width:100%;padding:10px;font-size:16px}
.wi-explain{margin-top:10px}.wi-explain button{display:flex;gap:10px;width:100%;justify-content:flex-start;color:var(--accent);min-height:46px}
.wi-explain svg{margin-left:auto}.wi-mark{width:17px;height:21px;transform:rotate(35deg);border:3px solid #8aaedf;border-left-color:var(--ink);border-top-color:var(--ink);border-radius:50%}
.wi details{margin-top:4px;border-top:1px solid var(--line)}.wi summary{padding:12px 0;color:var(--sub)}.wi code{display:block;padding:10px;background:var(--tint);border-radius:10px}
@media(max-width:560px){.wi-overlay{padding:env(safe-area-inset-top) 0 0;align-items:flex-end}.wi-dialog{height:min(95%,835px);border-radius:22px 22px 0 0}.wi-body{padding-inline:16px}}
@media(max-width:370px){.wi header{padding:8px 10px;gap:4px}.wi select{max-width:115px;font-size:13px}.wi-output{font-size:12px}.wi-output .wi-delta{font-size:11px}.wi-actions button{font-size:13px}.wi h1{font-size:21px}}
`;
