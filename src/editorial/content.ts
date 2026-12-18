import guideSections from "./guides.json" with { type: "json" };
import newsSections from "./news.json" with { type: "json" };
import contexts from "./contextos.json" with { type: "json" };
import contextByPage from "./context-by-page.json" with { type: "json" };

type Section = { heading: string; paragraphs: string[] };

const topics: Record<string, Section[]> = contexts;
const sectionsByKind: Record<"guides" | "news", Record<string, Section[]>> = {
  guides: guideSections,
  news: newsSections,
};
const topicsByKind: Record<
  "guides" | "news",
  Record<string, string[]>
> = contextByPage;
const minimumWords = 1000;

export function editorialSections(
  kind: "guides" | "news",
  id: string,
  body: string[],
) {
  const additionalSections = (topicsByKind[kind][id] ?? []).flatMap((topic) => {
    if (!Object.hasOwn(topics, topic)) {
      throw new Error(`Bloque editorial desconocido (${kind}/${id}): ${topic}`);
    }
    return topics[topic];
  });
  const sections = [...(sectionsByKind[kind][id] ?? []), ...additionalSections];
  const paragraphs = [
    ...body,
    ...sections.flatMap(({ paragraphs }) => paragraphs),
  ];
  const words =
    paragraphs
      .join(" ")
      .match(/\p{L}[\p{L}\p{M}]*(?:[-’']\p{L}[\p{L}\p{M}]*)*/gu)?.length ?? 0;

  if (words < minimumWords) {
    throw new Error(
      `${kind}/${id} tiene ${words} palabras en el cuerpo. Mínimo: ${minimumWords}.`,
    );
  }
  return sections;
}
