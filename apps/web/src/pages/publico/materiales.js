// Guía por material: por qué separarlo, cómo prepararlo, qué sí y qué no, y cómo se recicla.
// Criterio general para Argentina; cada cooperativa puede aceptar más o menos materiales.

export const MATERIALES_GUIA = [
  {
    id: 'carton_papel', nombre: 'Cartón y papel', icono: '📦', color: '#a16207', puntos: 10, grupo: 'Papel y cartón',
    porque: 'Cada tonelada de papel reciclado evita talar unos 17 árboles y usa mucha menos agua y energía que fabricarlo de cero. Es el material que más trabajo da a los recuperadores de Paraná.',
    preparar: ['Desarmá y aplastá las cajas.', 'Tiene que estar seco y limpio: mojado o con grasa ya no sirve.', 'Sacá cintas, plásticos, espirales y ventanitas de sobres.'],
    si: ['Cajas y cartón corrugado', 'Diarios, revistas y folletos', 'Hojas, cuadernos y sobres', 'Cajas de cereal, remedios o galletitas', 'Tubos de papel higiénico'],
    no: ['Servilletas y papel de cocina usados', 'Tickets (papel térmico)', 'Vasos de café de papel', 'Cartón engrasado o mojado'],
    proceso: ['Se clasifica y se enfarda en la cooperativa.', 'En la papelera se mezcla con agua hasta hacer una pasta.', 'Se filtran restos, se seca y se prensa en bobinas.', 'Vuelve como cartón, papel o cajas nuevas: se puede reciclar 5 a 7 veces.'],
  },
  {
    id: 'plastico', nombre: 'Plástico', icono: '🧴', color: '#2563eb', puntos: 25, grupo: 'Plástico',
    porque: 'El plástico tarda cientos de años en degradarse y termina en ríos como el Paraná. Reciclado vuelve a la industria y no se fabrica plástico nuevo a partir de petróleo.',
    preparar: ['Vacío y enjuagado con poca agua.', 'Aplastá las botellas para que ocupen menos.', 'La tapa puede ir junto; las tapitas sueltas se pueden juntar en una botella.'],
    si: ['Botellas de agua y gaseosa (PET, número 1)', 'Bidones de lavandina y detergente (PEAD, número 2)', 'Envases de shampoo y crema', 'Potes de yogur y queso crema', 'Tapitas'],
    no: ['Telgopor', 'Paquetes metalizados de galletitas o snacks', 'Cubiertos y sorbetes descartables', 'Envases con restos de comida'],
    proceso: ['Se separa por tipo (PET, PEAD, etc.) y por color.', 'Se muele en escamas y se lava.', 'Se funde y se convierte en pellets.', 'Vuelve como envases, fibras textiles, cerdas de escobas o caños.'],
  },
  {
    id: 'vidrio', nombre: 'Vidrio', icono: '🍾', color: '#059669', puntos: 4, grupo: 'Vidrio',
    porque: 'El vidrio se recicla infinitas veces sin perder calidad. Cada botella reciclada ahorra la energía de fundir arena nueva.',
    preparar: ['Vacío y enjuagado.', 'Sacá tapas y corchos (las tapas de metal van con los metales).', 'No hace falta sacar las etiquetas.'],
    si: ['Botellas de vino, cerveza y gaseosa', 'Frascos de mermelada y conservas', 'Frascos de perfume vacíos'],
    no: ['Vidrio de ventana y espejos', 'Vasos, platos, cerámica y Pyrex', 'Lamparitas y tubos (son residuo especial)'],
    proceso: ['Se separa por color y se limpia.', 'Se tritura en "calcín".', 'Se funde a unos 1.500 °C junto con arena.', 'Vuelve como botellas y frascos nuevos.'],
  },
  {
    id: 'metal', nombre: 'Latas y metal', icono: '🥫', color: '#475569', puntos: 10, grupo: 'Metales',
    porque: 'El acero y la hojalata se reciclan sin límite. Recuperarlos evita la minería y ahorra hasta 70 % de energía.',
    preparar: ['Enjuagá las latas de conserva.', 'Aplastalas si podés.', 'Los aerosoles, solo totalmente vacíos y sin perforar.'],
    si: ['Latas de conserva (hojalata)', 'Tapas de frascos y chapitas', 'Ollas y sartenes viejas'],
    no: ['Latas con restos de pintura o solventes', 'Pilas y baterías (residuo especial)', 'Cables (son RAEE: van a Residuos especiales)'],
    proceso: ['Se separa con imanes (el acero es magnético).', 'Se compacta en bloques.', 'Se funde en acerías.', 'Vuelve como chapas, varillas de construcción o latas nuevas.'],
  },
  {
    id: 'aluminio', nombre: 'Aluminio', icono: '🥤', color: '#7c3aed', puntos: 150, grupo: 'Metales',
    porque: 'Es el material que más vale: reciclar una lata ahorra el 95 % de la energía de fabricarla nueva, y vuelve a la góndola en unos 60 días.',
    preparar: ['Vaciá y aplastá las latas.', 'El papel y las bandejas de aluminio, limpios y hechos una bola grande.'],
    si: ['Latas de gaseosa y cerveza', 'Bandejas y papel de aluminio limpios'],
    no: ['Paquetes metalizados (son plástico con capa metálica)', 'Aluminio con restos de comida'],
    proceso: ['Se prensa en fardos.', 'Se funde y se quita la pintura.', 'Se lamina en chapas finas.', 'Vuelve como latas nuevas, infinitas veces.'],
  },
  {
    id: 'organico', nombre: 'Orgánicos', icono: '🍂', color: '#65a30d', puntos: null, grupo: 'Orgánicos',
    porque: 'Son casi la mitad de lo que tiramos. Mezclados con reciclables los ensucian y los arruinan; en el relleno generan metano. En compost se convierten en tierra fértil.',
    preparar: ['Separalos siempre de los reciclables secos.', 'Si tenés patio, armá una compostera: con restos de verdura, yerba y hojas secas alcanza.'],
    si: ['Cáscaras de frutas y verduras', 'Yerba, café y saquitos de té', 'Cáscara de huevo', 'Hojas y pasto'],
    no: ['Carne y lácteos en compost casero (atraen animales)', 'Excrementos de mascotas'],
    proceso: ['Los microorganismos descomponen los restos en 2 a 4 meses.', 'Hay que mezclar húmedo (restos) con seco (hojas) y airear.', 'Queda compost para huerta y plantas.'],
  },
  {
    id: 'especial', nombre: 'Residuos especiales', icono: '🔋', color: '#dc2626', puntos: null, grupo: 'Residuos especiales',
    porque: 'Tienen sustancias tóxicas (mercurio, plomo, litio, aceites) que contaminan el suelo y el agua si van a la basura común. Un litro de aceite puede contaminar miles de litros de agua.',
    preparar: ['Nunca a la basura común ni por la pileta.', 'Podés dejarlos en un lugar de entrega, siempre separados, secos, limpios y cerrados: pilas en un frasco, aceite frío en botella cerrada.', 'Los electrónicos y electrodomésticos (RAEE) también van al Centro Municipal de Recepción y Transferencia de RAEE: Fragata Sarmiento 2482, de lunes a viernes de 7 a 13.', 'Para electrodomésticos grandes, la Municipalidad ofrece retiro a domicilio.'],
    si: ['Pilas y baterías', 'Celulares, computadoras y electrónicos', 'Aceite de cocina usado', 'Lamparitas y tubos', 'Medicamentos vencidos (a farmacias)'],
    no: [],
    proceso: ['Se separan del resto y se derivan al Centro Municipal RAEE o a quien los trata.', 'Los electrónicos se desarman para recuperar metales.', 'El aceite se convierte en biodiésel.', 'Lo que no se recupera va a disposición segura.'],
  },
];
