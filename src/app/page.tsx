import { unstable_cache as cache } from 'next/cache'

import Header from '+/components/Header'
import Footer from '+/components/Footer'

import HomeClient from './_/HomeClient'

import { getAvailableUnitsForHome } from '+/actions/nuevo-proceso'
import { getPropertiesWithOccupancy } from '+/actions/occupancy'

const availableUnitsTag = 'available-units'
const getCachedUnits = cache(() => getAvailableUnitsForHome(), [availableUnitsTag], {
  tags: [availableUnitsTag],
  revalidate: 60, // refresca al siguiente request luego de 1 minuto o antes si se invalida la tag
})
const getCachedProperties = cache(() => getPropertiesWithOccupancy({ onlyAvailable: true }), ['available-properties'], {
  tags: [availableUnitsTag],
  revalidate: 60,
})

// La home es pública. Si la base no responde o no tiene tablas, se muestra vacía y el error queda en el log.
const withEmptyFallback = <T,>(load: Promise<T[]>): Promise<T[]> =>
  load.catch((error) => {
    console.error('[HomePage] No se pudo cargar la base de datos:', error instanceof Error ? error.message.split('\n').pop() : error)
    return []
  })

export default async function HomePage() {
  const [units, properties] = await Promise.all([withEmptyFallback(getCachedUnits()), withEmptyFallback(getCachedProperties())])
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <HomeClient initialUnits={units} initialProperties={properties} />
      <Footer />
    </div>
  )
}
