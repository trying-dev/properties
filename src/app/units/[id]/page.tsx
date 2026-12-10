import { notFound } from 'next/navigation'
import { getUnitByIdAction } from '+/actions/nuevo-proceso'
import Header from '+/components/Header'
import Footer from '+/components/Footer'
import { auth } from '+/lib/auth'
import { resolveGpsCoordinates } from '+/lib/geocode'
import Gallery from './_/gallery'
import HighlightsSection from './_/HighlightsSection'
import PopularServices from './_/PopularServices'
import UnitFeatures from './_/UnitFeatures'
import UnitHero from './_/UnitHero'
import UnitSummaryAside from './_/UnitSummaryAside'
import { parseImages } from './_/utils'
import { getUploadedUnitImageUrls } from '+/lib/storage/publicGallery'

// Mide cuánto tarda la carga de la unidad para el registro del servidor.
const measure = async <T,>(load: () => Promise<T>) => {
  const startedAt = Date.now()
  const value = await load()
  return { value, elapsedMs: Date.now() - startedAt }
}

export default async function UnitDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  if (!id) {
    notFound()
  }

  const { value: [result, session], elapsedMs } = await measure(() => Promise.all([getUnitByIdAction(id), auth()]))

  if (!result.success || !result.data) {
    console.warn(`[units/${id}] no cargó: ${result.error ?? 'sin datos'} (${elapsedMs}ms, sesión: ${session?.user ? 'sí' : 'no'})`)
    notFound()
  }
  console.info(`[units/${id}] ok (${elapsedMs}ms)`)

  const unit = result.data
  const images = [...(await getUploadedUnitImageUrls(unit.id)), ...parseImages(unit.images)]
  const safeImages = images.length ? images : ['/placeholder-apartment.jpg']

  const isAuthenticated = Boolean(session?.user)

  // Si la propiedad no tiene coordenadas válidas, se ubica por dirección (resultado cacheado).
  const gpsCoordinates = await resolveGpsCoordinates(unit.property.gpsCoordinates, unit.property)

  return (
    <div className="min-h-screen bg-white">
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <UnitHero unit={unit} />

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <Gallery
            images={safeImages}
            propertyName={unit.property.name}
            gpsCoordinates={gpsCoordinates}
            address={`${unit.property.street} ${unit.property.number}, ${unit.property.city}`}
          />
          <UnitSummaryAside unit={unit} isAuthenticated={isAuthenticated} />
        </section>

        <UnitFeatures unit={unit} />
        <PopularServices unit={unit} />
        <HighlightsSection unit={unit} isAuthenticated={isAuthenticated} rawHighlights={(unit as Record<string, unknown>).highlights} />
      </main>
      <Footer />
    </div>
  )
}
