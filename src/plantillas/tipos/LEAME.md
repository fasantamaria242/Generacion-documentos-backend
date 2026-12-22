# Tipos de planilla

Cada carpeta de aquí es un tipo de planilla. El servidor las descubre solas al
arrancar (`../registro.js`): **para agregar una planilla no se modifica ningún
archivo existente**, solo se agrega una carpeta.

```
tipos/
├── mi-planilla/
│   ├── index.js        obligatorio: export default definirTipo({ ... })
│   ├── definicion.js   secciones y campos
│   ├── clasificar.js   opcional: clasificación sugerida
│   ├── formato.js      opcional: posiciones sobre el PDF original
│   └── original.pdf    opcional: el formulario original
├── _comun/             código compartido entre planillas (se ignora: empieza con _)
└── _ejemplo/           plantilla para copiar (se ignora)
```

## Agregar una planilla

1. Copie `_ejemplo/` con un nombre nuevo, por ejemplo `tipos/japon-rc/` (sin `_` al inicio).
2. En `definicion.js` cambie el `codigo` (MAYÚSCULAS, único), el nombre y los campos.
   Los tipos de campo están en `../campos.js`: texto, número, fecha, selección,
   múltiple, sí/no, matriz, foto y dibujo; `visibleSi` para campos condicionales.
3. (Opcional) Escriba la regla en `clasificar.js`, o quítela si la planilla no
   sugiere clasificación. Ayudas en `../reglas.js`.
4. (Opcional) Para que el PDF salga sobre el formulario original, ponga el PDF
   como `original.pdf` y describa en `formato.js` dónde va cada respuesta
   (ayudas y tipos de elemento en `../pdf/ayudas.js`; vea `minvu-puc/formato.js`).
   Sin esto, el PDF usa el formato genérico de la app.
5. Ejecute `npm run seed` (carga la definición a la base) y reinicie el servidor.
   La planilla aparece sola en "Nuevo documento", en los filtros y en el PDF.

Si algo está mal definido (un campo repetido, un `visibleSi` a un campo que no
existe, un elemento del PDF apuntando a un campo inexistente, falta el PDF...),
el servidor no arranca y dice exactamente qué corregir.

## Cambiar una planilla existente

- Si aún no tiene documentos: edite y ejecute `npm run seed`.
- Si ya tiene documentos: suba `version` en `definicion.js`. Los documentos
  antiguos siguen asociados a la versión con la que se llenaron.
