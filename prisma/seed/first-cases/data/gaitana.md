# Casa Gaitana

PROPIEDAD

# — Identificación —

nombre: Casa Gaitana
tipo: EDIFICIO
estado: ACTIVA
modo_arriendo: MIXTO # locales + apartamentos
descripcion: Casa de 3 pisos con local y unidades residenciales.
gestor: admin dueño (ver seed-casa-tibabuyes-owners)

# — Dirección —

direccion: Cra 126 # 139 - 40 # (est)
barrio: Gaitana
localidad: Suba
ciudad: Bogotá
departamento: Cundinamarca
pais: Colombia
codigo_postal: 111156 # (est)
estrato: 3
gps: 4.739513400735189, -74.10871951331606 # (est) confirmar

# — Estructura —

pisos: 3
area_construida: 216 m2 # (est) 72 m2 por piso
area_lote: 72 m2 # 6 m × 12 m
edad: 20 años # (est)
año_construccion: 2006 # (est)
material: ladrillo, bloque, placa masisa, placa facil y tejas metalicas en estructura
conjunto: No
edificio: No

# — Valores —

valor_comercial: 480000000 # (est)
valor_catastral: 310000000 # (est) base del predial

# — Exterior y zonas comunes —

parqueaderos: 0
ubicacion_parqueo: ???
patio_jardin: ???
balcones_terrazas: ???
areas_recreativas: ???
zonas_comunes: escaleras, pasillo primer piso, pasillo segundo piso

UNIDADES

- codigo: 101
  piso: 1
  area: 36 m2 (est)
  habitaciones: 0
  baños: 1
  tiene: espacio en L, baño, entrada independiente
  estado: ARRENDADO
  renta: 800.000 (cop)
  deposito: 0
  descripcion: Local comercial en L con entrada independiente y bañoindependiente que comparte servicios de agua y luz.

- codigo: 102
  piso: 1
  area: 36 m2 (est)
  habitaciones: 2
  baños: 1
  tiene: cocina, baño, comedor
  mascotas: sí
  estado: ARRENDADO
  renta: 700.000 (col)
  deposito: No
  descripcion: Unidad con cocina y baño privado.

- codigo: 201
  piso: 2
  area: 36 m2 (est)
  habitaciones: 2
  baños: 1
  tiene: cocina, baño, sala-comedor
  mascotas: sí
  estado: ARRENDADO
  renta: 750.000 (est)
  deposito: 0
  descripcion: Apartamento con 2 habitaciones, cocina, sala-comedor y baño privado que comparte servicios de agua, luz y gas.

- codigo: 202
  piso: 2
  area: 36 m2 (est)
  habitaciones: 2
  baños: 1
  tiene: cocina, baño, sala-comedor, lavado
  mascotas: sí
  estado: ARRENDADO
  renta: 800.000(est)
  deposito: 0
  descripcion: Apartamento con 2 habitaciones, sala-comedor, cocina, baño y área de lavado, que comparte servicios de agua, luz y gas.

- codigo: 301
  piso: 3
  area: 36 m2 (est)
  habitaciones: 2
  baños: 1
  tiene: 2 habitaciones, cocina, baño, sala-comedor
  mascotas: NO
  estado: LIBRE
  renta: 700.000 (est)
  deposito: 0
  descripcion: Habitación en piso compartido.
