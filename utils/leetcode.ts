// Shapes of the LeetCode responses we read

// GET /submissions/detail/<id>/check/ (LeetCode polls this while judging)
export interface SubmissionCheck {
  state: string; // "PENDING" | "STARTED" | "SUCCESS"
  status_msg?: string; // "Accepted", "Wrong Answer", ...
}

export interface SubmissionDetails {
  code: string;
  runtimeDisplay: string;
  memoryDisplay: string;
  lang: { name: string };
  question: {
    questionFrontendId: string;
    title: string;
    titleSlug: string;
  };
}

// POST /graphql with the submissionDetails query
export interface SubmissionDetailsResponse {
  data?: { submissionDetails: SubmissionDetails | null };
  errors?: { message: string }[];
}
