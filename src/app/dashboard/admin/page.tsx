'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, BellRing, BookOpenCheck, Building2, ClipboardCheck, CreditCard, FilePlus, FileText, FolderArchive, DoorOpen, Gauge, Gavel, Layers, LifeBuoy, MessageCircle, Receipt, ShieldAlert, ShieldCheck, UserCog, Users, Wallet, Wrench } from 'lucide-react'

import { getProperties } from '+/actions/property'
import { getPendingPaymentsCount } from '+/actions/payments'
import { getUnitsCount } from '+/actions/units'
import { getPendingApplicationsCount } from '+/actions/processes'
import { getOpenCasesCountAction } from '+/actions/cases'
import { getPendingAccessRequestsCountAction } from '+/actions/access'
import Header from '+/components/Header'

type MenuOption = {
  id: string
  title: string
  description: string
  icon: typeof Building2
  href: string
  badge: number | null
  hasBadge: boolean
}

export default function AdminDashboard() {
  const router = useRouter()
  const [propertiesCount, setPropertiesCount] = useState<number | null>(null)
  const [unitsCount, setUnitsCount] = useState<number | null>(null)
  const [pendingPaymentsCount, setPendingPaymentsCount] = useState<number | null>(null)
  const [pendingApplicationsCount, setPendingApplicationsCount] = useState<number | null>(null)
  const [openCasesCount, setOpenCasesCount] = useState<number | null>(null)
  const [pendingAccessCount, setPendingAccessCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    const load = async () => {
      const [properties, units, payments, applications, cases, access] = await Promise.allSettled([
        getProperties(),
        getUnitsCount(),
        getPendingPaymentsCount(),
        getPendingApplicationsCount(),
        getOpenCasesCountAction(),
        getPendingAccessRequestsCountAction(),
      ])
      if (!mounted) return
      if (properties.status === 'fulfilled') setPropertiesCount(properties.value.length)
      if (units.status === 'fulfilled') setUnitsCount(units.value)
      if (payments.status === 'fulfilled') setPendingPaymentsCount(payments.value)
      if (applications.status === 'fulfilled') setPendingApplicationsCount(applications.value)
      if (cases.status === 'fulfilled') setOpenCasesCount(cases.value)
      if (access.status === 'fulfilled') setPendingAccessCount(access.value)
      setLoading(false)
    }
    void load()
    return () => {
      mounted = false
    }
  }, [])

  const menuOptions: MenuOption[] = [
    {
      id: 'properties',
      icon: Building2,
      title: 'Propiedades',
      description: 'Gestiona el portafolio de inmuebles',
      href: '/dashboard/admin/properties',
      badge: propertiesCount,
      hasBadge: true,
    },
    {
      id: 'units',
      icon: Layers,
      title: 'Unidades',
      description: 'Revisa la disponibilidad de unidades',
      href: '/dashboard/admin/units',
      badge: unitsCount,
      hasBadge: true,
    },
    {
      id: 'applications',
      icon: FileText,
      title: 'Aplicaciones',
      description: 'Procesos y solicitudes activas',
      href: '/dashboard/admin/applications',
      badge: pendingApplicationsCount,
      hasBadge: true,
    },
    {
      id: 'new-process',
      icon: FilePlus,
      title: 'Nuevo proceso',
      description: 'Inicia una solicitud para un inquilino',
      href: '/dashboard/admin/nuevo-proceso',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'tenants',
      icon: Users,
      title: 'Inquilinos',
      description: 'Gestiona y consulta los inquilinos',
      href: '/dashboard/admin/gestion-de-inquilinos',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'payments',
      icon: CreditCard,
      title: 'Pagos',
      description: 'Confirma pagos manuales y revisa el historial',
      href: '/dashboard/admin/payments',
      badge: pendingPaymentsCount,
      hasBadge: true,
    },
    {
      id: 'alerts',
      icon: BellRing,
      title: 'Alertas',
      description: 'Vencimientos próximos: pólizas, seguridad, documentos, predial',
      href: '/dashboard/admin/alerts',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'arrears',
      icon: AlertTriangle,
      title: 'Cartera / mora',
      description: 'Cuotas vencidas e impagas por contrato',
      href: '/dashboard/admin/arrears',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'payouts',
      icon: Wallet,
      title: 'Liquidaciones',
      description: 'Genera y paga las liquidaciones mensuales a los dueños',
      href: '/dashboard/admin/payouts',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'inspections',
      icon: ClipboardCheck,
      title: 'Inspecciones',
      description: 'Diagnóstico del estado de las unidades (entrega, recepción)',
      href: '/dashboard/admin/inspections',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'maintenance',
      icon: Wrench,
      title: 'Mantenimiento',
      description: 'Correctivos, preventivos e incidentes por unidad',
      href: '/dashboard/admin/maintenance',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'invoices',
      icon: FileText,
      title: 'Facturas',
      description: 'Crear, emitir, anular y corregir con nota crédito',
      href: '/dashboard/admin/invoices',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'property-tax',
      icon: Receipt,
      title: 'Predial',
      description: 'Impuesto predial por propiedad; el pagado se descuenta de la liquidación',
      href: '/dashboard/admin/property-tax',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'insurance',
      icon: ShieldCheck,
      title: 'Pólizas',
      description: 'Seguros del inmueble y su vigencia',
      href: '/dashboard/admin/insurance',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'meters',
      icon: Gauge,
      title: 'Medidores',
      description: 'Medidores de servicios y lecturas de consumo',
      href: '/dashboard/admin/meters',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'security',
      icon: ShieldAlert,
      title: 'Seguridad',
      description: 'Extintores, cámaras, alarmas y su próxima recarga/servicio',
      href: '/dashboard/admin/security',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'manual',
      icon: BookOpenCheck,
      title: 'Manual de convivencia',
      description: 'Quién ha aceptado la versión vigente del manual',
      href: '/dashboard/admin/manual',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'cases',
      icon: LifeBuoy,
      title: 'PQRS y reportes',
      description: 'Casos de los inquilinos por atender',
      href: '/dashboard/admin/cases',
      badge: openCasesCount,
      hasBadge: true,
    },
    {
      id: 'access',
      icon: DoorOpen,
      title: 'Control de accesos',
      description: 'Autorizaciones, visitantes, paquetería y llaves',
      href: '/dashboard/admin/access',
      badge: pendingAccessCount,
      hasBadge: true,
    },
    {
      id: 'discipline',
      icon: Gavel,
      title: 'Régimen disciplinario',
      description: 'Notificación, descargos y decisión motivada',
      href: '/dashboard/admin/discipline',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'emergencies',
      icon: ShieldAlert,
      title: 'Emergencias',
      description: 'Simulacros y rutas de evacuación',
      href: '/dashboard/admin/emergencies',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'formats',
      icon: FileText,
      title: 'Formatos',
      description: 'Actas, reportes y radicados listos para imprimir',
      href: '/dashboard/admin/formats',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'documents',
      icon: FolderArchive,
      title: 'Documentación',
      description: 'Escrituras, certificados y documentos legales del inmueble',
      href: '/dashboard/admin/documents',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'administrators',
      icon: UserCog,
      title: 'Administradores',
      description: 'Gestiona tu equipo de administración',
      href: '/dashboard/admin/administrators',
      badge: null,
      hasBadge: false,
    },
    {
      id: 'notifications',
      icon: MessageCircle,
      title: 'Notificaciones',
      description: 'Alertas y comunicaciones del sistema',
      href: '/dashboard/admin/notifications',
      badge: null,
      hasBadge: false,
    },
  ]

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {menuOptions.map((option) => (
            <button
              key={option.id}
              onClick={() => router.push(option.href)}
              className="bg-white border border-gray-200 rounded-lg p-6 hover:border-gray-400 hover:shadow-md transition-all text-left group cursor-pointer"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 flex items-center justify-center">
                  <option.icon className="h-8 w-8 text-gray-900" strokeWidth={1.5} />
                </div>
                {option.hasBadge &&
                  (option.badge !== null ? (
                    <span className="bg-gray-900 text-white text-xs font-semibold px-2.5 py-1 rounded-full">{option.badge}</span>
                  ) : loading ? (
                    <span className="h-6 w-8 rounded-full bg-gray-100 animate-pulse" />
                  ) : null)}
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1 group-hover:text-gray-700">{option.title}</h3>
              <p className="text-sm text-gray-600">{option.description}</p>
            </button>
          ))}
        </div>
      </main>
    </div>
  )
}
