import type { SubmissionCheck } from "@/utils/leetcode";
import type { AcceptedMessage } from "@/utils/messages";

// Runs inside LeetCode's own page (MAIN world).
// It can see the page's fetch calls, but it CANNOT use browser.* / chrome.* APIs.
export default defineContentScript({
  matches: ["https://leetcode.com/*"],
  world: "MAIN",
  runAt: "document_start",
  main() {
    const originalFetch = window.fetch;

    window.fetch = async (
      ...args: Parameters<typeof fetch>
    ): Promise<Response> => {
      // Let LeetCode's request go through normally
      const response = await originalFetch(...args);

      // args[0] can be a string, a URL object or a Request object
      const input = args[0];
      const url = input instanceof Request ? input.url : String(input);
      const submissionId = url.match(
        /\/submissions\/detail\/(\d+)\/(?:v\d+\/)?check/,
      )?.[1];

      if (submissionId) {
        // A Response body can only be read once, and LeetCode needs to read it too,
        // so we read a copy
        response
          .clone()
          .json()
          .then((check: SubmissionCheck) => {
            if (check.state === "SUCCESS" && check.status_msg === "Accepted") {
              const message: AcceptedMessage = {
                type: "LC_ACCEPTED",
                submissionId,
              };
              window.postMessage(message, location.origin); // only deliver to this same page
            }
          })
          .catch(() => {}); // never break LeetCode if something goes wrong here
      }

      // Give LeetCode its response as if nothing happened
      return response;
    };
  },
});
