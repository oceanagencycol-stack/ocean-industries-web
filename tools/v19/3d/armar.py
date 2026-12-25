"""Pega la interfaz (nítida) en la pantalla de cada render, con la perspectiva exacta de la cámara, y exporta para la web.
    python3 tools/v19/3d/armar.py <carpeta de los renders>      → public/v17/fotos/{telefono,portatil}-3d-{es,en}-{1600,900,680}.webp
Necesita opencv y pillow, y las capturas de tools/v19/pantallas/capturar.cjs. La interfaz se pega después de calcular la
escena: así el texto queda legible y un solo render sirve para los dos idiomas.
"""
import json, os, sys
import cv2, numpy as np
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
UI = os.path.join(AQUI, '../pantallas')
FOTOS = os.path.join(AQUI, '../../../public/v17/fotos')
# pieza: radio de las esquinas de la pantalla (parte del ancho) y altura donde el agua la tapa (parte del alto)
PIEZAS = {'telefono': (.087 / .66, .845), 'portatil': (.028 / 2.9, None)}


def mascara(w, h, r):
    m = np.zeros((h, w), np.uint8)
    r = int(r)
    cv2.rectangle(m, (r, 0), (w - r - 1, h - 1), 255, -1)
    cv2.rectangle(m, (0, r), (w - 1, h - r - 1), 255, -1)
    for x, y in ((r, r), (w - r - 1, r), (r, h - r - 1), (w - r - 1, h - r - 1)):
        cv2.circle(m, (x, y), r, 255, -1, cv2.LINE_AA)
    return m


def pegar(render, ui, radio, agua):
    im = cv2.imread(render + '.png', -1)
    im = (im.astype(np.float32) / 257).clip(0, 255) if im.dtype == np.uint16 else im.astype(np.float32)
    q = np.array(json.load(open(render + '.json'))['q'], np.float32)
    u = cv2.imread(ui)
    # se reduce con área antes de proyectar, para que el texto no se rompa
    k = min(1, max(np.linalg.norm(q[0] - q[1]), np.linalg.norm(q[3] - q[2])) * 2 / u.shape[1])
    if k < 1:
        u = cv2.resize(u, (int(u.shape[1] * k), int(u.shape[0] * k)), interpolation=cv2.INTER_AREA)
    H, W = u.shape[:2]
    h, w = im.shape[:2]
    M = cv2.getPerspectiveTransform(np.array([[0, 0], [W, 0], [W, H], [0, H]], np.float32), q * 2)
    U = cv2.warpPerspective(u, M, (w * 2, h * 2), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    A = cv2.warpPerspective(mascara(W, H, radio * W), M, (w * 2, h * 2), flags=cv2.INTER_LINEAR)
    U = cv2.resize(U, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32)
    A = cv2.resize(A, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    if agua:
        A = A * np.clip((agua * h - np.arange(h, dtype=np.float32)[:, None]) / 6 + .5, 0, 1)
    A = A[..., None]
    return cv2.cvtColor((im * (1 - A) + U * A).clip(0, 255).astype(np.uint8), cv2.COLOR_BGR2RGB)


if __name__ == '__main__':
    for pieza, (radio, agua) in PIEZAS.items():
        for l in ('es', 'en'):
            im = Image.fromarray(pegar(os.path.join(sys.argv[1], pieza), os.path.join(UI, f'{pieza}-{l}.png'), radio, agua))
            for w, q in ((1600, 82), (900, 80), (680, 80)):
                f = os.path.join(FOTOS, f'{pieza}-3d-{l}-{w}.webp')
                im.resize((w, w * 3 // 4), Image.LANCZOS).save(f, quality=q, method=6)
                print(os.path.basename(f), os.path.getsize(f) // 1024, 'KB')
