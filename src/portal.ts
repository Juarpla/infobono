import { guidePath } from "./seo";

const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const form = get<HTMLFormElement>("profile");
const query = get<HTMLInputElement>("query");
const buttons = document.querySelectorAll<HTMLAnchorElement>(".guide");
const guides = [...buttons].map((button) => ({
  id: button.dataset.guide!,
  category: button.dataset.catname!,
  agency: button.dataset.agency!,
  name: button.querySelector(".details > strong")!.textContent!.trim(),
  title: button.querySelector(".details > span")!.textContent!.trim(),
  who: button.dataset.who!,
}));
const categories =
  document.querySelectorAll<HTMLButtonElement>(".categories button");
const dialog = document.querySelector<HTMLDialogElement>(
  "dialog[aria-labelledby=guide-title]",
)!;
const menu = document.querySelector<HTMLButtonElement>(".menu")!;
const links = get("links");
function toggleMenu(open: boolean) {
  menu.setAttribute("aria-expanded", String(open));
  links.classList.toggle("open", open);
}
menu.onclick = () => {
  const open = !links.classList.contains("open");
  toggleMenu(open);
  if (open) links.querySelector("a")?.focus({ preventScroll: true });
};
links.onclick = () => toggleMenu(false);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && links.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
function dismissMenu(event: Event) {
  if (
    links.classList.contains("open") &&
    event.target instanceof Node &&
    !menu.contains(event.target) &&
    !links.contains(event.target)
  )
    toggleMenu(false);
}
document.addEventListener("click", dismissMenu);
document.addEventListener("focusin", dismissMenu);

