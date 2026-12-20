#!/usr/bin/env python3
"""Une src/* en un solo index.html. Uso: python3 build.py"""
import pathlib
R = pathlib.Path(__file__).parent
s = lambda f: (R / 'src' / f).read_text(encoding='utf-8')
js = '(function(){"use strict";\n' + s('nucleo.js') + s('ui.js') + '})();'
b = '<style>\n' + s('estilos.css') + '</style>\n' + s('bloque.html') + '<script>\n' + js + '\n</script>\n'
(R / 'index.html').write_text(
    '<!doctype html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n'
    '<meta name="viewport" content="width=device-width,initial-scale=1">\n'
    '<title>Editor 3D online para impresión 3D</title>\n'
    '<link rel="canonical" href="https://expertos3d.com/software-3d/editor-3d-online">\n</head>\n'
    '<body style="margin:0;padding:16px;font-family:Arial,sans-serif">\n' + b + '</body>\n</html>\n', encoding='utf-8')
