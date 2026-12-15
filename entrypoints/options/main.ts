import "./style.css";
import { getSettings, saveSettings } from "@/utils/settings";

// getElementById returns a plain HTMLElement (or null): check it's the element we expect
function getElement<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) {
    throw new Error(`#${id} is missing or is not a ${type.name}`);
  }
  return element;
}

const tokenInput = getElement("token", HTMLInputElement);
const ownerInput = getElement("owner", HTMLInputElement);
const repoInput = getElement("repo", HTMLInputElement);
const toggleButton = getElement("toggle-token", HTMLButtonElement);
const statusText = getElement("status", HTMLSpanElement);
const form = getElement("form", HTMLFormElement);

// On load: fill the inputs with the saved values
void getSettings().then(({ token, owner, repo }) => {
  tokenInput.value = token;
  ownerInput.value = owner;
  repoInput.value = repo;
});

// Show / hide the token
toggleButton.addEventListener("click", () => {
  const hidden = tokenInput.type === "password";
  tokenInput.type = hidden ? "text" : "password";
  toggleButton.textContent = hidden ? "Hide" : "Show";
});

// On save (button click or Enter): write the values to storage
let hideStatusTimer: ReturnType<typeof setTimeout> | undefined;
form.addEventListener("submit", async (event: SubmitEvent) => {
  event.preventDefault();

  await saveSettings({
    token: tokenInput.value.trim(),
    owner: ownerInput.value.trim(),
    repo: repoInput.value.trim(),
  });

  statusText.classList.add("visible");
  clearTimeout(hideStatusTimer);
  hideStatusTimer = setTimeout(() => statusText.classList.remove("visible"), 2000);
});
