import { Notices } from "./notices";
import Tips from "./tips";

export default function Late({ bare }: { bare?: boolean }) {
  return <><Tips /><Notices high={bare} /></>;
}
