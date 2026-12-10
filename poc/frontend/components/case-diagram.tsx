import type { Locale } from "../lib/knowledge";
import type { CaseDiagram } from "../lib/case-study";

export function CaseDiagramFigure({ diagram, locale }: { diagram: CaseDiagram; locale: Locale }) {
  const List = diagram.sequence ? "ol" : "ul";
  const labels = new Map(diagram.nodes.map(node => [node.id, node.label[locale]]));
  return <figure className="case-diagram" data-diagram-kind={diagram.kind}>
    <figcaption>
      <strong>{diagram.title[locale]}</strong>
      {diagram.caption && <p>{diagram.caption[locale]}</p>}
    </figcaption>
    <List className={diagram.sequence ? "diagram-sequence" : "diagram-nodes"}>
      {diagram.nodes.map(node => <li key={node.id}>
        <strong>{node.label[locale]}</strong>
        {node.detail && <p>{node.detail[locale]}</p>}
      </li>)}
    </List>
    {Boolean(diagram.links?.length) && <ul className="diagram-links">
      {diagram.links?.map(({ from, to, label }) => <li key={`${from}:${to}`}>
        {locale === "ar"
          ? <>{label.ar}، من <bdi>{labels.get(from)}</bdi> إلى <bdi>{labels.get(to)}</bdi></>
          : <>{label.en}, from <bdi>{labels.get(from)}</bdi> to <bdi>{labels.get(to)}</bdi></>}
      </li>)}
    </ul>}
  </figure>;
}
