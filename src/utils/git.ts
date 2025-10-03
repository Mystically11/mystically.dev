interface CommitData {
  commit: {
    committer: {
      date: string;
    };
  };
}

function getRelativeTime(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return `${diffInSeconds} second${diffInSeconds !== 1 ? "s" : ""} ago`;
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} minute${diffInMinutes !== 1 ? "s" : ""} ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours !== 1 ? "s" : ""} ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays} day${diffInDays !== 1 ? "s" : ""} ago`;
  }

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return `${diffInWeeks} week${diffInWeeks !== 1 ? "s" : ""} ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} month${diffInMonths !== 1 ? "s" : ""} ago`;
  }

  const diffInYears = Math.floor(diffInDays / 365);
  return `${diffInYears} year${diffInYears !== 1 ? "s" : ""} ago`;
}

export async function getLastCommitRelativeTime(): Promise<string> {
  const token = import.meta.env.GITTY_TOKEN;
  const apiUrl = import.meta.env.GITTY_URL;
  const owner = import.meta.env.GITTY_USER;
  const repo = import.meta.env.GITTY_REPO;

  if (!token || !apiUrl || !owner || !repo) {
    console.warn("Gitty env variables are missing!");
    return "Unknown";
  }

  try {
    const response = await fetch(
      `${apiUrl}/repos/${owner}/${repo}/commits?limit=1`,
      {
        headers: {
          Authorization: `token ${token}`,
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      console.error("Failed to fetch commits:", response.statusText);
      return "Unknown";
    }

    const commits: CommitData[] = await response.json();

    if (commits.length === 0) {
      return "Unknown";
    }

    const commitDate = new Date(commits[0].commit.committer.date);
    return getRelativeTime(commitDate);
  } catch (error) {
    console.error("Error fetching last commit:", error);
    return "unknown";
  }
}
