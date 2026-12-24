#!/usr/bin/env python3
"""Las flechas de la web (→ ↗ ↓ ↑ ←) en una fuente propia de 1 KB.

Ni Unbounded ni Lexend las traen, así que cada equipo ponía la suya: finita en Windows, gruesa en Android y, para ↗, a veces
un emoji en el iPhone. Aquí se dibujan con el mismo trazo de las flechas de los botones (línea con puntas redondas) y van
dentro del CSS, sin otra descarga.
    pip install fonttools brotli && python3 tools/v18/flechas.py      → src/v18/flechas.css
"""
import base64, io, math, pathlib
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

EM, ANCHO, GRUESO = 1000, 920, 88
CX, CY, MEDIO, CABEZA = ANCHO / 2, 318, 345, 262   # el centro queda a media altura de las minúsculas

def capsula(pen, a, b, g=GRUESO):
    """un trazo de a hasta b con puntas redondas, siempre en el mismo sentido (los contornos se solapan sin huecos)"""
    r = g / 2
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = math.atan2(dy, dx)
    pts = []
    n = 8
    for i in range(n + 1):
        w = t - math.pi / 2 + math.pi * i / n
        pts.append((b[0] + r * math.cos(w), b[1] + r * math.sin(w)))
    for i in range(n + 1):
        w = t + math.pi / 2 + math.pi * i / n
        pts.append((a[0] + r * math.cos(w), a[1] + r * math.sin(w)))
    pts = [(round(x), round(y)) for x, y in pts][::-1]
    pen.moveTo(pts[0])
    for p in pts[1:]:
        pen.lineTo(p)
    pen.closePath()

def flecha(grados):
    pen = TTGlyphPen(None)
    c, s = math.cos(math.radians(grados)), math.sin(math.radians(grados))
    def P(x, y):
        return (CX + x * c - y * s, CY + x * s + y * c)
    m = MEDIO if grados % 90 == 0 else MEDIO * 0.96
    capsula(pen, P(-m, 0), P(m, 0))
    capsula(pen, P(m - CABEZA, CABEZA), P(m, 0))
    capsula(pen, P(m - CABEZA, -CABEZA), P(m, 0))
    return pen.glyph()

def diagonal():
    """↗ como la de los botones: la diagonal y un ángulo recto en la punta"""
    pen = TTGlyphPen(None)
    d = 236
    A, B = (CX - d, CY - d), (CX + d, CY + d)
    capsula(pen, A, B)
    capsula(pen, (CX - d + 92, CY + d), B)
    capsula(pen, (CX + d, CY - d + 92), B)
    return pen.glyph()

vacio = TTGlyphPen(None).glyph()
glifos = {'.notdef': vacio, 'derecha': flecha(0), 'arriba': flecha(90), 'izquierda': flecha(180), 'abajo': flecha(270), 'diagonal': diagonal(), 'vs15': vacio}
fb = FontBuilder(EM, isTTF=True)
fb.setupGlyphOrder(list(glifos))
fb.setupCharacterMap({0x2190: 'izquierda', 0x2191: 'arriba', 0x2192: 'derecha', 0x2193: 'abajo', 0x2197: 'diagonal', 0xFE0E: 'vs15'})
fb.setupGlyf(glifos)
fb.setupHorizontalMetrics({k: ((0 if k == 'vs15' else ANCHO), (0 if not hasattr(g, 'xMin') else g.xMin)) for k, g in fb.font['glyf'].glyphs.items()})
fb.setupHorizontalHeader(ascent=1000, descent=-250)
fb.setupNameTable({'familyName': 'Flechas OCEAN', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=1000, sTypoDescender=-250, usWinAscent=1000, usWinDescent=250)
fb.setupPost(keepGlyphNames=False)
fb.font.flavor = 'woff2'
buf = io.BytesIO(); fb.save(buf)
css = pathlib.Path(__file__).resolve().parents[2] / 'src/v18/flechas.css'
css.write_text("/* generado por tools/v18/flechas.py: las flechas de la web, iguales en cualquier equipo */\n@font-face {\n  font-family: 'Flechas OCEAN';\n  src: url(data:font/woff2;base64," + base64.b64encode(buf.getvalue()).decode() + ") format('woff2');\n  font-weight: 100 900;\n  unicode-range: U+2190-2193, U+2197, U+FE0E;\n}\n")
print(css, len(buf.getvalue()), 'bytes')
