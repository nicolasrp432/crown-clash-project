# Añadir piezas y escenarios

Cada perfil guarda los identificadores de los dos ejércitos y el escenario. Conserva los identificadores publicados. Los nuevos deben empezar por una letra minúscula y usar letras minúsculas sin acentos, números, guiones o guiones bajos. El registro rechaza duplicados.

## Una variante de pieza

En `src/packs/registry.ts`, después de `LEGENDS_PACK` y antes de `catalog(...)`, se puede probar una edición con modelos existentes.

```ts
const RELIQUIAS = armyEdition(LEGENDS_PACK, {
  id: 'reliquias', name: 'Guardianes de las reliquias', shortName: 'Reliquias',
  tagline: 'Caballería medieval y torres orbitales',
  assets: { n: MEDIEVAL_PACK.assets.n },
  blackAssets: { r: ORBITAL_PACK.assets.r },
});
```

Añade `RELIQUIAS` una vez en la llamada a `catalog` de ese archivo. En Armería elige la edición para blancas, negras o ambas. El ejemplo mantiene el caballo negro propio de Leyendas. Las negras buscan primero en `blackAssets` y luego en `assets`. Para cambiar un mismo rol en ambos bandos con excepciones heredadas, especifícalo en ambos mapas. Las claves son `p` peón, `n` caballo, `b` alfil, `r` torre, `q` dama y `k` rey.

Para una pieza nueva sigue el [contrato de Blender](ASSET_CONTRACT.md). Importa el manifiesto generado y asigna al rol un objeto con `url` local bajo `/models/`, `manifest` y `scale`. Usa `authored: true` para conservar los materiales propios y sincronizar las animaciones del modelo. Las piezas que reciben paleta usan el perfil de la colección de destino. Revisa sus materiales en ambos bandos.

El atributo opcional `special` enlaza el nombre, la etiqueta y un clip existente para probarlo en Armería. Un poder nuevo con efectos o impactos propios requiere adaptar su animación, los marcadores y la coreografía. Prueba también cancelar y omitir el duelo. Para un ejército independiente usa `defineArmy` con los datos completos de las dos facciones.

## Una variante del escenario

En `src/scene/themes.ts`, después de `NEXO`, define una versión que comparta la isla y cambie luces y colores.

```ts
const JADE = defineScene({
  ...NEXO, id: 'jade', name: 'Isla de Jade', shortName: 'Jade',
  boardTitle: 'ISLA DE JADE', tagline: 'Luz verde sobre las nubes',
  background: '#0A2430',
  rim: { ...NEXO.rim, color: '#62FFCB' },
  diorama: { ...NEXO.diorama, darkTile: '#06493D', darkTileAlt: '#0F7568' },
});
```

Incluye `JADE` en la llamada a `catalog` de ese archivo. El identificador distingue las variantes guardadas. El campo `biome` elige la familia visual, su decorado y su icono. Para una geometría inédita amplía `Biome` y conecta la nueva familia en el tablero, decorado, iconos y estilos. Revisa los contrastes entre casillas, destinos legales y piezas.

## Comprobar una edición

Ejecuta `npm run typecheck`, `npm test` y `npm run build`. Las pruebas recorren los modelos registrados y comparan las poses con los archivos originales. Para las piezas nuevas añade las comprobaciones del contrato de Blender. Con el servidor de desarrollo en el puerto 5199 prueba también las dos orientaciones y sustituye `legends` por la edición que quieras medir.

```sh
npm run qa -- responsive --sizes 320x568,568x320,390x844,844x390,768x1024,1024x768 --gpu
npm run qa -- overlays --mobile --touch --pack legends --gpu
npm run qa -- capture --mobile --touch --pack legends --gpu
```

En un dispositivo físico, cambia cada bando por separado, gira la pantalla, abre el menú y vuelve a la partida. Comprueba que se recuperan los ajustes guardados al recargar.
