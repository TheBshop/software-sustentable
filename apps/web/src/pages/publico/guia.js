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
  // Productos frecuentes de supermercado (relevados en las tiendas online de Dia, Carrefour, ChangoMás y Coto, dic. 2026).
  ...g('Del súper: almacén', [
    ['Sachet de leche', 'depende', 'plastico', 'Enjuagado, seco y aplastado. Muchas cooperativas lo reciben con el resto del plástico: consultá en tu lugar de entrega.', 'leche sachet bolsita'],
    ['Botella de aceite', 'si', 'plastico', 'Escurrila bien y pasale un papel por dentro: con aceite el plástico pierde valor.', 'aceite girasol oliva botella pet'],
    ['Lata de atún o caballa', 'si', 'metal', 'Enjuagala para que no tenga olor y meté la tapa adentro.', 'atun caballa sardinas lata'],
    ['Frasco de café instantáneo o de mayonesa', 'si', 'vidrio', 'Vacío y enjuagado. La tapa va aparte: plástico o metal según sea.', 'nescafe frasco vidrio'],
    ['Doypack de mayonesa, mostaza o ketchup', 'no', 'comun', 'Son varias capas de plástico y aluminio pegadas: no se pueden separar.', 'sachet aderezo doypack repuesto'],
    ['Paquete de fideos o arroz', 'depende', 'plastico', 'Si es plástico simple (transparente, sin brillo metálico), limpio y seco va al plástico. Si es metalizado, a comunes.', 'fideos arroz legumbres bolsa'],
    ['Bolsa de harina o azúcar de papel', 'si', 'carton_papel', 'Vaciala bien y sacudila.', 'harina azucar bolsa papel'],
    ['Paquete de yerba', 'depende', 'carton_papel', 'Si es solo papel, va al cartón. Si por dentro tiene una capa plateada o de plástico, va a comunes.', 'yerba paquete'],
    ['Caja de té y saquitos', 'depende', 'carton_papel', 'La caja va al cartón. Los saquitos usados son orgánicos (sacales el ganchito si tienen).', 'te saquitos mate cocido'],
    ['Cápsulas de café', 'no', 'comun', 'Mezclan plástico o aluminio con café: no se reciclan con el resto. Algunas marcas tienen su propio programa de devolución.', 'capsulas nespresso dolce gusto'],
    ['Maple de huevos', 'si', 'carton_papel', 'El de cartón va al cartón y el de plástico al plástico.', 'huevos maple caja'],
    ['Envoltorio de alfajor o golosina', 'no', 'comun', 'Son plásticos metalizados que no se reciclan.', 'alfajor chocolate caramelo envoltorio'],
    ['Caja de puré de tomate', 'depende', 'carton_papel', 'Es un envase tipo Tetra Pak: enjuagado y aplastado. No todas las cooperativas lo reciben y por ahora no suma puntos.', 'pure tomate caja pulpa'],
  ]),
  ...g('Del súper: bebidas', [
    ['Bidón de agua de 6 litros', 'si', 'plastico', 'Vacío, con la tapa puesta y aplastado si podés.', 'bidon agua mineral'],
    ['Pack de cartón de cervezas o latas', 'si', 'carton_papel', 'Desarmalo y aplastalo.', 'six pack caja cerveza'],
    ['Chapitas de cerveza', 'si', 'metal', 'Juntalas adentro de una lata y apretá la boca para que no se salgan.', 'tapas corona chapitas'],
    ['Corcho de vino', 'depende', 'organico', 'El corcho natural es orgánico. El sintético (de plástico) va a comunes.', 'corcho'],
    ['Botella retornable', 'si', 'vidrio', 'Antes de tirarla, devolvela al comercio: se reutiliza y te devuelven el depósito.', 'envase retornable cerveza gaseosa'],
    ['Vino en caja (Tetra Pak)', 'depende', 'carton_papel', 'Enjuagado y aplastado. No todas las cooperativas lo reciben y por ahora no suma puntos.', 'vino tetra brik caja'],
  ]),
  ...g('Del súper: lácteos y frescos', [
    ['Botella de yogur bebible', 'si', 'plastico', 'Enjuagada y con la tapa.', 'yogur bebible botella'],
    ['Envoltorio de manteca', 'no', 'comun', 'Papel con capa de aluminio y grasa: va a comunes.', 'manteca margarina'],
    ['Bandeja de plástico de frutas o verduras', 'si', 'plastico', 'Limpia. Las de telgopor blanco van a comunes.', 'bandeja transparente frutillas tomates'],
    ['Red de cebollas o naranjas', 'no', 'comun', 'Las redes se enredan en las máquinas de las plantas.', 'red malla bolsa verduleria'],
    ['Pote de helado', 'depende', 'plastico', 'El de plástico rígido, lavado, va al plástico. El de telgopor va a comunes.', 'helado pote telgopor'],
    ['Envoltorio de fiambre o queso', 'no', 'comun', 'Es film con grasa: no se recicla.', 'fiambre queso film feteado'],
    ['Bolsa de hielo', 'depende', 'plastico', 'Seca y limpia, junto con las bolsas de supermercado.', 'hielo bolsa'],
  ]),
  ...g('Del súper: limpieza', [
    ['Botella de detergente o limpiador', 'si', 'plastico', 'Enjuagada y vacía.', 'detergente limpiador cif mr musculo'],
    ['Gatillo pulverizador', 'no', 'comun', 'Tiene un resorte de metal adentro. Sacalo: la botella va al plástico y el gatillo a comunes.', 'spray gatillo rociador'],
    ['Repuesto doypack de jabón o suavizante', 'no', 'comun', 'Son varias capas de plástico pegadas.', 'repuesto suavizante jabon liquido ropa doypack'],
    ['Caja de jabón en polvo', 'si', 'carton_papel', 'Vaciala y aplastala.', 'jabon polvo caja skip ala'],
    ['Caja de papel film o de aluminio', 'si', 'carton_papel', 'La caja y el tubo de cartón van al cartón. Sacá la sierrita de metal si podés.', 'rollo film aluminio caja tubo'],
    ['Guantes de goma', 'no', 'comun', 'La goma de látex no se recicla con el resto.', 'guantes latex limpieza'],
    ['Bolsas de residuos', 'no', 'comun', 'Se usan para la basura: no las mezcles con el plástico limpio.', 'bolsa consorcio residuos'],
  ]),
  ...g('Del súper: perfumería', [
    ['Tubo de pasta dental', 'no', 'comun', 'Es plástico con capa de aluminio: va a comunes.', 'pasta dental dentifrico tubo colgate'],
    ['Caja de pasta dental o de perfume', 'si', 'carton_papel', 'Las cajitas de cartón van al cartón.', 'caja cartulina cosmetico'],
    ['Desodorante roll-on', 'depende', 'plastico', 'Vacío y limpio. La bolita no se recicla.', 'desodorante roll on'],
    ['Hisopos y algodón', 'no', 'comun', 'Van siempre a comunes.', 'hisopos algodon'],
    ['Afeitadoras descartables', 'no', 'comun', 'Mezclan plástico y metal cortante: a comunes, con cuidado.', 'maquinita afeitar gillette'],
    ['Toallitas femeninas y tampones', 'no', 'comun', 'Van a comunes, envueltos.', 'toallitas femeninas tampones protectores'],
    ['Blíster vacío de pastillas', 'no', 'comun', 'Es plástico con aluminio pegado. Los medicamentos vencidos van aparte, a la farmacia o a un lugar de entrega.', 'blister pastillas remedios'],
  ]),
  ...g('Del súper: bazar y descartables', [
    ['Vasos y platos descartables de plástico', 'depende', 'plastico', 'Limpios. Muchas cooperativas no los reciben porque valen poco: consultá en tu lugar de entrega.', 'vasos platos descartables cumpleaños'],
    ['Bolsa de carbón', 'si', 'carton_papel', 'Vaciala y sacudila bien.', 'carbon bolsa asado'],
    ['Caja de fósforos', 'si', 'carton_papel', 'Vacía. Los fósforos usados van a comunes.', 'fosforos'],
    ['Velas', 'no', 'comun', 'La parafina no se recicla.', 'vela'],
    ['Encendedor descartable', 'no', 'comun', 'Aunque esté vacío, puede tener gas: va a comunes.', 'encendedor bic'],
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
