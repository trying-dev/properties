import { existsSync } from 'node:fs'
import { join } from 'node:path'

import bcrypt from 'bcryptjs'
import {
  AdminLevel,
  ContractStatus,
  DocumentType,
  Profile,
  Gender,
  MaritalStatus,
  NotificationSenderRole,
  NotificationType,
  PaymentMethod,
  PaymentStatus,
  PaymentType,
  PropertyStatus,
  PropertyType,
  UnitStatus,
} from '../../src/generated/prisma/client'
import { credentialAccount } from '+/lib/credentials'
import { prisma } from '+/lib/prisma'
import { testMode } from '+/lib/testMode'

type AdditionalResidentSeed = {
  id: string
  name: string
  lastName: string
  email: string
  documentNumber: string
  birthDate: Date
  phone?: string
  profession?: string
}

/**
 * Limpia TODA la base, en el orden correcto.
 */
const resetDatabase = async (): Promise<void> => {
  console.log('🧹 Limpiando base de datos...')

  await prisma.payment.deleteMany({})
  await prisma.notification.deleteMany({})
  await prisma.contractDocument.deleteMany({})
  await prisma.contract.deleteMany({})
  await prisma.reference.deleteMany({})
  await prisma.tenant.deleteMany({})
  await prisma.unit.deleteMany({})
  await prisma.property.deleteMany({})
  await prisma.admin.deleteMany({})
  await prisma.user.deleteMany({})

  console.log('✅ Base de datos limpia')
}

/**
 * Crea los administradores iniciales.
 */
const createAdmins = async (hashedPassword: string) => {
  console.log('👥 Creando administradores...')

  const admin1 = await prisma.admin.create({
    data: {
      adminLevel: AdminLevel.SUPER_ADMIN,
      user: {
        create: {
          email: 'admin1@propiedades.com',
          ...credentialAccount(hashedPassword),
          phone: '+57 300 111 1111',
          name: 'Carlos',
          lastName: 'Administrador',
          birthDate: new Date('1985-03-15'),
          documentType: DocumentType.CC,
          documentNumber: '12345678',
          gender: Gender.MALE,
          maritalStatus: MaritalStatus.MARRIED,
          address: 'Calle 100 #15-20',
          city: 'Bogotá',
          state: 'Cundinamarca',
          country: 'Colombia',
          profession: 'Administrador de Propiedades',
          monthlyIncome: 12_000_000,
        },
      },
    },
    include: { user: true },
  })

  const admin2 = await prisma.admin.create({
    data: {
      adminLevel: AdminLevel.MANAGER,
      createdBy: { connect: { id: admin1.id } },
      user: {
        create: {
          email: 'admin2@propiedades.com',
          ...credentialAccount(hashedPassword),
          phone: '+57 300 222 2222',
          name: 'María',
          lastName: 'Supervisora',
          birthDate: new Date('1990-07-22'),
          documentType: DocumentType.CC,
          documentNumber: '23456789',
          gender: Gender.FEMALE,
          maritalStatus: MaritalStatus.SINGLE,
          address: 'Carrera 7 #45-30',
          city: 'Bogotá',
          state: 'Cundinamarca',
          country: 'Colombia',
          profession: 'Supervisora de Mantenimiento',
          monthlyIncome: 7_000_000,
        },
      },
    },
    include: { user: true },
  })

  const admin3 = await prisma.admin.create({
    data: {
      adminLevel: AdminLevel.STANDARD,
      createdBy: { connect: { id: admin1.id } },
      user: {
        create: {
          email: 'admin3@propiedades.com',
          ...credentialAccount(hashedPassword),
          phone: '+57 300 333 3333',
          name: 'Luis',
          lastName: 'Gerente',
          birthDate: new Date('1982-11-08'),
          documentType: DocumentType.CC,
          documentNumber: '34567890',
          gender: Gender.MALE,
          maritalStatus: MaritalStatus.DIVORCED,
          address: 'Avenida 68 #25-10',
          city: 'Bogotá',
          state: 'Cundinamarca',
          country: 'Colombia',
          profession: 'Gerente General',
          monthlyIncome: 9_000_000,
        },
      },
    },
    include: { user: true },
  })

  const admin4 = await prisma.admin.create({
    data: {
      adminLevel: AdminLevel.LIMITED,
      createdBy: { connect: { id: admin3.id } },
      user: {
        create: {
          email: 'portero@propiedades.com',
          ...credentialAccount(hashedPassword),
          phone: '+57 300 888 8888',
          name: 'Roberto',
          lastName: 'Portero',
          birthDate: new Date('1970-01-15'),
          documentType: DocumentType.CC,
          documentNumber: '78901234',
          gender: Gender.MALE,
          maritalStatus: MaritalStatus.WIDOWED,
          address: 'Calle 50 #30-20',
          city: 'Bogotá',
          state: 'Cundinamarca',
          country: 'Colombia',
          profession: 'Vigilante',
          monthlyIncome: 3_000_000,
        },
      },
    },
    include: { user: true },
  })

  console.log(`✅ Administradores creados:`)
  console.log(`   - ${admin1.user.name}: ${AdminLevel.SUPER_ADMIN}`)
  console.log(`   - ${admin2.user.name}: ${AdminLevel.MANAGER}`)
  console.log(`   - ${admin3.user.name}: ${AdminLevel.STANDARD}`)
  console.log(`   - ${admin4.user.name}: ${AdminLevel.LIMITED}`)

  return { admin1, admin2, admin3, admin4 }
}

/**
 * Crea los inquilinos (tenants) con sus usuarios y referencias.
 */
