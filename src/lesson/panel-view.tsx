import type { Panel } from "@/content/types";
import Board from "./panels/board";
import Code from "./panels/code";
import HelpMap from "./panels/map";
import Piece from "./panels/piece";
import Places from "./panels/places";
import Points from "./panels/points";
import Results from "./panels/results";
import Table from "./panels/table";
import Traffic from "./panels/traffic";
import Walk from "./panels/walk";
import { SCENES } from "./scenes";
import { Stage } from "./stage";

interface Props {
  panel: Panel;
  answered: boolean;
  replay: number;
  still: boolean;
  onPick?: (page: string) => void;
}

export function PanelView({ panel, answered, replay, still, onPick }: Props) {
  switch (panel.p) {
    case "scene": {
      const Scene = SCENES[panel.id];
      return <Stage at={panel.at} replay={replay} still={still}>{(at) => <Scene at={at} />}</Stage>;
    }
    case "walk": return <Walk key={replay} {...panel} />;
    case "map": return <HelpMap q={panel.q} free={panel.free} onPick={onPick} />;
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
