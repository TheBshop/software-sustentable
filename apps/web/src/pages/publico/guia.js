// Guía "¿Dónde va esto?": objetos de uso diario, si se reciclan y dónde van.
// e: 'si' (reciclable), 'depende', 'no'. d: destino — un material de los lugares de entrega
// (vidrio, carton_papel, metal, plastico, aluminio) o 'organico', 'especial', 'comun'.
// Criterio general para Argentina; cada cooperativa puede aceptar más o menos materiales.

export const ESTADO = {
  si: { label: 'Reciclable', fondo: '#dcfce7', tinta: '#166534' },
  depende: { label: 'Depende', fondo: '#fef3c7', tinta: '#92400e' },
  no: { label: 'No reciclable', fondo: '#fee2e2', tinta: '#991b1b' },
};

export const DESTINO = {
  carton_papel: 'Lugar de entrega · Cartón y papel',
  plastico: 'Lugar de entrega · Plástico',
  vidrio: 'Lugar de entrega · Vidrio',
  metal: 'Lugar de entrega · Latas de conserva y metal',
  aluminio: 'Lugar de entrega · Latas de aluminio',
  organico: 'Orgánicos: compost o residuos húmedos',
  especial: 'Lugar de entrega: separado, seco, limpio y cerrado · RAEE también al Centro Municipal (Fragata Sarmiento 2482)',
  comun: 'Residuos comunes (no reciclables)',
};

const g = (grupo, items) => items.map(([n, e, d, t, alias = '']) => ({ grupo, n, e, d, t, alias }));