const createTenants = async (hashedPassword: string) => {
  console.log('🏠 Creando inquilinos...')

  const tenant1 = await prisma.tenant.create({
    data: {
      emergencyContact: 'María Comerciante',
      emergencyContactPhone: '+57 300 999 9999',
      profile: Profile.ENTREPRENEUR,
      monthlyIncome: 5_000_000,
      user: {
        create: {
          email: 'comerciante1@gmail.com',
          ...credentialAccount(hashedPassword),
          phone: '+57 300 444 4444',
          name: 'Ana',
          lastName: 'Comerciante',
          birthDate: new Date('1988-05-20'),
          documentType: DocumentType.CC,
          documentNumber: '45678901',
          gender: Gender.FEMALE,
          maritalStatus: MaritalStatus.MARRIED,
          address: 'Calle 80 #12-34',
          city: 'Bogotá',
          state: 'Cundinamarca',
          country: 'Colombia',
          profession: 'Comerciante',
          monthlyIncome: 5_000_000,
        },
      },
      references: {
        create: [
          {
            name: 'José Comerciante',
            phone: '+57 300 101 1010',
            relationship: 'Hermano',
          },
          {
            name: 'Banco Popular',
            phone: '+57 1 123 4567',
            relationship: 'Referencia bancaria',
          },
        ],
      },
    },
    include: { user: true, references: true },
  })

  const tenant2 = await prisma.tenant.create({
    data: {
      emergencyContact: 'Sandra Empresaria',
      emergencyContactPhone: '+57 300 888 8888',
      profile: Profile.ENTREPRENEUR,
      monthlyIncome: 8_000_000,
      user: {
        create: {
          email: 'comerciante2@gmail.com',
          ...credentialAccount(hashedPassword),
          phone: '+57 300 555 5555',
          name: 'Pedro',
          lastName: 'Empresario',
          birthDate: new Date('1975-12-10'),
          documentType: DocumentType.CC,
          documentNumber: '56789012',
          gender: Gender.MALE,
          maritalStatus: MaritalStatus.MARRIED,
          address: 'Avenida 19 #67-89',
          city: 'Bogotá',
          state: 'Cundinamarca',
          country: 'Colombia',
          profession: 'Empresario',
          monthlyIncome: 8_000_000,
        },
      },
      references: {
        create: [
          {
            name: 'Cámara de Comercio',
            phone: '+57 1 555 0000',
            relationship: 'Referencia comercial',
          },
        ],
      },
    },
    include: { user: true, references: true },
  })

  const tenant3 = await prisma.tenant.create({
    data: {
      emergencyContact: 'Roberto Profesional',
      emergencyContactPhone: '+57 300 777 7777',
      profile: Profile.EMPLOYED,
      monthlyIncome: 4_000_000,
      user: {
        create: {
          email: 'residente1@gmail.com',
          ...credentialAccount(hashedPassword),
          phone: '+57 300 666 6666',
          name: 'Laura',
          lastName: 'Hernandez',
          birthDate: new Date('1992-09-14'),
          documentType: DocumentType.CC,
          documentNumber: '67890123',
          gender: Gender.FEMALE,
          maritalStatus: MaritalStatus.SINGLE,
          address: 'Calle 127 #45-67',
          city: 'Bogotá',
          state: 'Cundinamarca',
          country: 'Colombia',
          profession: 'Ingeniera',
          monthlyIncome: 4_000_000,
        },
      },
      references: {
        create: [
          {
            name: 'TechCorp S.A.S',
            phone: '+57 1 234 5678',
            relationship: 'Empleador',
          },
        ],
      },
    },
    include: { user: true, references: true },
  })

  const tenant4 = await prisma.tenant.create({
    data: {
      emergencyContact: 'Sarah Smith',
      emergencyContactPhone: '+1 555 123 4567',
      profile: Profile.FOREIGN,
      monthlyIncome: 6_000_000,
      user: {
        create: {
          email: 'extranjero1@gmail.com',
          ...credentialAccount(hashedPassword),
          phone: '+57 300 777 7777',
          name: 'John',
          lastName: 'Smith',
          birthDate: new Date('1986-04-25'),
          documentType: DocumentType.PASSPORT,
          documentNumber: 'US1234567',
          gender: Gender.MALE,
          maritalStatus: MaritalStatus.COMMON_LAW,
          address: 'Calle 93 #14-20',
          city: 'Bogotá',
          state: 'Cundinamarca',
          country: 'Estados Unidos',
          profession: 'Consultor Internacional',
          monthlyIncome: 6_000_000,
        },
      },
      references: {
        create: [
          {
            name: 'Global Consulting Inc',
            phone: '+1 555 987 6543',
            relationship: 'Empleador',
          },
        ],
      },
    },
    include: { user: true, references: true },
  })

  console.log(`✅ Inquilinos creados:`)
  console.log(`   - ${tenant1.user.name} ${tenant1.user.lastName} (${tenant1.references.length} referencias)`)
  console.log(`   - ${tenant2.user.name} ${tenant2.user.lastName} (${tenant2.references.length} referencias)`)
  console.log(`   - ${tenant3.user.name} ${tenant3.user.lastName} (${tenant3.references.length} referencias)`)
  console.log(`   - ${tenant4.user.name} ${tenant4.user.lastName} (${tenant4.references.length} referencias)`)

  return { tenant1, tenant2, tenant3, tenant4 }
}

/**
 * Crea la propiedad principal y sus unidades.
 */