function markSection() {
  const current = location.hash || "#inicio";
  for (const link of links.querySelectorAll("a")) {
    if (link.hash === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("hashchange", markSection);
markSection();

for (const image of document.querySelectorAll<HTMLImageElement>(
  ".story img, .articles img",
)) {
  image.onerror = () => (image.hidden = true);
  if (image.complete && !image.naturalWidth) image.hidden = true;
}

document.querySelectorAll<HTMLElement>("[data-guide]").forEach((control) => {
  control.setAttribute("aria-haspopup", "dialog");
  control.onclick = (event) => {
    const g = guides.find((item) => item.id === control.dataset.guide);
    if (!g) return;
    if (control instanceof HTMLAnchorElement) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      event.preventDefault();
    }
    get("agency").textContent = g.category + " · " + g.agency;
    get("guide-title").textContent = g.name;
    get("subtitle").textContent = g.title;
    get("who").textContent = g.who;
    get<HTMLAnchorElement>("guide-detail").href = guidePath(g.id);
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector("article")!.scrollTop = 0;
  };
});
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};

type Profile = { age: number; civil: string; district: string };
let profile: Profile | undefined;
let category = "";
let expanded = false;

const housing = ["techo-propio", "renta-joven", "construir", "buen-pagador"];
// The age belongs to the visitor, who may also be applying for a child.
function matches(id: string, { age, civil }: Profile) {
  if (id === "fen-preventivo") return age >= 18;
  if (id === "pension-65") return age >= 65;
  if (id === "viudez") return civil === "Viudo/a";
  if (id === "renta-joven" && age > 40) return false;
  if (age < 18 && [...housing, "solicitud-sisfoh"].includes(id)) return false;

  return true;
}
function priority(id: string, p: Profile) {
  if (id === "sis-todos") return 2;
  if (p.district === "200208" && id === "emergencia") return 10;
  if (p.district && ["comedores", "vaso-de-leche"].includes(id)) return 4;
  if (id === "solicitud-sisfoh" && p.district) return 3;
  if (["viudez", "pension-65"].includes(id)) return 9;
  if (id === "beca-18" && p.age >= 14 && p.age < 22) return 8;
  if (id === "renta-joven") return 7;

  if (id === "sis-gratuito") return 6;
  if (id === "permanencia" && p.age >= 17 && p.age <= 25) return 5;
  if (id === "vaso-de-leche" && p.age <= 6) return 8;
  if (id === "cuna-mas" && p.age <= 2) return 8;
  if (id === "orfandad" && p.age < 18) return 5;

  if (housing.includes(id) && ["Casado/a", "Conviviente"].includes(p.civil))
    return 6;

  return 0;
}
function advice(p: Profile) {
  const tips = [
    p.district
      ? "Consulta en tu municipalidad los comedores y el padrón de Vaso de Leche. Tu distrito orienta la búsqueda y cada programa verifica los requisitos, incluida la clasificación del Sisfoh cuando corresponda."
      : "Cada programa confirma los requisitos y plazos.",
  ];
  if (p.district === "200208")
    tips.unshift(
      "Vivienda informó sobre la evaluación de familias de Pampa Verde para el bono de alquiler por emergencia. Confirma el estado del trámite en Sapillica.",
    );
  if (p.age >= 18) {
    const civilTips: Record<string, string> = {
      "Soltero/a":
        "Para vivienda, comprueba si puedes formar un grupo con familiares o postular junto a otra persona.",
      Conviviente:
        "En vivienda, revisa cómo acreditar la convivencia y qué firmas necesita tu solicitud.",
      "Casado/a":
        "En vivienda, revisa los ingresos y propiedades de ambos cónyuges.",
      "Separado/a":
        "Si sigues legalmente casado, consulta cómo declarar a tu cónyuge al solicitar vivienda.",
      "Divorciado/a":
        "En vivienda, confirma qué documentos acreditan el divorcio y la propiedad de bienes.",
      "Viudo/a":
        "Si tu pareja pertenecía a la ONP, revisa los requisitos de la pensión de viudez.",
    };
    tips.push(civilTips[p.civil]);
  }
  return tips.join(" ");
}
const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
function render(scroll = false) {
  let count = 0;
  const term = normalize(query.value.trim());
  const filtered = Boolean(category || term || profile);
  const shortlist = Boolean(profile) && !category && !term && !expanded;
  const ranked = guides
    .map((guide, index) => ({
      guide,
      button: buttons[index],
      rank: profile ? priority(guide.id, profile) : 0,
    }))
    .sort((a, b) => b.rank - a.rank);
  const limit = 6;
  let total = 0;
  categories.forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.cat === category)),
  );
  for (const { guide: g, button: b, rank } of ranked) {
    const visible =
      (!category || g.category === category) &&
      (!profile || matches(g.id, profile)) &&
      normalize(
        [g.name, g.category, g.agency, g.title, g.who].join(" "),
      ).includes(term);
    if (visible) total++;
    b.hidden =
      !visible ||
      (shortlist && rank === 0) ||
      ((shortlist || (!filtered && !expanded)) && count >= limit);
    if (!b.hidden) count++;
  }
  const cards = document.querySelector(".cards")!;
  cards.replaceChildren(...ranked.map((item) => item.button));
  get("heading").textContent = shortlist
    ? "Por dónde empezar"
    : filtered
      ? count +
        " " +
        (count === 1 ? "guía" : "guías") +
        (profile
          ? " para revisar"
          : count === 1
            ? " encontrada"
            : " encontradas")
      : expanded
        ? "Todas las guías"
        : "Guías destacadas";
  get("feedback").hidden = !filtered;
  get("filter-category").hidden = !category;
  get("filter-category").textContent = category;
  get("edit-profile").hidden = !profile;
  get("message").hidden = count > 0 && !profile;
  get("message").textContent = !count
    ? "Prueba con otro término o limpia los filtros."
    : profile
      ? advice(profile)
      : "";
  const municipality = get<HTMLAnchorElement>("municipality");
  municipality.hidden = !profile?.district || !count || !!term || !!category;
  if (!municipality.hidden) {
    const place = get("district-name").textContent;
    get("municipality-label").textContent =
      "Buscar municipalidad de " + place + " en Google Maps";
    municipality.href =
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent("Municipalidad de " + place + ", Perú");
  }
  get("more").hidden = count >= total;
  get("more").firstChild!.textContent = shortlist
    ? "Revisar otras opciones (" + (total - count) + ") "
    : "Mostrar todas las guías ";
  if (scroll) {
    get("results").focus({ preventScroll: true });
    get("results").scrollIntoView({ block: "start" });
  }
}
function reset() {
  category = "";
  query.value = "";
  profile = undefined;
  form.reset();
  expanded = true;
  render(true);
}
get("edit-profile").onclick = () => {
  form.querySelector("input")?.focus({ preventScroll: true });
  get("buscador").scrollIntoView({ block: "center" });
};
get("clear").onclick = reset;
get("all").onclick = reset;
get("more").onclick = () => {
  const shown = new Set([...buttons].filter((button) => !button.hidden));
  expanded = true;
  render();
  const visible = document.querySelectorAll<HTMLAnchorElement>(
    ".guide:not([hidden])",
  );
  [...visible].find((button) => !shown.has(button))?.focus();
};
query.oninput = () => render();
categories.forEach(
  (b) =>
    (b.onclick = () => {
      category = category === b.dataset.cat ? "" : b.dataset.cat!;
      query.value = "";
      expanded = true;
      render(true);
    }),
);
form.onsubmit = (e) => {
  e.preventDefault();
  const data = new FormData(form);
  profile = {
    age: Number(data.get("age")),
    civil: String(data.get("civil")),
    district: String(data.get("district") || ""),
  };
  category = "";
  query.value = "";
  expanded = false;
  render(true);
};
form.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled =
  false;
form.oninput = (event) => {
  if (event.target instanceof Element && event.target.closest("#location"))
    return;
  if (profile) {
    profile = undefined;
    render();
  }
};
