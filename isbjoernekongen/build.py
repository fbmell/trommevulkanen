"""Samler src/ til én index.html"""
import base64, pathlib
R = pathlib.Path(__file__).parent; s = R/'src'
font = ''.join("@font-face{font-family:Grandstander;font-weight:%s;font-display:block;src:url(data:font/woff2;base64,%s) format('woff2')}" % (w, base64.b64encode((s/f'font-{n}.woff2').read_bytes()).decode()) for w, n in (('100 800', 800), ('900', 900)))
js = '\n'.join((s/f).read_text() for f in ('sim.js', 'draw.js', 'audio.js', 'ui.js'))
assert '</script' not in js
(R/'index.html').write_text((s/'index.html').read_text().replace('/*FONT*/', font).replace('/*CSS*/', (s/'style.css').read_text()).replace('/*JS*/', js))
print(round((R/'index.html').stat().st_size/1024), 'KB')