export const GUIA = [
  ...g('Papel y cartón', [
    ['Caja de cartón', 'si', 'carton_papel', 'Desarmala y aplastala para que ocupe menos.', 'cajas embalaje corrugado'],
    ['Diario y revistas', 'si', 'carton_papel', 'Secos y sin plástico de envoltorio.', 'periódico'],
    ['Hojas y cuadernos', 'si', 'carton_papel', 'Sacá los espirales de metal o plástico.', 'papel oficina apuntes fotocopias'],
    ['Caja de pizza', 'depende', 'carton_papel', 'Solo las partes limpias. Lo engrasado o con restos de comida va a residuos comunes.'],
    ['Tubo de papel higiénico', 'si', 'carton_papel', 'Va con el cartón.', 'rollo cartón'],
    ['Caja de cereal o galletitas', 'si', 'carton_papel', 'Sacá la bolsa de adentro: es plástico.', 'cartulina'],
    ['Sobres', 'si', 'carton_papel', 'Si tienen ventanita de plástico, sacala.'],
    ['Servilletas y papel de cocina usados', 'no', 'comun', 'Sucios no se reciclan. Si solo tienen restos de comida, pueden ir al compost.', 'pañuelos'],
    ['Ticket de compra', 'no', 'comun', 'El papel térmico no se recicla.', 'comprobante papel térmico'],
    ['Envase de leche o jugo (Tetra Pak)', 'depende', 'carton_papel', 'Enjuagado y aplastado. No todas las cooperativas lo reciben y por ahora no suma puntos: consultá en tu lugar de entrega.', 'tetrabrik larga vida cartón multicapa'],
    ['Vasos de papel de café', 'no', 'comun', 'Tienen una capa plástica por dentro.'],
  ]),
  ...g('Plástico', [
    ['Botella de agua o gaseosa (PET)', 'si', 'plastico', 'Vacía y aplastada. La tapa puede ir junto.', 'pet botella bebida'],
    ['Bidón de lavandina o detergente', 'si', 'plastico', 'Enjuagado. Es PEAD, uno de los plásticos que mejor se paga.', 'pead envase limpieza'],
    ['Envase de shampoo o crema', 'si', 'plastico', 'Vaciado lo más posible.'],
    ['Tapitas de plástico', 'si', 'plastico', 'Juntalas en una botella. Muchas campañas solidarias también las reciben.', 'tapas'],
    ['Bolsas de supermercado', 'depende', 'plastico', 'Limpias y secas, todas juntas en una bolsa. Consultá si tu lugar de entrega las recibe.', 'bolsa camiseta nylon'],
    ['Film y envoltorios', 'depende', 'plastico', 'Limpios y secos. Con restos de comida van a residuos comunes.', 'film streech'],
    ['Pote de yogur o queso crema', 'si', 'plastico', 'Enjuagado.', 'pote'],
    ['Bandeja de telgopor', 'no', 'comun', 'El telgopor (PS expandido) casi no tiene comprador.', 'telgopor poliestireno expandido'],
    ['Paquete de galletitas o snacks', 'no', 'comun', 'Son envoltorios metalizados de varias capas.', 'metalizado papas fritas'],
    ['Juguetes de plástico', 'depende', 'plastico', 'Si están sanos, donalos. Rotos y sin partes de metal o pilas, consultá en tu lugar de entrega.'],
    ['Cubiertos y sorbetes descartables', 'no', 'comun', 'Son chicos y livianos: se pierden en la clasificación.', 'pajitas'],
    ['Caño o envase de PVC', 'depende', 'plastico', 'Consultá en tu lugar de entrega: no siempre tiene comprador.', 'pvc'],
  ]),
  ...g('Vidrio', [
    ['Botella de vino o cerveza', 'si', 'vidrio', 'Vacía. Si es retornable, devolvela al comercio.', 'botella vidrio'],
    ['Frasco de mermelada o conserva', 'si', 'vidrio', 'Enjuagado. La tapa de metal va con los metales.', 'frasco'],
    ['Perfume', 'si', 'vidrio', 'Vacío; el atomizador va a residuos comunes.'],
    ['Vidrio de ventana roto', 'no', 'comun', 'Es otro tipo de vidrio. Envolvelo en papel o cartón para no lastimar a nadie.', 'vidrio plano espejo'],
    ['Vasos y platos de vidrio o cerámica', 'no', 'comun', 'Se funden a otra temperatura y arruinan el lote.', 'cerámica loza pyrex'],
    ['Lamparitas', 'no', 'especial', 'Tienen mercurio: envolvelas sanas y cerradas y llevalas a un lugar de entrega o al Centro Municipal RAEE.', 'bombita bajo consumo tubo fluorescente led'],
  ]),
  ...g('Metales', [
    ['Lata de gaseosa o cerveza', 'si', 'aluminio', 'Es aluminio: el material que más puntos suma. Aplastala.', 'lata aluminio'],
    ['Lata de conserva (tomate, arvejas)', 'si', 'metal', 'Enjuagada. Es hojalata.', 'hojalata'],
    ['Tapas de frascos', 'si', 'metal', 'Van con los metales.', 'tapa metal chapita'],
    ['Papel de aluminio y bandejas de aluminio', 'depende', 'aluminio', 'Solo limpios. Hacé una bola grande para que no se pierda.', 'papel aluminio'],
    ['Aerosoles', 'depende', 'metal', 'Solo totalmente vacíos. Nunca los perfores.', 'desodorante spray'],
    ['Ollas y sartenes viejas', 'si', 'metal', 'Van como chatarra. Si son grandes, coordiná con la cooperativa.', 'chatarra'],
    ['Cables', 'depende', 'especial', 'Son residuos electrónicos (RAEE): llevalos al Centro Municipal RAEE o a un lugar de entrega, en una bolsa cerrada. No suman puntos.', 'cobre'],
  ]),
  ...g('Orgánicos', [
    ['Cáscaras de frutas y verduras', 'no', 'organico', 'No van con los reciclables. Sirven para hacer compost.', 'restos de comida'],
    ['Yerba y café', 'no', 'organico', 'Ideales para el compost.', 'saquito té borra'],
    ['Restos de comida cocida', 'no', 'organico', 'Van con los húmedos. Mezclados con reciclables arruinan el material.'],
    ['Hojas y pasto', 'no', 'organico', 'Compost o recolección de restos de poda.', 'poda jardín'],
    ['Cáscara de huevo', 'no', 'organico', 'Al compost, bien triturada.'],
  ]),
  ...g('Residuos especiales', [
    ['Pilas y baterías', 'no', 'especial', 'Nunca a la basura común. Juntalas en un frasco cerrado y llevalas a un lugar de entrega o al Centro Municipal RAEE.', 'pila batería'],
    ['Celulares y computadoras', 'no', 'especial', 'Son RAEE: llevalos a un lugar de entrega o al Centro Municipal RAEE, donde reparan y donan los que sirven.', 'electrónicos raee notebook tablet'],
    ['Aceite de cocina usado', 'no', 'especial', 'Juntalo frío en una botella bien cerrada y llevalo a un lugar de entrega. Nunca por la pileta.', 'aceite vegetal'],
    ['Medicamentos vencidos', 'no', 'especial', 'En su caja o en una bolsa cerrada, a un lugar de entrega.', 'remedios'],
    ['Pintura y solventes', 'no', 'especial', 'Son peligrosos: nunca a la basura ni a la pileta. En su envase bien cerrado, a un lugar de entrega.', 'thinner aguarrás'],
    ['Electrodomésticos', 'no', 'especial', 'Si funcionan, donalos. Si no, al Centro Municipal RAEE; la Municipalidad también los retira a domicilio.', 'heladera lavarropas microondas'],
    ['Cartuchos de impresora', 'no', 'especial', 'En una bolsa cerrada, a un lugar de entrega o al Centro Municipal RAEE.', 'tóner'],
  ]),
  ...g('Otros', [
    ['Pañales y toallitas', 'no', 'comun', 'Siempre a residuos comunes.', 'toallas femeninas apósitos'],
    ['Ropa y telas', 'depende', 'comun', 'Si está en buen estado, donala. Los trapos no se reciclan en los puntos.', 'textil ropa vieja'],
    ['Colillas de cigarrillo', 'no', 'comun', 'A residuos comunes, nunca al piso.', 'puchos'],
    ['Esponjas y trapos de limpieza', 'no', 'comun', 'Van a residuos comunes.'],
    ['Cepillo de dientes', 'no', 'comun', 'Mezcla de plásticos: va a residuos comunes.'],
    ['Barbijos y guantes', 'no', 'comun', 'En una bolsa cerrada con los residuos comunes.'],
  ]),
];

const normalizar = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Busca por nombre y por palabras asociadas, sin importar acentos ni mayúsculas. */
export function buscar(texto) {
  const q = normalizar(texto.trim());
  if (!q) return GUIA;
  const palabras = q.split(/\s+/);
  return GUIA.filter((it) => {
    const h = normalizar(`${it.n} ${it.alias} ${it.grupo}`);
    return palabras.every((p) => h.includes(p));
  });
}

/** Puntos por kg de cada material (igual que apps/api/src/modules/acopio/reparto.js). */
export const PUNTOS_POR_KG = { vidrio: 4, mezcla: 5, carton_papel: 10, metal: 10, plastico: 25, aluminio: 150 };
