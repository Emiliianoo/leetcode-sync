import "./style.css";

const tokenInput = document.getElementById("token") as HTMLInputElement;
const ownerInput = document.getElementById("owner") as HTMLInputElement;
const repoInput = document.getElementById("repo") as HTMLInputElement;
const toggleButton = document.getElementById("toggle-token") as HTMLButtonElement;
const statusText = document.getElementById("status") as HTMLSpanElement;
const form = document.getElementById("form") as HTMLFormElement;

// On load: fill the inputs with the saved values
browser.storage.local.get(["token", "owner", "repo"]).then((data) => {
  tokenInput.value = (data.token as string | undefined) ?? "";
  ownerInput.value = (data.owner as string | undefined) ?? "";
  repoInput.value = (data.repo as string | undefined) ?? "";
});

// Show / hide the token
toggleButton.addEventListener("click", () => {
  const hidden = tokenInput.type === "password";
  tokenInput.type = hidden ? "text" : "password";
  toggleButton.textContent = hidden ? "Hide" : "Show";
});

// On save (button click or Enter): write the values to storage
let hideStatusTimer: ReturnType<typeof setTimeout> | undefined;
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  await browser.storage.local.set({
    token: tokenInput.value.trim(),
    owner: ownerInput.value.trim(),
    repo: repoInput.value.trim(),
  });

  statusText.classList.add("visible");
  clearTimeout(hideStatusTimer);
  hideStatusTimer = setTimeout(() => statusText.classList.remove("visible"), 2000);
});