const createPropertyAndUnits = async (adminId: string) => {
  console.log('🏢 Creando propiedad...')

  const commonZones = [
    {
      name: 'Escaleras',
      description: 'Escaleras principales - Acceso a segundo piso',
      available: true,
      adminId,
    },
    {
      name: 'Entrada',
      description: 'Área frontal - Entrada principal y recepción',
      available: true,
      openingTime: '06:00',
      closingTime: '22:00',
      adminId,
    },
  ]

  const property = await prisma.property.create({
    data: {
      admins: { connect: [{ id: adminId }] },
      name: 'Edificio Plaza Central',
      images: JSON.stringify(['https://picsum.photos/id/42/800/600', 'https://picsum.photos/id/49/800/600', 'https://picsum.photos/id/57/800/600']),
      description: 'Edificio mixto de 2 pisos con locales comerciales y apartamentos',
      street: 'Carrera 92',
      number: '147-50',
      city: 'Bogotá',
      neighborhood: 'Suba',
      state: 'Cundinamarca',
      postalCode: '111111',
      country: 'Colombia',
      gpsCoordinates: '4.7409,-74.0705',
      propertyType: PropertyType.BUILDING,
      status: PropertyStatus.ACTIVE,
      totalLandArea: 200.0,
      builtArea: 360.0,
      floors: 2,
      age: 5,
      parking: 4,
      parkingLocation: 'Parte trasera del edificio',
      commonZones: JSON.stringify(commonZones),
    },
  })

  const local1 = await prisma.unit.create({
    data: {
      property: { connect: { id: property.id } },
      unitNumber: '101',
      floor: 1,
      area: 45.5,
      bedrooms: 0,
      bathrooms: 1,
      furnished: false,
      balcony: false,
      parking: false,
      storage: false,
      petFriendly: false,
      smokingAllowed: false,
      internet: false,
      cableTV: false,
      waterIncluded: true,
      gasIncluded: true,
      status: UnitStatus.OCCUPIED,
      baseRent: 2_500_000,
      deposit: 7_500_000,
      description: 'Local comercial de 45 m² con excelente ubicación y vitrina.',
      images: JSON.stringify([
        'https://picsum.photos/id/10/800/600',
        'https://picsum.photos/id/13/800/600',
        'https://picsum.photos/id/17/800/600',
        'https://picsum.photos/id/18/800/600',
        'https://picsum.photos/id/19/800/600',
      ]),
      highlights: JSON.stringify({
        title: `Vive en ${property.name}`,
        bullets: [
          { label: 'Ubicación', text: 'Local con vitrina en zona comercial concurrida.' },
          { label: 'Comodidad', text: 'Servicios incluidos de agua y gas.' },
          { label: 'Conectividad', text: 'Acceso rápido a transporte y comercio.' },
        ],
        footnote: 'Ideal para negocios que buscan visibilidad inmediata.',
      }),
      lastInspectionDate: new Date('2024-01-01'),
    },
  })

  const local2 = await prisma.unit.create({
    data: {
      property: { connect: { id: property.id } },
      unitNumber: '102',
      floor: 1,
      area: 60.0,
      bedrooms: 0,
      bathrooms: 1,
      baseRent: 3_000_000,
      deposit: 9_000_000,
      furnished: false,
      waterIncluded: true,
      gasIncluded: true,
      status: UnitStatus.OCCUPIED,
      description: 'Local para oficina de 60 m². Baño privado y entrada independiente.',
      images: JSON.stringify([
        'https://picsum.photos/id/20/800/600',
        'https://picsum.photos/id/27/800/600',
        'https://picsum.photos/id/28/800/600',
        'https://picsum.photos/id/30/800/600',
        'https://picsum.photos/id/42/800/600',
      ]),
      highlights: JSON.stringify({
        title: `Oficina en ${property.name}`,
        bullets: [
          { label: 'Privacidad', text: 'Baño privado y entrada independiente.' },
          { label: 'Servicios', text: 'Agua y gas incluidos, ideal para oficina.' },
          { label: 'Ubicación', text: 'Zona con alto flujo y fácil acceso.' },
        ],
        footnote: 'Espacio listo para operaciones inmediatas.',
      }),
      lastInspectionDate: new Date('2024-01-10'),
    },
  })

  const apartamento1 = await prisma.unit.create({
    data: {
      property: { connect: { id: property.id } },
      unitNumber: '201',
      floor: 2,
      area: 70.0,
      bedrooms: 2,
      bathrooms: 1.5,
      furnished: false,
      petFriendly: true,
      internet: true,
      cableTV: true,
      balcony: true,
      baseRent: 1_800_000,
      deposit: 3_600_000,
      status: UnitStatus.OCCUPIED,
      description: 'Apartamento amplio con 2 habitaciones, vista al parque.',
      images: JSON.stringify([
        'https://picsum.photos/id/49/800/600',
        'https://picsum.photos/id/57/800/600',
        'https://picsum.photos/id/78/800/600',
        'https://picsum.photos/id/121/800/600',
        'https://picsum.photos/id/122/800/600',
      ]),
      highlights: JSON.stringify({
        title: `Vive cómodo en ${property.name}`,
        bullets: [
          { label: 'Alojamiento cómodo', text: 'Espacios con buena luz y WiFi incluido.' },
          { label: 'Comodidades prácticas', text: 'Check-in flexible, parqueadero y conectividad.' },
          { label: 'Estilo de vida', text: 'Unidad de segundo piso con balcón y vista al parque.' },
          { label: 'Ubicación', text: 'Cerca de servicios y transporte público.' },
        ],
        footnote: 'Residentes destacan la ubicación y la comodidad diaria.',
      }),
      lastInspectionDate: new Date('2024-03-01'),
    },
  })

  const apartamento2 = await prisma.unit.create({
    data: {
      property: { connect: { id: property.id } },
      unitNumber: '202',
      floor: 2,
      area: 75.0,
      bedrooms: 2,
      bathrooms: 2,
      furnished: true,
      petFriendly: true,
      internet: true,
      cableTV: true,
      balcony: true,
      baseRent: 2_200_000,
      deposit: 4_400_000,
      status: UnitStatus.OCCUPIED,
      description: 'Apartamento totalmente amoblado. Vista panorámica.',
      images: JSON.stringify([
        'https://picsum.photos/id/142/800/600',
        'https://picsum.photos/id/193/800/600',
        'https://picsum.photos/id/214/800/600',
        'https://picsum.photos/id/232/800/600',
        'https://picsum.photos/id/249/800/600',
      ]),
      highlights: JSON.stringify({
        title: `Vive cómodo en ${property.name}`,
        bullets: [
          { label: 'Alojamiento cómodo', text: 'Amoblado y listo para mudanza inmediata.' },
          { label: 'Comodidades prácticas', text: 'Parqueadero, conectividad y servicios incluidos.' },
          { label: 'Estilo de vida', text: 'Unidad de segundo piso con balcón y vista panorámica.' },
          { label: 'Ubicación', text: 'Cerca de comercio, servicios y transporte.' },
        ],
        footnote: 'Residentes destacan la luz natural y la ubicación.',
      }),
      lastInspectionDate: new Date('2024-03-15'),
    },
  })

  console.log(`✅ Propiedad creada: ${property.name}`)
  console.log(`   - 4 unidades creadas`)
  console.log(`   - 2 zonas comunes creadas (JSON)`)

  return { property, local1, local2, apartamento1, apartamento2 }
}

