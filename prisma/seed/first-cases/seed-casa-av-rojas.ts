// GENERADO por scripts/gen-seed-from-md.ts desde data/av-rojas.md — no editar a mano.
import { prisma } from '+/lib/prisma'

const PROPERTY_ID = 'case-casa-av-rojas'

const units = [
    {
      unitNumber: "101",
      floor: 1,
      area: 14,
      bedrooms: 1,
      bathrooms: 0,
      sharedKitchen: true,
      sharedBathroom: true,
      sharedLaundry: true,
      internet: true,
      waterIncluded: true,
      gasIncluded: true,
      furnished: true,
      status: "VACANT" as const,
      baseRent: 600000,
      deposit: 600000,
      description: "Habitación amoblada de primer piso.",
      images: JSON.stringify(['https://picsum.photos/id/57/800/600', 'https://picsum.photos/id/78/800/600', 'https://picsum.photos/id/121/800/600']),
    },
    {
      unitNumber: "102",
      floor: 1,
      area: 12,
      bedrooms: 1,
      bathrooms: 0,
      sharedKitchen: true,
      sharedBathroom: true,
      sharedLaundry: true,
      internet: true,
      waterIncluded: true,
      gasIncluded: true,
      furnished: true,
      status: "VACANT" as const,
      baseRent: 550000,
      deposit: 550000,
      description: "Habitación amoblada de primer piso.",
      images: JSON.stringify(['https://picsum.photos/id/122/800/600', 'https://picsum.photos/id/142/800/600', 'https://picsum.photos/id/193/800/600']),
    },
    {
      unitNumber: "201",
      floor: 2,
      area: 15,
      bedrooms: 1,
      bathrooms: 1,
      bathroom: true,
      sharedKitchen: true,
      sharedLaundry: true,
      internet: true,
      waterIncluded: true,
      gasIncluded: true,
      furnished: true,
      status: "VACANT" as const,
      baseRent: 700000,
      deposit: 700000,
      description: "Habitación de segundo piso con baño privado.",
      images: JSON.stringify(['https://picsum.photos/id/214/800/600', 'https://picsum.photos/id/232/800/600', 'https://picsum.photos/id/249/800/600']),
    },
    {
      unitNumber: "202",
      floor: 2,
      area: 13,
      bedrooms: 1,
      bathrooms: 0,
      sharedKitchen: true,
      sharedBathroom: true,
      sharedLaundry: true,
      internet: true,
      waterIncluded: true,
      gasIncluded: true,
      furnished: true,
      status: "VACANT" as const,
      baseRent: 580000,
      deposit: 580000,
      description: "Habitación amoblada de segundo piso.",
      images: JSON.stringify(['https://picsum.photos/id/257/800/600', 'https://picsum.photos/id/265/800/600', 'https://picsum.photos/id/288/800/600']),
    },
]

export const seedCasaAvRojas = async () => {
  const admin = await prisma.admin.findFirst({
    where: { user: { email: 'admin1@propiedades.com' } },
  })
  if (!admin) {
    throw new Error('No existe admin1@propiedades.com. Ejecuta el seed principal primero.')
  }

  const data = {
      name: "Casa Av Rojas",
      description: "Casa de 2 pisos con cuatro habitaciones que comparten cocina, baños y lavado.",
      street: "Av Rojas",
      number: "68 - 30",
      city: "Bogotá",
      neighborhood: "Rojas",
      state: "Cundinamarca",
      postalCode: "111071",
      country: "Colombia",
      gpsCoordinates: "4.6850, -74.1050",
      propertyType: "HOUSE" as const,
      status: "ACTIVE" as const,
      images: JSON.stringify(['https://picsum.photos/id/299/800/600', 'https://picsum.photos/id/10/800/600', 'https://picsum.photos/id/13/800/600']),
      totalLandArea: 70,
      builtArea: 140,
      floors: 2,
      age: 25,
      stratum: 3,
      district: "Engativá",
      constructionYear: 2001,
      commercialValue: 380000000,
      cadastralValue: 240000000,
      structuralMaterial: "ladrillo y placa de concreto",
      yardOrGarden: "patio con lavadero",
      parking: 0,
      commonZones: JSON.stringify([{"name":"cocina"},{"name":"sala-comedor"},{"name":"patio"},{"name":"lavadero"},{"name":"escaleras"}]),
      admins: { connect: [{ id: admin.id }] },
      units: { create: units },
  }

  const existing = await prisma.property.findUnique({ where: { id: PROPERTY_ID } })
  if (existing) {
    await prisma.unit.deleteMany({ where: { propertyId: PROPERTY_ID } })
    await prisma.property.update({ where: { id: PROPERTY_ID }, data })
    console.log('✅ av-rojas actualizada (' + units.length + ' unidades).')
    return
  }
  await prisma.property.create({ data: { id: PROPERTY_ID, ...data } })
  console.log('✅ av-rojas creada (' + units.length + ' unidades).')
}

if (process.argv[1]?.includes('seed-casa-av-rojas')) {
  seedCasaAvRojas()
    .catch((e) => { console.error(e); process.exit(1) })
    .finally(async () => { await prisma.$disconnect() })
}
