import { useEffect, useMemo, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { S } from '../strings'
import { Bi } from './Bi'
import { TAG_EMOJI } from '../types'
import type { ClassItem } from '../types'

/**
 * 시모노세키 실제 지도 (Leaflet + OpenStreetMap 타일).
 *
 * 핀 좌표는 place 문자열의 동네 키워드(그린몰·다케자키·가라토·히코시마 …)로
 * 해당 구역 자리에, 못 찾으면 id 해시로 빈 자리에 결정적으로 배치한다 —
 * 같은 클래스는 늘 같은 자리다. 좌표가 진짜라 도보 시간도 실거리 기반이다.
 */

// 시모노세키역-그린몰(리틀 부산)-가라토를 아우르는 프레임
const CENTER: L.LatLngTuple = [33.9535, 130.933]
const ZOOM = 14

/** "우리 집" — 시모노세키역 앞. 도보 시간의 기준점. */
const HOME: L.LatLngTuple = [33.9494, 130.9239]

interface Slot {
  pos: L.LatLngTuple
  kw?: string[]
}

// 구역별 후보 자리. 키워드가 place 에 들어 있으면 그 구역에 꽂힌다.
const SLOTS: Slot[] = [
  { pos: [33.9516, 130.9252], kw: ['그린몰', 'グリーンモール', '다케자키', '竹崎'] },
  { pos: [33.9532, 130.9271], kw: ['그린몰', 'グリーンモール'] },
  { pos: [33.9567, 130.9448], kw: ['가라토', '唐戸'] },
  { pos: [33.9576, 130.9421], kw: ['가라토', '唐戸'] },
  { pos: [33.9333, 130.9078], kw: ['히코시마', '彦島'] },
  { pos: [33.9356, 130.9109], kw: ['히코시마', '彦島'] },
  { pos: [33.9659, 130.9235], kw: ['하타부', '幡生'] },
  { pos: [33.9603, 130.9327] },
  { pos: [33.9478, 130.9352] },
  { pos: [33.9445, 130.9178] },
  { pos: [33.9585, 130.9285] },
  { pos: [33.9510, 130.9385] },
]

function hashId(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return h
}

/** 클래스마다 결정적으로 자리를 하나씩 배정한다 (중복 없이). */
function assignSlots(classes: ClassItem[]): Map<string, Slot> {
  const taken = new Set<number>()
  const out = new Map<string, Slot>()

  const claim = (idx: number): Slot => {
    let i = idx % SLOTS.length
    while (taken.has(i)) i = (i + 1) % SLOTS.length
    taken.add(i)
    return SLOTS[i]
  }

  for (const cls of classes) {
    const place = `${cls.place ?? ''} ${cls.place_ja ?? ''}`
    const zoneIdx = SLOTS.findIndex(
      (s, i) => !taken.has(i) && s.kw?.some((k) => place.includes(k)),
    )
    if (zoneIdx >= 0) {
      taken.add(zoneIdx)
      out.set(cls.id, SLOTS[zoneIdx])
    } else {
      out.set(cls.id, claim(hashId(cls.id)))
    }
  }
  return out
}

/** 실거리 기반 도보 분 (67m/분). */
const walkMinutes = (slot: Slot) =>
  Math.max(3, Math.round(L.latLng(HOME).distanceTo(L.latLng(slot.pos)) / 67))

function pinIcon(cls: ClassItem, selected: boolean, highlighted: boolean): L.DivIcon {
  const emoji = TAG_EMOJI[cls.tag] ?? '🏡'
  const name = cls.teacher?.split(' ')[0] || cls.title.slice(0, 6)
  const bubble = selected
    ? 'background:#ea580c;border-color:#c2410c;'
    : 'background:#ffffff;border-color:#ea580c;'
  const ring = highlighted
    ? '<span class="animate-ping" style="position:absolute;inset:-6px;border-radius:9999px;border:3px solid #fb923c;"></span>'
    : ''
  return L.divIcon({
    className: '', // Leaflet 기본 흰 상자 스타일 제거
    iconSize: [56, 58],
    iconAnchor: [28, 48],
    html: `
      <div style="width:56px;text-align:center;font-family:inherit;">
        <div style="position:relative;width:38px;height:38px;margin:0 auto;border-radius:9999px;
                    border:2.5px solid;display:flex;align-items:center;justify-content:center;
                    font-size:18px;box-shadow:0 2px 6px rgb(31 36 48 / .3);${bubble}">
          ${ring}<span>${emoji}</span>
        </div>
        <div style="margin-top:2px;font-size:11px;font-weight:700;color:#1f2430;line-height:1.2;
                    text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff;">${name}</div>
      </div>`,
  })
}

const HOME_ICON = L.divIcon({
  className: '',
  iconSize: [80, 40],
  iconAnchor: [40, 10],
  html: `
    <div style="text-align:center;">
      <div style="width:16px;height:16px;margin:0 auto;border-radius:9999px;background:#3b82f6;
                  border:3px solid #fff;box-shadow:0 1px 4px rgb(31 36 48 / .4);"></div>
      <div style="font-size:11px;font-weight:600;color:#3b82f6;
                  text-shadow:0 0 3px #fff,0 0 3px #fff;">${S.browse.mapHome.ko} / ${S.browse.mapHome.ja}</div>
    </div>`,
})

export function NeighborhoodMap({
  classes,
  selectedId,
  highlightId,
  onSelect,
}: {
  classes: ClassItem[]
  selectedId: string | null
  highlightId: string | null
  onSelect: (id: string) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)

  const slots = useMemo(() => assignSlots(classes), [classes])
  const selectedSlot = selectedId ? slots.get(selectedId) : undefined

  // 지도는 한 번만 만든다
  useEffect(() => {
    const el = containerRef.current
    if (!el || mapRef.current) return
    const map = L.map(el, {
      center: CENTER,
      zoom: ZOOM,
      scrollWheelZoom: false, // 페이지 스크롤과 싸우지 않게
    })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map)
    L.marker(HOME, { icon: HOME_ICON, interactive: false }).addTo(map)
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    // 숨겨진 탭에서 크기가 0으로 잡히면 타일이 회색으로 남는다 — 크기 변화에 맞춰 갱신.
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(el)
    return () => {
      ro.disconnect()
      map.remove()
      mapRef.current = null
      layerRef.current = null
    }
  }, [])

  // 핀·경로는 데이터가 바뀔 때마다 다시 그린다
  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    layer.clearLayers()

    for (const cls of classes) {
      const slot = slots.get(cls.id)
      if (!slot) continue
      L.marker(slot.pos, {
        icon: pinIcon(cls, cls.id === selectedId, cls.id === highlightId),
        zIndexOffset: cls.id === selectedId ? 1000 : 0,
        alt: cls.title,
      })
        .on('click', () => onSelect(cls.id))
        .addTo(layer)
    }

    if (selectedSlot) {
      L.polyline([HOME, selectedSlot.pos], {
        color: '#ea580c',
        weight: 3,
        dashArray: '2 8',
        opacity: 0.75,
      }).addTo(layer)
    }
  }, [classes, slots, selectedId, highlightId, selectedSlot, onSelect])

  return (
    <figure className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <div ref={containerRef} className="h-[420px] w-full bg-paper" />
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-xs text-ink-faint">
        <span>
          <Bi t={S.browse.mapHint} jaClass="text-ink-faint" />
        </span>
        {selectedSlot ? (
          <span className="font-medium text-heart-700">
            🚶 <Bi t={S.browse.mapWalk(walkMinutes(selectedSlot))} jaClass="text-heart-700/70" />
          </span>
        ) : null}
      </figcaption>
    </figure>
  )
}