/**
 * Crea propiedades adicionales para pruebas de disponibilidad (unidades VACANT).
 */
const createExtraProperties = async (adminId: string) => {
  const extras = [
    {
      id: 'extra-prop-1',
      name: 'Residencial Norte',
      city: 'Bogotá',
      neighborhood: 'Cedritos',
      floors: 2,
      propertyType: PropertyType.BUILDING,
      units: [
        {
          unitNumber: '101',
          floor: 1,
          area: 55,
          bedrooms: 1,
          bathrooms: 1,
          furnished: false,
          petFriendly: true,
          status: UnitStatus.VACANT,
          baseRent: 1_400_000,
          deposit: 1_400_000,
          description: 'Apto 1H/1B cerca a comercio y parques',
          images: JSON.stringify([
            'https://picsum.photos/id/257/800/600',
            'https://picsum.photos/id/265/800/600',
            'https://picsum.photos/id/288/800/600',
            'https://picsum.photos/id/299/800/600',
            'https://picsum.photos/id/10/800/600',
          ]),
          highlights: JSON.stringify({
            title: 'Vive cómodo en Residencial Norte',
            bullets: [
              { label: 'Ubicación', text: 'Zona Cedritos, cerca de comercio y parques.' },
              { label: 'Conectividad', text: 'WiFi incluido y servicios básicos listos.' },
              { label: 'Mascotas', text: 'Pet friendly con áreas cercanas para pasear.' },
            ],
            footnote: 'Ideal para quienes buscan tranquilidad y cercanía a todo.',
          }),
        },
        {
          unitNumber: '201',
          floor: 2,
          area: 65,
          bedrooms: 2,
          bathrooms: 1,
          furnished: true,
          petFriendly: false,
          balcony: true,
          status: UnitStatus.VACANT,
          baseRent: 1_800_000,
          deposit: 1_800_000,
          description: 'Apto 2H/1B amoblado, listo para mudarse',
          images: JSON.stringify([
            'https://picsum.photos/id/13/800/600',
            'https://picsum.photos/id/17/800/600',
            'https://picsum.photos/id/18/800/600',
            'https://picsum.photos/id/19/800/600',
            'https://picsum.photos/id/20/800/600',
          ]),
          highlights: JSON.stringify({
            title: 'Apto amoblado con balcón en Residencial Norte',
            bullets: [
              { label: 'Alojamiento cómodo', text: 'Amoblado y listo para habitar de inmediato.' },
              { label: 'Balcón', text: 'Unidad de segundo piso con balcón y buena luz.' },
              { label: 'Servicios', text: 'Conectividad y servicios preparados para estancias medias o largas.' },
            ],
            footnote: 'Perfecto para quienes buscan mudanza sin complicaciones.',
          }),
        },
      ],
    },
    {
      id: 'extra-prop-2',
      name: 'Conjunto Sur',
      city: 'Medellín',
      neighborhood: 'El Poblado',
      floors: 2,
      propertyType: PropertyType.BUILDING,
      units: [
        {
          unitNumber: '101',
          floor: 1,
          area: 60,
          bedrooms: 2,
          bathrooms: 1,
          furnished: false,
          petFriendly: true,
          status: UnitStatus.VACANT,
          baseRent: 2_000_000,
          deposit: 2_000_000,
          description: 'Apto 2H/1B con balcón y vista',
          images: JSON.stringify([
            'https://picsum.photos/id/27/800/600',
            'https://picsum.photos/id/28/800/600',
            'https://picsum.photos/id/30/800/600',
            'https://picsum.photos/id/42/800/600',
            'https://picsum.photos/id/49/800/600',
          ]),
          highlights: JSON.stringify({
            title: 'Apto familiar en Conjunto Sur',
            bullets: [
              { label: 'Mascotas', text: 'Pet friendly y listo para familias con mascotas.' },
              { label: 'Ubicación', text: 'El Poblado, cerca de comercio y transporte.' },
              { label: 'Confort', text: 'Espacios amplios y balcón para ventilación natural.' },
            ],
            footnote: 'Pensado para familias que buscan comodidad diaria.',
          }),
        },
        {
          unitNumber: '201',
          floor: 2,
          area: 75,
          bedrooms: 3,
          bathrooms: 2,
          furnished: false,
          petFriendly: false,
          balcony: true,
          status: UnitStatus.VACANT,
          baseRent: 2_600_000,
          deposit: 2_600_000,
          description: 'Apto 3H/2B amplio, ideal familias',
          images: JSON.stringify([
            'https://picsum.photos/id/57/800/600',
            'https://picsum.photos/id/78/800/600',
            'https://picsum.photos/id/121/800/600',
            'https://picsum.photos/id/122/800/600',
            'https://picsum.photos/id/142/800/600',
          ]),
          highlights: JSON.stringify({
            title: 'Apto 3H con balcón en Conjunto Sur',
            bullets: [
              { label: 'Espacio', text: 'Tres habitaciones y dos baños para mayor comodidad.' },
              { label: 'Balcón', text: 'Unidad de segundo piso con balcón y buena vista.' },
              { label: 'Ubicación', text: 'Cerca de restaurantes, comercio y movilidad.' },
            ],
            footnote: 'Ideal para familias que buscan amplitud y cercanía a todo.',
          }),
        },
      ],
    },
  ]

  for (const extra of extras) {
    const property = await prisma.property.upsert({
      where: { id: extra.id },
      update: {
        name: extra.name,
        city: extra.city,
        neighborhood: extra.neighborhood,
        age: 1,
        floors: extra.floors,
      },
      create: {
        id: extra.id,
        admins: { connect: [{ id: adminId }] },
        name: extra.name,
        images: JSON.stringify(['https://picsum.photos/id/78/800/600', 'https://picsum.photos/id/121/800/600', 'https://picsum.photos/id/142/800/600']),
        description: 'Propiedad demo para unidades disponibles',
        street: 'Demo St',
        number: '123',
        city: extra.city,
        neighborhood: extra.neighborhood,
        state: 'Cundinamarca',
        postalCode: '00000',
        country: 'Colombia',
        gpsCoordinates: '0,0',
        propertyType: extra.propertyType,
        status: PropertyStatus.ACTIVE,
        builtArea: 120,
        totalLandArea: 200,
        floors: extra.floors,
        age: 1,
        units: { create: extra.units },
      },
      include: { units: true },
    })

    console.log(`✅ Propiedad demo creada: ${property.name} (${property.units.length} unidades)`)
  }
}

