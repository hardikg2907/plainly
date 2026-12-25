import model from "@/data/model.json";
import { data, placeOf, rank, titleOf, tokens } from "@/lib/search";

const LOST = "lost-deliveries", SIZE = "parcel-size", LAMP = 5;
const body = (id: string) => data.pages.find((p) => p.id === id)!.body;
const timesIn = (id: string, word: string) => tokens(`${titleOf[id]} ${body(id)}`).filter((t) => t === tokens(word)[0]).length;

export const BODY = { [LOST]: body(LOST), [SIZE]: body(SIZE) };
export const PARCEL_TIMES = { [LOST]: timesIn(LOST, "parcel"), [SIZE]: timesIn(SIZE, "parcel") };
const place = placeOf("meaning", LAMP);
/** The list for the lamp question, down to its right page. */
export const LAMP_LIST = { place, pages: rank("meaning", LAMP).slice(0, Math.max(3, place)).map((h) => h.page) };
export const VECTOR = { first: model.vector.first.slice(0, 5), size: model.vector.size };
