import fetch from "node-fetch";

export default async function handler(req, res) {
  const { username, repo } = req.query;
  const token = process.env.GITHUB_TOKEN; // store token in Vercel env

  try {
    let url;

    if (repo) {
      url = `https://api.github.com/repos/${username}/${repo}`;
    } else {
      url = `https://api.github.com/users/${username}/repos?per_page=100`;
    }

    const response = await fetch(url, {
      headers: {
        Authorization: token ? `Bearer ${token}` : undefined,
        Accept: "application/vnd.github.v3+json",
      },
    });

    if (!response.ok) {
      const text = await response.text();
      return res.status(response.status).json({ error: text });
    }

    const data = await response.json();
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
