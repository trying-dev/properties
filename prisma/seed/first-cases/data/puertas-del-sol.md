# Casa Puertas del Sol

> Datos parciales. Modo de arriendo definido (COMPLETA). Arrendatario actual Sergio Nicolas Ramirez Garcia.

PROPIEDAD
  # — Identificación —
  nombre:          Casa Puertas del Sol
  tipo:            CASA
  estado:          ACTIVA
  modo_arriendo:   COMPLETA
  descripcion:     Casa de 2 pisos, 2.90 m de frente × 12 m de fondo.
  gestor:          admin dueño (ver seed-casa-tibabuyes-owners)

  # — Dirección —
  direccion:       Cll 130 # 138 - 25   # (est)
  barrio:          Puertas del Sol   # (est)
  localidad:       Suba   # (est)
  ciudad:          Bogotá
  departamento:    Bogotá
  pais:            Colombia
  codigo_postal:   111156   # (est)
  estrato:         2   # (est)
  gps:             4.7410, -74.1180   # (est)

  # — Estructura —
  pisos:           2
  area_construida: 70 m2   # (est) 2.90 × 12 por 2 pisos
  area_lote:       34.8 m2   # (est)
  edad:            12 años   # (est)
  año_construccion: 2014   # (est)
  material:        ladrillo y placa de concreto   # (est)

  # — Valores —
  valor_comercial: 190000000   # (est)
  valor_catastral: 120000000   # (est)

  # — Exterior y zonas comunes —
  parqueaderos:    0
  patio_jardin:    patio con lavadero (piso 1)
  zonas_comunes:   patio, lavadero

# Espacios conocidos (aún sin definir cómo se arriendan):
#   Piso 1: sala-comedor, cocina, baño, patio con lavadero.
#   Piso 2: dos habitaciones.

UNIDADES
  # Opción A (COMPLETA) — toda la casa a un inquilino:
  - codigo:      101
    piso:        1
    area:        70 m2   # (est)
    habitaciones: 2
    baños:       1
    tiene:       cocina, baño, sala-comedor, lavado
    estado:      OCUPADA
    # Arrendatario actual (datos imaginarios, el generador aún no crea inquilinos)
    #   Sergio Nicolas Ramirez Garcia · CC 1.020.345.678 · sergio.ramirez@example.com · +57 300 555 0142
    #   contrato 2026-02-01 a 2027-01-31 · renta 1.100.000 · depósito 1.100.000
    renta:       1.100.000   # (est)
    deposito:    1.100.000   # (est)
    descripcion: Casa completa de 2 pisos. Dos habitaciones, sala-comedor, cocina y un baño de uso exclusivo de un solo inquilino.

  # Opción B (POR_HABITACION) — borrar la de arriba y usar estas si se arrienda por cuarto:
  # - codigo: 201  (piso 2; comparte: cocina, baño, lavado)
  # - codigo: 202  (piso 2; comparte: cocina, baño, lavado)

---

PENDIENTES DE CONSULTAR
  - Todos los datos marcados (est) son imaginarios y se reemplazan por los reales.
  - Datos reales del contrato de Sergio Nicolas Ramirez Garcia.