/**
 * Crea los contratos, incluyendo residentes adicionales para un contrato.
 */
const createContracts = async (params: {
  admins: ReturnType<typeof createAdmins> extends Promise<infer R> ? R : never
  tenants: ReturnType<typeof createTenants> extends Promise<infer R> ? R : never
  units: ReturnType<typeof createPropertyAndUnits> extends Promise<infer R> ? R : never
  hashedPassword: string
}) => {
  const { admin1, admin2, admin3 } = params.admins
  const { tenant1, tenant2, tenant3, tenant4 } = params.tenants
  const { local1, local2, apartamento1, apartamento2 } = params.units
  const { hashedPassword } = params

  console.log('📄 Creando contratos...')

  const contract1 = await prisma.contract.create({
    data: {
      unit: { connect: { id: local1.id } },
      tenant: { connect: { id: tenant1.id } },
      adminId: admin1.id,
      rent: 2_500_000,
      deposit: 7_500_000,
      securityDeposit: 2_500_000,
      lateFeePenalty: 5.0,
      gracePeriodDays: 3,
      autoRenewal: true,
      renewalPeriod: 12,
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-12-31'),
      terms: 'El arrendatario se compromete a mantener el local en buen estado y a pagar puntualmente el arriendo cada mes.',
      status: ContractStatus.ACTIVE,
      notes: 'Local comercial para tienda de ropa. Incluye vitrina frontal.',
      signedAt: new Date('2023-12-15'),
    },
  })

  const contract2 = await prisma.contract.create({
    data: {
      unit: { connect: { id: local2.id } },
      tenant: { connect: { id: tenant2.id } },
      adminId: admin2.id,
      rent: 3_000_000,
      deposit: 9_000_000,
      securityDeposit: 3_000_000,
      lateFeePenalty: 4.0,
      gracePeriodDays: 5,
      autoRenewal: false,
      startDate: new Date('2024-02-01'),
      endDate: new Date('2025-01-31'),
      terms: 'El arrendador no se hace responsable por servicios no incluidos en el contrato.',
      status: ContractStatus.ACTIVE,
      notes: 'Local comercial para oficina de servicios. Incluye baño privado.',
      signedAt: new Date('2024-01-20'),
    },
  })

  const additionalResidentsTenant1: AdditionalResidentSeed[] = [
    {
      id: 'user_carlos',
      name: 'Carlos',
      lastName: 'Perez',
      email: 'carlos.comerciante@gmail.com',
      phone: '+57 300 555 5555',
      documentNumber: '45678902',
      birthDate: new Date('1985-05-15'),
      profession: 'Ingeniero',
    },
    {
      id: 'user_sofia',
      name: 'Sofia',
      lastName: 'Hernandez',
      email: 'sofia.comerciante@gmail.com',
      documentNumber: '45678903',
      birthDate: new Date('2010-08-20'),
    },
    {
      id: 'user_maria',
      name: 'Maria',
      lastName: 'Hernandez',
      email: 'maria.rodriguez@gmail.com',
      phone: '+57 300 666 6666',
      documentNumber: '45678904',
      birthDate: new Date('1992-03-10'),
      profession: 'Diseñadora',
    },
  ]

  const contract3 = await prisma.contract.create({
    data: {
      unit: { connect: { id: apartamento1.id } },
      tenant: { connect: { id: tenant3.id } },
      additionalResidents: {
        create: additionalResidentsTenant1.map((resident) => ({
          name: resident.name,
          lastName: resident.lastName,
          email: resident.email,
          ...credentialAccount(hashedPassword),
          phone: resident.phone,
          documentNumber: resident.documentNumber,
          birthDate: resident.birthDate,
          profession: resident.profession,
          documentType: DocumentType.CC,
          gender: Gender.OTHER,
          maritalStatus: MaritalStatus.SINGLE,
        })),
      },
      adminId: admin1.id,
      rent: 1_800_000,
      deposit: 3_600_000,
      securityDeposit: 1_800_000,
      lateFeePenalty: 3.5,
      gracePeriodDays: 4,
      autoRenewal: true,
      renewalPeriod: 12,
      startDate: new Date('2024-03-01'),
      endDate: new Date('2025-02-28'),
      terms: 'El arrendatario acepta pagar puntualmente cada mes y mantener el inmueble en óptimas condiciones.',
      status: ContractStatus.ACTIVE,
      notes: 'Apartamento de 2 habitaciones. Incluye servicios básicos.',
      signedAt: new Date('2024-02-25'),
    },
  })

  const contract4 = await prisma.contract.create({
    data: {
      unit: { connect: { id: apartamento2.id } },
      tenant: { connect: { id: tenant4.id } },
      adminId: admin3.id,
      rent: 2_200_000,
      deposit: 4_400_000,
      securityDeposit: 2_200_000,
      lateFeePenalty: 5.0,
      gracePeriodDays: 3,
      autoRenewal: false,
      startDate: new Date('2024-04-01'),
      endDate: new Date('2025-03-31'),
      terms: 'No se permiten mascotas sin autorización previa. El arrendamiento incluye muebles pero no parqueadero.',
      status: ContractStatus.ACTIVE,
      notes: 'Apartamento amoblado de 2 habitaciones. Vista panorámica.',
      signedAt: new Date('2024-03-25'),
    },
  })

  console.log(`✅ Contratos creados:`)
  console.log(`   - Local 1: ${tenant1.user.name} - $${contract1.rent.toLocaleString()}`)
  console.log(`   - Local 2: ${tenant2.user.name} - $${contract2.rent.toLocaleString()}`)
  console.log(`   - Apartamento 1: ${tenant3.user.name} - $${contract3.rent.toLocaleString()}`)
  console.log(`   - Apartamento 2: ${tenant4.user.name} - $${contract4.rent.toLocaleString()}`)

  return { contract1, contract2, contract3, contract4 }
}

