// Al arrancar el servidor se comprueba la base y se avisa en la terminal si falta algo.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return

  const { checkDatabaseReadiness, describeMissing, preparationCommands } = await import('+/lib/databaseReadiness')
  const readiness = await checkDatabaseReadiness()

  if (readiness.ready) {
    console.log('✅ Base de datos lista')
    return
  }

  console.warn(`⚠️  Base de datos no preparada. ${describeMissing(readiness)}`)
  if (readiness.reason !== 'unreachable') console.warn(`   Para prepararla: ${preparationCommands().join(' && ')}`)
}
