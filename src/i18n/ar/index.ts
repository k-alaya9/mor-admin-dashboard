import { common } from "./common";
import { matches } from "./matches";
import { rooms } from "./rooms";
import { dashboard } from "./dashboard";
import { users } from "./users";
import { tournaments } from "./tournaments";
import { settings } from "./settings";
import { admin } from "./admin";
import { personas } from "./personas";
import { store } from "./store";
import { billing } from "./billing";

/** Arabic dictionary, merged from one file per area. Keys are the English text. */
export const ar: Record<string, string> = {
  ...common,
  ...dashboard,
  ...matches,
  ...rooms,
  ...users,
  ...tournaments,
  ...settings,
  ...admin,
  ...personas,
  ...store,
  ...billing,
};
