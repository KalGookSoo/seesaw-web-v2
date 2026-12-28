/**
 * 정적 컨텐츠 지도 블록(.ss-map[data-address])에 네이버 지도를 붙인다.
 * 키가 없거나 주소를 찾지 못하면 블록에 있는 장소 이름·주소·링크를 그대로 둔다.
 * 네이버 클라우드 콘솔 Application에서 Dynamic Map과 Geocoding을 모두 켜고, 이 앱의 주소를 Web 서비스 URL로 등록해야 한다.
 * 네이버 Maps 약관이 결과의 저장·재사용을 금지하므로 좌표는 캐시하지 않고 글을 열 때마다 조회한다.
 */
type LatLng = unknown
type NaverMap = { destroy: () => void }
type NaverMaps = {
  LatLng: new (lat: number, lng: number) => LatLng
  Map: new (element: HTMLElement, options: { center: LatLng; zoom: number; scrollWheel?: boolean }) => NaverMap
  Marker: new (options: { position: LatLng; map: NaverMap }) => unknown
}
type NaverWindow = Window & { naver?: { maps?: NaverMaps }; __ssNaverMaps?: Promise<NaverMaps> }

function loadNaverMaps(clientId: string): Promise<NaverMaps> {
  const win = window as NaverWindow
  if (win.naver?.maps) return Promise.resolve(win.naver.maps)
  if (win.__ssNaverMaps) return win.__ssNaverMaps
  win.__ssNaverMaps = new Promise<NaverMaps>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(clientId)}`
    script.async = true
    script.onload = () => (win.naver?.maps ? resolve(win.naver.maps) : reject(new Error('naver maps unavailable')))
    script.onerror = () => reject(new Error('naver maps load failed'))
    document.head.appendChild(script)
  }).catch((error: unknown) => { win.__ssNaverMaps = undefined; throw error })
  return win.__ssNaverMaps
}

async function geocode(query: string, signal: AbortSignal): Promise<{ latitude: number; longitude: number } | undefined> {
  const response = await fetch(`/api/maps/geocode?${new URLSearchParams({ query })}`, { signal, cache: 'no-store' })
  if (!response.ok) throw new Error('geocoding failed')
  const { addresses } = await response.json() as { addresses: { latitude: number; longitude: number }[] }
  return addresses[0]
}

/** 지도 블록을 찾아 지도를 그린다. 반환 함수는 그린 지도를 없앤다. */
export function enhanceMapBlocks(root: HTMLElement, clientId: string | undefined): () => void {
  const blocks = Array.from(root.querySelectorAll<HTMLElement>('.ss-map[data-address]')).filter((block) => block.dataset.address?.trim())
  if (!clientId || blocks.length === 0) return () => {}
  const controller = new AbortController()
  const cleanups: (() => void)[] = []
  blocks.forEach(async (block) => {
    const [maps, point] = await Promise.all([loadNaverMaps(clientId), geocode(block.dataset.address!.trim(), controller.signal)])
      .catch(() => []) // 스크립트 로드나 주소 조회 실패: 텍스트와 링크만 둔다
    if (controller.signal.aborted || !maps || !point) return
    const canvas = document.createElement('div')
    canvas.className = 'ss-map-canvas'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', `${block.querySelector('.ss-map-name')?.textContent || block.dataset.address} 지도`)
    block.prepend(canvas)
    try {
      const center = new maps.LatLng(point.latitude, point.longitude)
      const map = new maps.Map(canvas, { center, zoom: 16, scrollWheel: false })
      new maps.Marker({ position: center, map })
      cleanups.push(() => { map.destroy(); canvas.remove() })
    } catch { canvas.remove() }
  })
  return () => { controller.abort(); cleanups.splice(0).forEach((cleanup) => cleanup()) }
}
