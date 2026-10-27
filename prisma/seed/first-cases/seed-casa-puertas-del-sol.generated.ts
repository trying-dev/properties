// GENERADO por scripts/gen-seed-from-md.ts desde data/puertas-del-sol.md — no editar a mano.
import { prisma } from '+/lib/prisma'

const PROPERTY_ID = 'case-casa-puertas-del-sol'

const units = [
    {
      unitNumber: "101",
      floor: 1,
      area: 70,
      bedrooms: 2,
      bathrooms: 1,
      kitchen: true,
      bathroom: true,
      livingDiningRoom: true,
      laundry: true,
      status: "OCCUPIED" as const,
      baseRent: 1100000,
      deposit: 1100000,
      description: "Casa completa de 2 pisos. Dos habitaciones, sala-comedor, cocina y un baño de uso exclusivo de un solo inquilino.",
      images: JSON.stringify(['https://picsum.photos/id/214/800/600', 'https://picsum.photos/id/232/800/600', 'https://picsum.photos/id/249/800/600']),
    },
]

export const seedCasaPuertasDelSol = async () => {
  const admin = await prisma.admin.findFirst({
    where: { user: { email: 'admin1@propiedades.com' } },
  })
  if (!admin) {
    throw new Error('No existe admin1@propiedades.com. Ejecuta el seed principal primero.')
  }

  const data = {
      name: "Casa Puertas del Sol",
      description: "Casa de 2 pisos, 2.90 m de frente × 12 m de fondo.",
      street: "Cll 130",
      number: "138 - 25",
      city: "Bogotá",
      neighborhood: "Puertas del Sol",
      state: "Bogotá",
      postalCode: "111156",
      country: "Colombia",
      gpsCoordinates: "4.7410, -74.1180",
      propertyType: "HOUSE" as const,
      status: "ACTIVE" as const,
      images: JSON.stringify(['https://picsum.photos/id/257/800/600', 'https://picsum.photos/id/265/800/600', 'https://picsum.photos/id/288/800/600']),
      totalLandArea: 34.8,
      builtArea: 70,
      floors: 2,
      age: 12,
      stratum: 2,
      district: "Suba",
      constructionYear: 2014,
      commercialValue: 190000000,
      cadastralValue: 120000000,
      structuralMaterial: "ladrillo y placa de concreto",
      yardOrGarden: "patio con lavadero (piso 1)",
      parking: 0,
      commonZones: JSON.stringify([{"name":"patio"},{"name":"lavadero"}]),
      admins: { connect: [{ id: admin.id }] },
      units: { create: units },
  }

  const existing = await prisma.property.findUnique({ where: { id: PROPERTY_ID } })
  if (existing) {
    await prisma.unit.deleteMany({ where: { propertyId: PROPERTY_ID } })
    await prisma.property.update({ where: { id: PROPERTY_ID }, data })
    console.log('✅ puertas-del-sol actualizada (' + units.length + ' unidades).')
    return
  }
  await prisma.property.create({ data: { id: PROPERTY_ID, ...data } })
  console.log('✅ puertas-del-sol creada (' + units.length + ' unidades).')
}

if (process.argv[1]?.includes('seed-casa-puertas-del-sol')) {
  seedCasaPuertasDelSol()
    .catch((e) => { console.error(e); process.exit(1) })
    .finally(async () => { await prisma.$disconnect() })
}
