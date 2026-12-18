import { SRGBColorSpace, TextureLoader, type MeshStandardMaterial } from 'three'

type EraManifest = {
  era1980?: Record<string, string>
  era2000?: Record<string, string>
}

let manifestPromise: Promise<EraManifest> | undefined

function loadManifest(): Promise<EraManifest> {
  if (!manifestPromise) {
    manifestPromise = fetch(`${import.meta.env.BASE_URL}station/era-assets.json`)
      .then(r => (r.ok ? (r.json() as Promise<EraManifest>) : {}))
      .catch(() => ({}))
  }
  return manifestPromise
}

const loader = new TextureLoader()

// Upgrades a procedural MeshStandardMaterial if a Draw Things asset exists in era-assets.json.
export function bindEraTexture(
  era: 'era1980' | 'era2000',
  key: string,
  material: MeshStandardMaterial,
  bump = false
) {
  material.userData.noAtlas = true
  void loadManifest().then(manifest => {
    const rel = manifest[era]?.[key]
    if (!rel) return
    loader.load(
      `${import.meta.env.BASE_URL}${rel}`,
      tex => {
        tex.colorSpace = SRGBColorSpace
        tex.anisotropy = 4
        material.map = tex
        if (bump) {
          material.bumpMap = tex
          material.bumpScale = .026
        }
        material.needsUpdate = true
      },
      undefined,
      () => { /* Keep procedural fallback silently */ }
    )
  })
}
