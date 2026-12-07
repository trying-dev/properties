export type StoredFile = { key: string; url: string }

export interface StorageProvider {
  readonly name: string
  put(input: { key: string; body: Buffer; contentType: string }): Promise<StoredFile>
  get(key: string): Promise<{ body: Buffer; contentType: string } | null>
  remove(key: string): Promise<void>
  // URL con la que el navegador lee el archivo. En proveedores remotos puede ser prefirmada y temporal.
  urlFor(key: string): string
}
