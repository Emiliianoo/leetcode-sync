// Shapes of the GitHub Contents API responses we read

// GET /repos/{owner}/{repo}/contents/{path} for a file (only the field we use)
export interface GitHubFile {
  sha: string;
}

// Body GitHub sends with 4xx/5xx responses
export interface GitHubError {
  message?: string;
}

// PUT /repos/{owner}/{repo}/contents/{path}
export interface GitHubPutFileBody {
  message: string;
  content: string; // base64
  sha?: string; // required when the file already exists
}
