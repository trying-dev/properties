// GENERADO por scripts/gen-seed-from-md.ts desde data/rincon.md — no editar a mano.
import { prisma } from '+/lib/prisma'

const PROPERTY_ID = 'case-casa-rincon'

const units = [
    {
      unitNumber: "101",
      floor: 1,
      area: 55,
      bedrooms: 2,
      bathrooms: 1,
      kitchen: true,
      bathroom: true,
      livingDiningRoom: true,
      laundry: true,
      waterIncluded: true,
      petFriendly: true,
      status: "VACANT" as const,
      baseRent: 1000000,
      deposit: 1000000,
      description: "Apartamento de primer piso con 2 habitaciones.",
      images: JSON.stringify(['https://picsum.photos/id/13/800/600', 'https://picsum.photos/id/17/800/600', 'https://picsum.photos/id/18/800/600']),
    },
    {
      unitNumber: "201",
      floor: 2,
      area: 55,
      bedrooms: 3,
      bathrooms: 2,
      kitchen: true,
      bathroom: true,
      livingDiningRoom: true,
      laundry: true,
      balcony: true,
      waterIncluded: true,
      status: "VACANT" as const,
      baseRent: 1250000,
      deposit: 1250000,
      description: "Apartamento de segundo piso con 3 habitaciones y balcón.",
      images: JSON.stringify(['https://picsum.photos/id/19/800/600', 'https://picsum.photos/id/20/800/600', 'https://picsum.photos/id/27/800/600']),
    },
    {
      unitNumber: "301",
      floor: 3,
      area: 55,
      bedrooms: 2,
      bathrooms: 1,
      kitchen: true,
      bathroom: true,
      livingDiningRoom: true,
      laundry: true,
      balcony: true,
      waterIncluded: true,
      internet: true,
      status: "VACANT" as const,
      baseRent: 1150000,
      deposit: 1150000,
      description: "Apartamento de tercer piso con acceso a la terraza.",
      images: JSON.stringify(['https://picsum.photos/id/28/800/600', 'https://picsum.photos/id/30/800/600', 'https://picsum.photos/id/42/800/600']),
    },
]

export const seedCasaRincon = async () => {
  const admin = await prisma.admin.findFirst({
    where: { user: { email: 'admin1@propiedades.com' } },
  })
  if (!admin) {
    throw new Error('No existe admin1@propiedades.com. Ejecuta el seed principal primero.')
  }

  const data = {
      name: "Edificio Rincón",
      description: "Edificio de 3 pisos con un apartamento por piso.",
      street: "Cll 127",
      number: "91 - 15",
      city: "Bogotá",
      neighborhood: "Rincón",
      state: "Cundinamarca",
      postalCode: "111121",
      country: "Colombia",
      gpsCoordinates: "4.7230, -74.0960",
      propertyType: "BUILDING" as const,
      status: "ACTIVE" as const,
      images: JSON.stringify(['https://picsum.photos/id/49/800/600', 'https://picsum.photos/id/57/800/600', 'https://picsum.photos/id/78/800/600']),
      totalLandArea: 60,
      builtArea: 180,
      floors: 3,
      age: 15,
      stratum: 3,
      district: "Suba",
      constructionYear: 2011,
      commercialValue: 420000000,
      cadastralValue: 270000000,
      structuralMaterial: "ladrillo y concreto reforzado",
      yardOrGarden: "ninguno",
      parking: 1,
      parkingLocation: "primer piso",
      commonZones: JSON.stringify([{"name":"escaleras"},{"name":"pasillo"},{"name":"terraza"}]),
      admins: { connect: [{ id: admin.id }] },
      units: { create: units },
  }

  const existing = await prisma.property.findUnique({ where: { id: PROPERTY_ID } })
  if (existing) {
    await prisma.unit.deleteMany({ where: { propertyId: PROPERTY_ID } })
    await prisma.property.update({ where: { id: PROPERTY_ID }, data })
    console.log('✅ rincon actualizada (' + units.length + ' unidades).')
    return
  }
  await prisma.property.create({ data: { id: PROPERTY_ID, ...data } })
  console.log('✅ rincon creada (' + units.length + ' unidades).')
}

if (process.argv[1]?.includes('seed-casa-rincon')) {
  seedCasaRincon()
    .catch((e) => { console.error(e); process.exit(1) })
    .finally(async () => { await prisma.$disconnect() })
}