/**
 * Asigna administradores a los contratos (relación N:M).
 */
const assignAdminsToContracts = async (params: {
  admins: ReturnType<typeof createAdmins> extends Promise<infer R> ? R : never
  contracts: ReturnType<typeof createContracts> extends Promise<infer R> ? R : never
}) => {
  console.log('🔗 Asignando administradores a contratos...')

  const { admin1, admin2, admin3 } = params.admins
  const { contract1, contract2, contract3, contract4 } = params.contracts

  await prisma.contract.update({
    where: { id: contract1.id },
    data: {
      admins: {
        connect: [{ id: admin1.id }, { id: admin3.id }],
      },
    },
  })

  await prisma.contract.update({
    where: { id: contract2.id },
    data: {
      admins: {
        connect: [{ id: admin2.id }, { id: admin3.id }],
      },
    },
  })

  await prisma.contract.update({
    where: { id: contract3.id },
    data: {
      admins: {
        connect: [{ id: admin1.id }, { id: admin2.id }],
      },
    },
  })

  await prisma.contract.update({
    where: { id: contract4.id },
    data: {
      admins: {
        connect: [{ id: admin2.id }, { id: admin3.id }],
      },
    },
  })

  console.log('✅ Administradores asignados a contratos')
}

/**
 * Crea el historial de pagos.
 */
