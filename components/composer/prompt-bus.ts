/*
  Lets any button on the page talk to the composer: fill it with an
  example prompt, open the email step, or just bring it into view.
*/
export const PROMPT_EVENT = "opendes:prompt";

export type PromptDetail = {
  text?: string;
  action?: "write" | "email";
  scroll?: boolean;
};

export function sendPrompt(detail: PromptDetail) {
  window.dispatchEvent(new CustomEvent<PromptDetail>(PROMPT_EVENT, { detail }));
}
