/** Whether this build has a login. `vite.config.ts` decides it from the keys. */
export const LOGIN: boolean = import.meta.env.VITE_LOGIN === "on";
