import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { VRMLoaderPlugin, VRMUtils, type VRM } from '@pixiv/three-vrm'

export interface PlayerAvatarState {
  thirdPerson: boolean
  x: number
  y: number
  z: number
  yaw: number
  speed: number
}

interface LegRig {
  posAttr: T.BufferAttribute | T.InterleavedBufferAttribute
  base: Float32Array
  indices: Int32Array
  hipW: Float32Array
  kneeW: Float32Array
  side: Float32Array
  hipY: number
  kneeY: number
  hipZ: number
  kneeZ: number
  dirty: boolean
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = T.MathUtils.clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function buildLegRigs(model: T.Object3D): LegRig[] {
  const box = new T.Box3().setFromObject(model)
  const minY = box.min.y
  const maxY = box.max.y
  const h = maxY - minY
  if (h < 0.01) return []

  const cx = (box.min.x + box.max.x) * 0.5
  const w = box.max.x - box.min.x
  const hipY = minY + h * 0.44
  const hipFadeTop = minY + h * 0.48
  const hipFadeBot = minY + h * 0.39
  const kneeY = minY + h * 0.24
  const kneeFadeTop = minY + h * 0.28
  const kneeFadeBot = minY + h * 0.19
  const centerHalf = Math.max(0.01, w * 0.045)

  const rigs: LegRig[] = []
  model.traverse((obj) => {
    if (!(obj as T.Mesh).isMesh) return
    const mesh = obj as T.Mesh
    if ((mesh as T.SkinnedMesh).isSkinnedMesh) return
    const posAttr = mesh.geometry?.getAttribute('position')
    if (!posAttr || posAttr.count === 0) return

    const idxList: number[] = []
    const hipWList: number[] = []
    const kneeWList: number[] = []
    const sideList: number[] = []
    let hipZSum = 0, hipZN = 0
    let kneeZSum = 0, kneeZN = 0

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i)
      const y = posAttr.getY(i)
      const z = posAttr.getZ(i)
      if (y > hipFadeTop) continue

      const hw = 1 - smoothstep(hipFadeBot, hipFadeTop, y)
      if (hw <= 0.001) continue
      const kw = 1 - smoothstep(kneeFadeBot, kneeFadeTop, y)

      const dx = x - cx
      const sideBlend = y > minY + h * 0.37 ? T.MathUtils.clamp(dx / centerHalf, -1, 1) : (dx < 0 ? -1 : 1)

      idxList.push(i)
      hipWList.push(hw)
      kneeWList.push(kw)
      sideList.push(sideBlend)

      if (Math.abs(y - hipY) < h * 0.04) {
        hipZSum += z
        hipZN++
      }
      if (Math.abs(y - kneeY) < h * 0.04) {
        kneeZSum += z
        kneeZN++
      }
    }

    if (idxList.length === 0) return
    const base = new Float32Array(idxList.length * 3)
    for (let k = 0; k < idxList.length; k++) {
      const vi = idxList[k]
      base[k * 3] = posAttr.getX(vi)
      base[k * 3 + 1] = posAttr.getY(vi)
      base[k * 3 + 2] = posAttr.getZ(vi)
    }

    rigs.push({
      posAttr,
      base,
      indices: Int32Array.from(idxList),
      hipW: Float32Array.from(hipWList),
      kneeW: Float32Array.from(kneeWList),
      side: Float32Array.from(sideList),
      hipY,
      kneeY,
      hipZ: hipZN > 0 ? hipZSum / hipZN : 0,
      kneeZ: kneeZN > 0 ? kneeZSum / kneeZN : 0,
      dirty: false,
    })
  })

  return rigs
}

