import { Node } from "@tiptap/core"

/** 서버 ArticleHtmlSanitizer는 data-* 값을 200자까지만 남긴다. */
export const MAP_ADDRESS_MAX_LENGTH = 200

const naverMapHref = (address: string) =>
  `https://map.naver.com/p/search/${encodeURIComponent(address)}`

/**
 * 네이버 지도 블록. 저장 형식은 seesaw-console 지도 블록과 같다
 * (div.ss-map[data-address] 안에 장소 이름·주소·네이버 지도 링크).
 * 글 화면에서 NEXT_PUBLIC_NAVER_MAPS_CLIENT_ID가 있으면 주소로 지도를 그린다.
 */
export const NaverMap = Node.create({
  name: "naverMap",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,
  // 모든 div를 받는 HtmlContainer보다 먼저 해석되어야 한다
  priority: 1000,
  addAttributes() {
    return {
      address: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-address") ?? "",
        renderHTML: () => ({}),
      },
      name: {
        default: "",
        parseHTML: (element) =>
          element.querySelector(".ss-map-name")?.textContent?.trim() ?? "",
        renderHTML: () => ({}),
      },
    }
  },
  parseHTML() {
    return [{ tag: "div.ss-map[data-address]", priority: 1000 }]
  },
  renderHTML({ node }) {
    const address = String(node.attrs.address ?? "")
    const name = String(node.attrs.name ?? "")
    return [
      "div",
      { class: "ss-block ss-map", "data-block": "map", "data-address": address },
      ["strong", { class: "ss-map-name" }, name || address],
      ["p", { class: "ss-map-address" }, address],
      ["a", { class: "ss-map-link", href: naverMapHref(address) }, "네이버 지도에서 보기"],
    ]
  },
  // 편집 중에는 지도를 불러오지 않고 장소 이름과 주소만 보인다
  addNodeView() {
    return ({ node }) => {
      const address = String(node.attrs.address ?? "")
      const dom = document.createElement("div")
      dom.className = "ss-block ss-map simple-editor-map"
      const name = document.createElement("strong")
      name.className = "ss-map-name"
      name.textContent = String(node.attrs.name || "") || address
      const text = document.createElement("p")
      text.className = "ss-map-address"
      text.textContent = `지도 · ${address}`
      dom.append(name, text)
      return { dom }
    }
  },
})
