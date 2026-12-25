import type { Panel } from "@/content/types";
import { PickMap, Scene, Traffic, Try } from "./load";
import Board from "./panels/board";
import Code from "./panels/code";
import Piece from "./panels/piece";
import Places from "./panels/places";
import Points from "./panels/points";
import Results from "./panels/results";
import Table from "./panels/table";
import Walk from "./panels/walk";
import { Stage } from "./stage";

interface Props {
  panel: Panel;
  answered: boolean;
  replay: number;
  still: boolean;
  /** The question that will land on the map. */
  target?: number;
  onPick?: (page: string) => void;
}

export function PanelView({ panel, answered, replay, still, target, onPick }: Props) {
  switch (panel.p) {
    case "scene": return <Stage key={panel.id} at={panel.at} enter={panel.enter} replay={replay} still={still}>{(at) => <Scene id={panel.id} at={at} />}</Stage>;
    case "walk": return <Walk key={replay} {...panel} />;
    case "map": return <PickMap q={panel.q} target={panel.q ?? target!} onPick={onPick} />;
    case "try": return <Try {...panel} />;
    // It stands under its box, so the diagram draws it.
    case "stop": return null;
    case "code": return <Code {...panel} />;
    case "piece": return <Piece {...panel} />;
    case "results": return <Results {...panel} />;
    case "board": return <Board {...panel} />;
    case "points": return <Points answered={answered} />;
    case "places": return <Places {...panel} />;
    case "traffic": return <Traffic at={panel.at} />;
    case "table": return <Table {...panel} />;
  }
}
