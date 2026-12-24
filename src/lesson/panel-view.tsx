import type { Panel } from "@/content/types";
import Angle from "./panels/angle";
import Board from "./panels/board";
import Chat from "./panels/chat";
import Code from "./panels/code";
import Cutter from "./panels/cutter";
import HelpMap from "./panels/map";
import Match from "./panels/match";
import PageView from "./panels/page-view";
import Pieces from "./panels/pieces";
import Places from "./panels/places";
import Points from "./panels/points";
import Results from "./panels/results";
import Table from "./panels/table";
import Tokens from "./panels/tokens";
import Traffic from "./panels/traffic";

export function PanelView({ panel, answered, onPick }: { panel: Panel; answered: boolean; onPick?: (page: string) => void }) {
  switch (panel.p) {
    case "chat": return <Chat {...panel} />;
    case "tokens": return <Tokens at={panel.at} />;
    case "match": return <Match {...panel} />;
    case "map": return <HelpMap q={panel.q} free={panel.free} onPick={onPick} />;
    case "angle": return <Angle at={panel.at} />;
    case "code": return <Code {...panel} />;
    case "cutter": return <Cutter {...panel} />;
    case "pieces": return <Pieces {...panel} />;
    case "page": return <PageView {...panel} />;
    case "results": return <Results {...panel} />;
    case "board": return <Board {...panel} />;
    case "points": return <Points answered={answered} />;
    case "places": return <Places {...panel} />;
    case "traffic": return <Traffic at={panel.at} />;
    case "table": return <Table {...panel} />;
  }
}