function applyLegWalk(rigs: LegRig[], phase: number, weight: number) {
  const active = weight > 0.002
  const sL = Math.sin(phase)
  const sR = -sL
  const thighAmp = 0.44 * weight
  const kneeAmp = 0.56 * weight

  const hipAngleL = sL * thighAmp
  const hipAngleR = sR * thighAmp
  const kneeAngleL = Math.max(0, Math.sin(phase + 0.72)) * kneeAmp
  const kneeAngleR = Math.max(0, Math.sin(phase + Math.PI + 0.72)) * kneeAmp

  for (const rig of rigs) {
    if (!active && !rig.dirty) continue
    const { posAttr, base, indices, hipW, kneeW, side, hipY, kneeY, hipZ, kneeZ } = rig
    if (!active) {
      for (let k = 0; k < indices.length; k++) {
        const vi = indices[k]
        posAttr.setXYZ(vi, base[k * 3], base[k * 3 + 1], base[k * 3 + 2])
      }
      posAttr.needsUpdate = true
      rig.dirty = false
      continue
    }

    for (let k = 0; k < indices.length; k++) {
      const bx = base[k * 3]
      let y = base[k * 3 + 1]
      let z = base[k * 3 + 2]

      const s = side[k]
      const rightT = (s + 1) * 0.5
      const leftT = 1 - rightT
      const hw = hipW[k]
      const kw = kneeW[k]

      if (kw > 0.001) {
        const kAng = (kneeAngleL * leftT + kneeAngleR * rightT) * kw
        const ck = Math.cos(kAng)
        const sk = Math.sin(kAng)
        const dy = y - kneeY
        const dz = z - kneeZ
        y = kneeY + dy * ck - dz * sk
        z = kneeZ + dy * sk + dz * ck
      }

      if (hw > 0.001) {
        const hAng = -(hipAngleL * leftT + hipAngleR * rightT) * hw
        const ch = Math.cos(hAng)
        const sh = Math.sin(hAng)
        const dy = y - hipY
        const dz = z - hipZ
        y = hipY + dy * ch - dz * sh
        z = hipZ + dy * sh + dz * ch
      }

      posAttr.setXYZ(indices[k], bx, y, z)
    }

    posAttr.needsUpdate = true
    rig.dirty = true
  }
}

function measureHeightBounds(model: T.Object3D): { minY: number; maxY: number } {
  model.position.set(0, 0, 0)
  model.scale.setScalar(1)
  model.updateMatrixWorld(true)
  let minY = Infinity
  let maxY = -Infinity
  const tmpV = new T.Vector3()
  model.traverse((obj) => {
    if (!(obj as T.Mesh).isMesh) return
    const mesh = obj as T.Mesh
    const pos = mesh.geometry?.getAttribute('position')
    if (!pos || pos.count === 0) return
    const stride = Math.max(1, Math.floor(pos.count / 3000))
    const skinned = (mesh as T.SkinnedMesh).isSkinnedMesh ? (mesh as T.SkinnedMesh) : null
    if (skinned) skinned.skeleton?.update()
    for (let i = 0; i < pos.count; i += stride) {
      if (skinned && typeof skinned.getVertexPosition === 'function') {
        skinned.getVertexPosition(i, tmpV)
      } else {
        tmpV.fromBufferAttribute(pos, i)
      }
      tmpV.applyMatrix4(mesh.matrixWorld)
      if (tmpV.y < minY) minY = tmpV.y
      if (tmpV.y > maxY) maxY = tmpV.y
    }
  })
  if (!Number.isFinite(minY) || !Number.isFinite(maxY) || maxY - minY < 0.01) {
    const box = new T.Box3().setFromObject(model)
    minY = box.min.y
    maxY = box.max.y
  }
  return { minY, maxY }
}

