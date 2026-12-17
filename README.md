# Park & Pin

Guarda tu aparcamiento con ubicación, planta, plaza y nota. La demo almacena los registros en el navegador; la ubicación se solicita al pulsar y el mapa solo carga bajo demanda.

## Ejecutar en local

```sh
npm install
npm run typecheck
npm run build
python -m http.server 8080 --directory dist
```

Abre http://localhost:8080. Si usas Windows con el lanzador de Python, puedes cambiar `python` por `py`.

- `src/`: lógica e interacciones en TypeScript.
- `public/`: HTML, estilos y recursos de esta demo.

No requiere servidor de datos ni cuentas para probar la interfaz.
