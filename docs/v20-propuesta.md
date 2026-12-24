# Propuesta archivada · «La línea de agua» (24-dic-2026)

Una portada hecha desde cero que **no se usa como web**. Nació de una lectura equivocada: el pedido era mostrar tres trabajos
(Sasha Perea, Arango Films y Rumbra), no cambiar el diseño. Queda aquí porque sus piezas sirven para la web actual:

- `src/v20/agua.ts`: la línea de agua en WebGL (dos escenas y el menisco que las dobla; nunca deforma una cara: `cuida`).
- `tools/v20/`: las escenas en 3D (Blender como módulo de Python, `bpy`) del teléfono y el portátil sobre el agua, el
  montaje nítido de sus pantallas (`pantallas.py`, `ui/`) y el continente de noche con ciudades reales (`mundo/`).
- `public/v20/`: las imágenes ya exportadas.

Esta rama no despliega en Vercel (`git.deploymentEnabled: false`) y no pasa las pruebas del repo: es un archivo, no una versión.