const createPayments = async (contracts: {
  contract1: { id: string; rent: number }
  contract2: { id: string; rent: number }
  contract3: { id: string; rent: number }
  contract4: { id: string; rent: number }
}) => {
  console.log('💰 Creando historial de pagos...')

  const { contract1, contract2, contract3, contract4 } = contracts

  await prisma.payment.create({
    data: {
      contractId: contract1.id,
      amount: 2_500_000,
      dueDate: new Date('2024-05-01'),
      paidDate: new Date('2024-05-01'),
      paymentType: PaymentType.CANON,
      status: PaymentStatus.PAID,
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      transactionId: 'TRX-001-2024',
      receiptNumber: 'REC-001',
    },
  })

  await prisma.payment.create({
    data: {
      contractId: contract1.id,
      amount: 2_500_000,
      dueDate: new Date('2024-06-01'),
      paidDate: new Date('2024-06-03'),
      paymentType: PaymentType.RENT,
      status: PaymentStatus.PAID,
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      transactionId: 'TRX-002-2024',
      receiptNumber: 'REC-002',
      lateFeeAmount: 0,
      lateFeeApplied: false,
    },
  })

  await prisma.payment.create({
    data: {
      contractId: contract1.id,
      amount: 2_500_000,
      dueDate: new Date('2024-07-01'),
      paymentType: PaymentType.RENT,
      status: PaymentStatus.OVERDUE,
      notes: 'Pago vencido - Se aplicará recargo según contrato',
    },
  })

  await prisma.payment.create({
    data: {
      contractId: contract2.id,
      amount: 3_000_000,
      dueDate: new Date('2024-06-01'),
      paidDate: new Date('2024-05-30'),
      paymentType: PaymentType.CANON,
      status: PaymentStatus.PAID,
      paymentMethod: PaymentMethod.CHECK,
      receiptNumber: 'REC-003',
    },
  })

  await prisma.payment.create({
    data: {
      contractId: contract2.id,
      amount: 3_000_000,
      dueDate: new Date('2024-07-01'),
      paymentType: PaymentType.RENT,
      status: PaymentStatus.PENDING,
    },
  })

  await prisma.payment.create({
    data: {
      contractId: contract3.id,
      amount: 1_800_000,
      dueDate: new Date('2024-06-01'),
      paidDate: new Date('2024-06-01'),
      paymentType: PaymentType.CANON,
      status: PaymentStatus.PAID,
      paymentMethod: PaymentMethod.DIGITAL_WALLET,
      transactionId: 'PSE-123456',
      receiptNumber: 'REC-004',
    },
  })

  await prisma.payment.create({
    data: {
      contractId: contract4.id,
      amount: 2_200_000,
      dueDate: new Date('2024-06-01'),
      paidDate: new Date('2024-06-02'),
      paymentType: PaymentType.CANON,
      status: PaymentStatus.PAID,
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      transactionId: 'TRX-005-2024',
      receiptNumber: 'REC-005',
    },
  })

  console.log('✅ Historial de pagos creado (7 pagos)')
}

/**
 * Crea notificaciones de ejemplo.
 */
const createNotifications = async (params: {
  admins: ReturnType<typeof createAdmins> extends Promise<infer R> ? R : never
  tenants: ReturnType<typeof createTenants> extends Promise<infer R> ? R : never
}) => {
  console.log('🔔 Creando notificaciones...')

  const { admin1 } = params.admins
  const { tenant1, tenant2, tenant3 } = params.tenants

  const payments = await prisma.payment.findMany({
    include: {
      contract: {
        include: {
          admins: { select: { id: true } },
          unit: { include: { property: { select: { name: true } } } },
          tenant: { select: { id: true, user: { select: { name: true, lastName: true } } } },
        },
      },
    },
    orderBy: [{ dueDate: 'desc' }, { createdAt: 'desc' }],
  })

  const overduePayment = payments.find((payment) => payment.status === PaymentStatus.OVERDUE)
  const pendingPayment = payments.find((payment) => payment.status === PaymentStatus.PENDING)

  const formatDate = (value?: Date | null) =>
    value ? value.toLocaleDateString('es-CO', { dateStyle: 'long' }) : 'pronto'

  await prisma.notification.createMany({
    data: [
      {
        tenantId: tenant1.id,
        senderRole: NotificationSenderRole.SYSTEM,
        type: NotificationType.APPROVAL,
        title: 'Solicitud aprobada',
        body: 'Tu solicitud fue aprobada. El equipo de administración se pondrá en contacto contigo para los siguientes pasos.',
        link: '/dashboard/tenant/processes',
      },
      {
        tenantId: tenant2.id,
        senderRole: NotificationSenderRole.SYSTEM,
        type: NotificationType.REJECTION,
        title: 'Solicitud denegada',
        body: 'Tu solicitud fue denegada. Si necesitas más información, comunícate con la administración.',
        link: '/dashboard/tenant/processes',
      },
      {
        tenantId: tenant3.id,
        senderRole: NotificationSenderRole.SYSTEM,
        type: NotificationType.GENERAL,
        title: 'Actualización de mantenimiento',
        body: 'Programaremos una revisión de mantenimiento esta semana. Te avisaremos el día exacto.',
        link: '/dashboard/tenant/notifications',
      },
    ],
  })

  if (overduePayment?.contract?.tenantId) {
    await prisma.notification.create({
      data: {
        tenantId: overduePayment.contract.tenantId,
        senderRole: NotificationSenderRole.SYSTEM,
        type: NotificationType.PAYMENT_OVERDUE,
        title: 'Pago vencido',
        body: `Tu pago de arriendo venció el ${formatDate(overduePayment.dueDate)}. Por favor realiza el pago lo antes posible.`,
        link: `/dashboard/tenant/units?paymentId=${overduePayment.id}`,
        metadata: { paymentId: overduePayment.id },
      },
    })

    const adminTargets =
      overduePayment.contract.admins.length > 0 ? overduePayment.contract.admins.map((admin) => admin.id) : [admin1.id]

    for (const adminId of adminTargets) {
      await prisma.notification.create({
        data: {
          adminId,
          senderRole: NotificationSenderRole.SYSTEM,
          type: NotificationType.PAYMENT_OVERDUE,
          title: 'Pago vencido sin registrar',
          body: `Pago vencido del ${formatDate(overduePayment.dueDate)} en ${
            overduePayment.contract.unit?.property?.name ?? 'la propiedad'
          }.`,
          link: `/dashboard/admin/payments`,
          metadata: { paymentId: overduePayment.id },
        },
      })
    }
  }

  if (pendingPayment?.contract?.tenantId) {
    await prisma.notification.create({
      data: {
        tenantId: pendingPayment.contract.tenantId,
        senderRole: NotificationSenderRole.SYSTEM,
        type: NotificationType.REMINDER,
        title: 'Recordatorio de pago',
        body: `Recuerda que tu pago vence el ${formatDate(pendingPayment.dueDate)}.`,
        link: `/dashboard/tenant/units?paymentId=${pendingPayment.id}`,
        metadata: { paymentId: pendingPayment.id },
      },
    })
  }

  console.log('✅ Notificaciones creadas')
}

