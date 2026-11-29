import { defineStore } from "pinia";

/** Marcado quando a API responde 402 `account_suspended` numa rota do workspace. */
export const useBillingSuspensionStore = defineStore("billingSuspension", {
  state: () => ({
    flagged: false,
  }),
  actions: {
    flag() {
      this.flagged = true;
    },
    clear() {
      this.flagged = false;
    },
  },
});
