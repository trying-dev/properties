# Edificio Rincón

> Datos imaginarios (est) para probar el flujo. Se reemplazan por los reales.

PROPIEDAD
  nombre:          Edificio Rincón
  tipo:            EDIFICIO
  estado:          ACTIVA
  modo_arriendo:   POR_UNIDAD
  descripcion:     Edificio de 3 pisos con un apartamento por piso.
  gestor:          admin dueño (ver seed-casa-tibabuyes-owners)

  direccion:       Cll 127 # 91 - 15   # (est)
  barrio:          Rincón   # (est)
  localidad:       Suba
  ciudad:          Bogotá
  departamento:    Cundinamarca
  pais:            Colombia
  codigo_postal:   111121   # (est)
  estrato:         3
  gps:             4.7230, -74.0960   # (est)

  pisos:           3
  area_construida: 180 m2   # (est)
  area_lote:       60 m2   # (est)
  edad:            15 años   # (est)
  año_construccion: 2011   # (est)
  material:        ladrillo y concreto reforzado   # (est)

  valor_comercial: 420000000   # (est)
  valor_catastral: 270000000   # (est)

  parqueaderos:    1
  ubicacion_parqueo: primer piso
  patio_jardin:    ninguno
  zonas_comunes:   escaleras, pasillo, terraza

UNIDADES
  - codigo:      101
    piso:        1
    area:        55 m2   # (est)
    habitaciones: 2
    baños:       1
    tiene:       cocina, baño, sala-comedor, lavado
    servicios_incluidos: agua
    mascotas:    sí
    estado:      LIBRE
    renta:       1.000.000   # (est)
    deposito:    1.000.000
    descripcion: Apartamento de primer piso con 2 habitaciones.

  - codigo:      201
    piso:        2
    area:        55 m2   # (est)
    habitaciones: 3
    baños:       2
    tiene:       cocina, baño, sala-comedor, lavado, balcón
    servicios_incluidos: agua
    mascotas:    no
    estado:      LIBRE
    renta:       1.250.000   # (est)
    deposito:    1.250.000
    descripcion: Apartamento de segundo piso con 3 habitaciones y balcón.

  - codigo:      301
    piso:        3
    area:        55 m2   # (est)
    habitaciones: 2
    baños:       1
    tiene:       cocina, baño, sala-comedor, lavado, balcón
    servicios_incluidos: agua, internet
    mascotas:    no
    estado:      LIBRE
    renta:       1.150.000   # (est)
    deposito:    1.150.000
    descripcion: Apartamento de tercer piso con acceso a la terraza.

---

PENDIENTES DE CONSULTAR
  - Todos los datos son imaginarios y se reemplazan por los reales.