/**
 * Muestra un resumen bonito del sistema.
 */
const printSummary = async (params: {
  property: {
    name: string
    propertyType: PropertyType
    neighborhood: string
    city: string
    floors: number
    builtArea: number
    status: PropertyStatus
  }
  contracts: {
    contract1: { rent: number; deposit: number }
    contract2: { rent: number; deposit: number }
    contract3: { rent: number; deposit: number }
    contract4: { rent: number; deposit: number }
  }
}) => {
  const { property, contracts } = params

  const totalRent = contracts.contract1.rent + contracts.contract2.rent + contracts.contract3.rent + contracts.contract4.rent

  const totalDeposits = contracts.contract1.deposit + contracts.contract2.deposit + contracts.contract3.deposit + contracts.contract4.deposit

  const userCount = await prisma.user.count()
  const adminCount = await prisma.admin.count()
  const tenantCount = await prisma.tenant.count()
  const contractCount = await prisma.contract.count()
  const paymentCount = await prisma.payment.count()
  const unitCount = await prisma.unit.count()

  console.log('\n📊 RESUMEN DEL SISTEMA CREADO:')
  console.log('═══════════════════════════════')
  console.log(`🏢 Propiedad: ${property.name}`)
  console.log(`   - Tipo: ${property.propertyType}`)
  console.log(`   - Ubicación: ${property.neighborhood}, ${property.city}`)
  console.log(`   - Estructura: ${property.floors} pisos, ${property.builtArea}m²`)
  console.log(`   - Estado: ${property.status}`)
  console.log('')
  console.log('👥 USUARIOS CREADOS:')
  console.log(`   - Total usuarios: ${userCount}`)
  console.log(`   - Administradores: ${adminCount}`)
  console.log(`     • ${AdminLevel.SUPER_ADMIN}: 1`)
  console.log(`     • ${AdminLevel.MANAGER}: 1`)
  console.log(`     • ${AdminLevel.STANDARD}: 1`)
  console.log(`     • ${AdminLevel.LIMITED}: 1`)
  console.log(`   - Inquilinos: ${tenantCount}`)
  console.log('')
  console.log('🏠 INFRAESTRUCTURA:')
  console.log(`   - Unidades: ${unitCount}`)
  console.log(`   - Zonas comunes: 2 (almacenadas en JSON)`)
  console.log(`   - Ocupación: 100% (${unitCount}/${unitCount} unidades)`)
  console.log('')
  console.log('📄 CONTRATOS Y FINANZAS:')
  console.log(`   - Contratos activos: ${contractCount}`)
  console.log(`   - Pagos registrados: ${paymentCount}`)
  console.log(`   - Ingresos mensuales: ${totalRent.toLocaleString()}`)
  console.log(`   - Total depósitos: ${totalDeposits.toLocaleString()}`)
  console.log('')
  console.log('📋 TIPOS DE DOCUMENTOS:')
  console.log(`   - Cédulas de Ciudadanía: 7`)
  console.log(`   - Pasaportes: 1`)
  console.log('')
  console.log('✅ ¡Sistema completamente funcional y coherente!')
  console.log('🎯 Puedes comenzar a probar todas las funcionalidades')
}

/**
 * Punto de entrada principal del seed.
 */
const main = async (): Promise<void> => {
  const dbUrl = process.env.DATABASE_URL ?? ''
  const isLocalSqlite = dbUrl.startsWith('file:')
  if (!isLocalSqlite && !testMode.allowSeedOnRemoteDatabase) {
    throw new Error(
      `⛔ Seed BLOQUEADO: DATABASE_URL no es sqlite local (${dbUrl.split('://')[0] || 'desconocido'}). ` +
        'El seed BORRA toda la base (resetDatabase). Para forzar contra prod: pnpm db:prod:seed (define TEST_MODE=yes)',
    )
  }

  console.log('🌱 Iniciando seed coherente...')
  if (!isLocalSqlite) console.warn('⚠️  Sembrando base NO local — se borrarán datos existentes.')

  const seedPassword = process.env.SEED_PASSWORD ?? 'password123'
  const hashedPassword = await bcrypt.hash(seedPassword, 10)

  await resetDatabase()
  const admins = await createAdmins(hashedPassword)
  const tenants = await createTenants(hashedPassword)
  const units = await createPropertyAndUnits(admins.admin1.id)
  await createExtraProperties(admins.admin1.id)
  if (existsSync(join(__dirname, 'first-cases', 'index.ts'))) {
    const firstCasesPath = './first-cases'
    const firstCasesModule = await import(firstCasesPath)
    if (typeof firstCasesModule.runFirstCasesSeeds === 'function') {
      await firstCasesModule.runFirstCasesSeeds()
    }
  }
  const contracts = await createContracts({ admins, tenants, units, hashedPassword })
  await assignAdminsToContracts({ admins, contracts })
  await createPayments(contracts)
  await createNotifications({ admins, tenants })
  await printSummary({ property: units.property, contracts })
}

main()
  .catch((e) => {
    console.error('💥 Error en el seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