export function createPlayerAvatar(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'player-avatar'
  root.visible = false
  scene.add(root)

  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const vrmLoader = new GLTFLoader()
  vrmLoader.setMeshoptDecoder(MeshoptDecoder)
  vrmLoader.register((parser) => new VRMLoaderPlugin(parser, {
    // Use WebGPU-safe MeshStandardMaterial instead of MToonMaterial (avoids missing UniformsUtils/UniformsLib in three.webgpu.js)
    mtoonMaterialPlugin: {
      name: 'VRMC_materials_mtoon',
      beforeRoot: async () => {},
      loadMesh: (meshIndex: number) => parser.loadMesh(meshIndex),
      getMaterialType: () => T.MeshStandardMaterial,
      extendMaterialParams: async () => {},
      afterRoot: async () => {},
    } as unknown as ConstructorParameters<typeof VRMLoaderPlugin>[1] extends { mtoonMaterialPlugin?: infer P } ? P : never,
  }))

  // Default realistic suit avatar state
  let loadStarted = false
  let modelLoaded = false
  let modelHolder: T.Group | null = null
  let mixer: T.AnimationMixer | null = null
  let walkAction: T.AnimationAction | null = null
  let legRigs: LegRig[] = []

  // Optional custom VRM avatar state (loaded via U key or drag & drop)
  let customVrm: VRM | null = null
  let customVrmHolder: T.Group | null = null
  let vrmObjectUrl: string | null = null
  let vrmBlinkTimer = 2.5
  let vrmArmSigns = { l: -1, r: 1 }

  function calibrateArmSign(
    vrm: VRM,
    upperName: 'leftUpperArm' | 'rightUpperArm',
    lowerName: 'leftLowerArm' | 'rightLowerArm',
  ): number {
    const upper = vrm.humanoid.getNormalizedBoneNode(upperName)
    const rawLower = vrm.humanoid.getRawBoneNode(lowerName)
    if (!upper || !rawLower) return upperName === 'leftUpperArm' ? -1 : 1
    const vPos = new T.Vector3()
    const vNeg = new T.Vector3()
    const prevZ = upper.rotation.z

    upper.rotation.z = 1.0
    vrm.humanoid.update()
    vrm.scene.updateMatrixWorld(true)
    rawLower.getWorldPosition(vPos)

    upper.rotation.z = -1.0
    vrm.humanoid.update()
    vrm.scene.updateMatrixWorld(true)
    rawLower.getWorldPosition(vNeg)

    upper.rotation.z = prevZ
    vrm.humanoid.update()
    return vPos.y < vNeg.y ? 1 : -1
  }

  let facingYaw = 0
  let walkPhase = 0
  let walkWeight = 0
  let idleTime = 0

  // Small toast notification for VRM changes
  const toast = document.createElement('div')
  toast.style.cssText = [
    'position:fixed', 'left:50%', 'top:76px', 'transform:translateX(-50%)',
    'z-index:30', 'pointer-events:none', 'opacity:0', 'transition:opacity .2s ease',
    'padding:8px 16px', 'border-radius:999px',
    'background:rgba(16,23,19,0.9)', 'color:#ffce91',
    'border:1px solid rgba(255,206,145,0.45)',
    'font:600 13px/1.3 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'backdrop-filter:blur(8px)', 'box-shadow:0 6px 20px rgba(0,0,0,.35)',
  ].join(';')
  document.body.appendChild(toast)
  let toastTimer = 0
  function showToast(msg: string) {
    toast.textContent = msg
    toast.style.opacity = '1'
    toastTimer = 3.0
  }

  function clearCustomVrm(notify = false) {
    if (customVrmHolder) {
      customVrmHolder.removeFromParent()
      customVrmHolder = null
    }
    if (customVrm) {
      VRMUtils.deepDispose(customVrm.scene)
      customVrm = null
    }
    if (vrmObjectUrl) {
      URL.revokeObjectURL(vrmObjectUrl)
      vrmObjectUrl = null
    }
    if (modelHolder) modelHolder.visible = true
    if (notify) showToast('기본 정장 캐릭터로 복귀했어 (Shift+U)')
  }

  function loadCustomVrmFile(file: File) {
    if (!file.name.toLowerCase().endsWith('.vrm')) {
      showToast('.vrm 파일만 올릴 수 있어')
      return
    }
    showToast(`VRM 불러오는 중: ${file.name}…`)
    const url = URL.createObjectURL(file)
    vrmLoader.load(
      url,
      (gltf) => {
        const vrm = gltf.userData.vrm as VRM | undefined
        if (!vrm) {
          URL.revokeObjectURL(url)
          showToast('올바른 VRM 파일이 아닌 것 같아')
          return
        }
        clearCustomVrm(false)
        vrmObjectUrl = url
        VRMUtils.rotateVRM0(vrm)

        vrm.scene.traverse((obj) => {
          obj.frustumCulled = false
          if ((obj as T.Mesh).isMesh) {
            const m = obj as T.Mesh
            m.castShadow = true
            m.receiveShadow = true
          }
        })

        const { minY, maxY } = measureHeightBounds(vrm.scene)
        const rawH = maxY - minY
        const scale = rawH > 0.01 ? 1.70 / rawH : 1
        vrm.scene.scale.setScalar(scale)
        vrm.scene.position.y = -minY * scale

        const holder = new T.Group()
        holder.add(vrm.scene)
        root.add(holder)
        vrmArmSigns = {
          l: calibrateArmSign(vrm, 'leftUpperArm', 'leftLowerArm'),
          r: calibrateArmSign(vrm, 'rightUpperArm', 'rightLowerArm'),
        }
        customVrm = vrm
        customVrmHolder = holder
        if (modelHolder) modelHolder.visible = false
        modelLoaded = true
        showToast(`VRM 적용됨(v2): ${file.name} (V: 1·3인칭, Shift+U: 기본)`)
      },
      undefined,
      (err) => {
        URL.revokeObjectURL(url)
        console.warn('[Player] Failed to load VRM', err)
        showToast('VRM 파일을 불러오지 못했어')
      },
    )
  }

  // Hidden file input triggered by U key or #vrmHud button
  const fileInput = document.createElement('input')
  fileInput.type = 'file'
  fileInput.accept = '.vrm'
  fileInput.style.display = 'none'
  document.body.appendChild(fileInput)
  const onFileChange = () => {
    const file = fileInput.files?.[0]
    if (file) loadCustomVrmFile(file)
    fileInput.value = ''
  }
  fileInput.addEventListener('change', onFileChange)

  const openVrmPicker = () => fileInput.click()
  const vrmHud = document.getElementById('vrmHud')
  const onVrmHudClick = () => openVrmPicker()
  vrmHud?.addEventListener('click', onVrmHudClick)

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !document.body.classList.contains('ready')) return
    if (e.code === 'KeyU') {
      e.preventDefault()
      if (e.shiftKey) clearCustomVrm(true)
      else openVrmPicker()
    }
  }
  window.addEventListener('keydown', onKeyDown)

  const onDragOver = (e: DragEvent) => {
    if (e.dataTransfer?.types.includes('Files')) e.preventDefault()
  }
  const onDrop = (e: DragEvent) => {
    const file = e.dataTransfer?.files?.[0]
    if (!file || !file.name.toLowerCase().endsWith('.vrm')) return
    e.preventDefault()
    loadCustomVrmFile(file)
  }
  window.addEventListener('dragover', onDragOver)
  window.addEventListener('drop', onDrop)

  function ensureLoaded() {
    if (loadStarted) return
    loadStarted = true
    loader.load(
      `${import.meta.env.BASE_URL}player-suit/dan-black-suit.glb`,
      (gltf) => {
        const model = gltf.scene
        model.traverse((obj) => {
          if ((obj as T.Mesh).isMesh) {
            const m = obj as T.Mesh
            m.castShadow = true
            m.receiveShadow = true
            const mats = Array.isArray(m.material) ? m.material : [m.material]
            const next = mats.map((mat) => {
              if (mat instanceof T.MeshBasicMaterial) {
                return new T.MeshStandardMaterial({
                  map: mat.map,
                  color: mat.color,
                  transparent: mat.transparent,
                  opacity: mat.opacity,
                  side: mat.side,
                  roughness: 0.85,
                  metalness: 0.05,
                })
              }
              return mat
            })
            m.material = Array.isArray(m.material) ? next : next[0]
          }
        })

        if (gltf.animations.length > 0) {
          mixer = new T.AnimationMixer(model)
          const clip = gltf.animations.find(a => a.name.toLowerCase().includes('walk')) ?? gltf.animations[0]
          if (clip) {
            walkAction = mixer.clipAction(clip)
            walkAction.setEffectiveWeight(1)
            walkAction.play()
            walkAction.timeScale = 0
          }
          mixer.update(0)
        } else {
          legRigs = buildLegRigs(model)
        }

        const { minY, maxY } = measureHeightBounds(model)
        const rawH = maxY - minY
        const scale = rawH > 0.01 ? 1.77 / rawH : 1
        model.scale.setScalar(scale)
        model.position.y = -minY * scale

        const holder = new T.Group()
        holder.add(model)
        holder.visible = !customVrm
        root.add(holder)
        modelHolder = holder
        modelLoaded = true
      },
      undefined,
      (err) => {
        console.warn('[Player] Failed to load dan-black-suit.glb', err)
      },
    )
  }

  return {
    update(dt: number, state: PlayerAvatarState) {
      if (toastTimer > 0) {
        toastTimer = Math.max(0, toastTimer - dt)
        if (toastTimer === 0) toast.style.opacity = '0'
      }
      if (state.thirdPerson && !customVrm) ensureLoaded()
      root.visible = state.thirdPerson && (modelLoaded || Boolean(customVrm))
      if (!state.thirdPerson) return

      root.position.set(state.x, state.y, state.z)
      const targetYaw = state.yaw + Math.PI
      let diff = ((targetYaw - facingYaw + Math.PI) % (Math.PI * 2)) - Math.PI
      if (diff < -Math.PI) diff += Math.PI * 2
      facingYaw += diff * (1 - Math.exp(-12 * dt))
      root.rotation.y = facingYaw

      const moving = state.speed > 0.12
      idleTime += dt
      const targetW = moving ? T.MathUtils.clamp(state.speed / 1.5, 0.35, 1.25) : 0
      walkWeight = T.MathUtils.lerp(walkWeight, targetW, Math.min(1, dt * 10))
      if (moving) walkPhase += dt * (4.1 + state.speed * 2.5)

      if (customVrm && customVrmHolder) {
        const h = customVrm.humanoid
        const lArm = h.getNormalizedBoneNode('leftUpperArm')
        const rArm = h.getNormalizedBoneNode('rightUpperArm')
        const lLeg = h.getNormalizedBoneNode('leftUpperLeg')
        const rLeg = h.getNormalizedBoneNode('rightUpperLeg')
        const lShin = h.getNormalizedBoneNode('leftLowerLeg')
        const rShin = h.getNormalizedBoneNode('rightLowerLeg')
        const spine = h.getNormalizedBoneNode('spine')

        const sL = Math.sin(walkPhase)
        const legSwing = sL * 0.42 * walkWeight
        const kneeL = Math.max(0, Math.sin(walkPhase + 0.65)) * 0.55 * walkWeight
        const kneeR = Math.max(0, Math.sin(walkPhase + Math.PI + 0.65)) * 0.55 * walkWeight
        const armSwing = sL * 0.30 * walkWeight

        if (lArm) { lArm.rotation.z = vrmArmSigns.l * 1.25; lArm.rotation.x = -armSwing }
        if (rArm) { rArm.rotation.z = vrmArmSigns.r * 1.25; rArm.rotation.x = armSwing }
        if (lLeg) lLeg.rotation.x = -legSwing
        if (rLeg) rLeg.rotation.x = legSwing
        if (lShin) lShin.rotation.x = kneeL
        if (rShin) rShin.rotation.x = kneeR
        if (spine) spine.rotation.x = 0.04 * walkWeight + Math.sin(idleTime * 1.9) * 0.012 * (1 - Math.min(1, walkWeight))

        customVrmHolder.position.y = Math.abs(Math.sin(walkPhase)) * 0.026 * walkWeight

        // Auto-blink for VRM expressions
        vrmBlinkTimer -= dt
        const em = customVrm.expressionManager
        if (em) {
          if (vrmBlinkTimer <= 0 && vrmBlinkTimer > -0.14) {
            em.setValue('blink', Math.sin(((vrmBlinkTimer + 0.14) / 0.14) * Math.PI))
          } else {
            em.setValue('blink', 0)
            if (vrmBlinkTimer <= -0.14) vrmBlinkTimer = 2.6 + Math.random() * 2.8
          }
        }
        customVrm.update(dt)
      } else if (mixer && walkAction) {
        walkAction.setEffectiveWeight(1)
        walkAction.timeScale = moving ? T.MathUtils.clamp(state.speed / 1.55, 0.75, 1.9) : 0
        mixer.update(dt)
      } else if (modelHolder) {
        if (legRigs.length > 0) {
          applyLegWalk(legRigs, walkPhase, walkWeight)
        }
        const breath = Math.sin(idleTime * 1.9) * 0.004 * (1 - Math.min(1, walkWeight))
        const bob = Math.abs(Math.sin(walkPhase)) * 0.032 * walkWeight + breath
        const swayX = Math.sin(walkPhase) * 0.014 * walkWeight
        const yawTwist = Math.sin(walkPhase) * 0.04 * walkWeight
        const turnBank = T.MathUtils.clamp(-diff * 0.12, -0.07, 0.07) * Math.max(0.2, walkWeight)
        const tiltZ = Math.sin(walkPhase) * 0.018 * walkWeight + turnBank
        const leanX = -0.035 * walkWeight + Math.sin(idleTime * 1.9) * 0.006 * (1 - Math.min(1, walkWeight))

        modelHolder.position.y = T.MathUtils.lerp(modelHolder.position.y, bob, Math.min(1, dt * 14))
        modelHolder.position.x = T.MathUtils.lerp(modelHolder.position.x, swayX, Math.min(1, dt * 12))
        modelHolder.rotation.y = T.MathUtils.lerp(modelHolder.rotation.y, yawTwist, Math.min(1, dt * 12))
        modelHolder.rotation.z = T.MathUtils.lerp(modelHolder.rotation.z, tiltZ, Math.min(1, dt * 12))
        modelHolder.rotation.x = T.MathUtils.lerp(modelHolder.rotation.x, leanX, Math.min(1, dt * 10))
      }
    },
    dispose() {
      clearCustomVrm(false)
      vrmHud?.removeEventListener('click', onVrmHudClick)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('drop', onDrop)
      fileInput.removeEventListener('change', onFileChange)
      fileInput.remove()
      toast.remove()
      root.removeFromParent()
    },
  }
}
