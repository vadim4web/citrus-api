import express from 'express';
import cors from 'cors';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const GITHUB_TOKEN = process.env.NODE_GITHUB_TOKEN;
const headers = {
  Authorization: `token ${GITHUB_TOKEN}`,
  Accept: 'application/vnd.github.v3+json'
};

// -------------------------
// Fetch repos
// -------------------------
app.get('/api/repos', async (req, res) => {
  const { username, repo } = req.query;
  try {
    if (repo) {
      const url = `https://api.github.com/repos/${username}/${repo}`;
      const resp = await axios.get(url, { headers });
      return res.json([resp.data]);
    } else {
      const url = `https://api.github.com/users/${username}/repos?per_page=100`;
      const resp = await axios.get(url, { headers });
      return res.json(resp.data);
    }
  } catch (e) {
    console.error(e.message);
    res.status(500).json({ error: e.message });
  }
});

// -------------------------
// Recursively fetch CSS files in a repo
// -------------------------
async function fetchCSSFiles(owner, repoName, path = '', branch = 'main') {
  const url = path
    ? `https://api.github.com/repos/${owner}/${repoName}/contents/${path}?ref=${branch}`
    : `https://api.github.com/repos/${owner}/${repoName}/contents/?ref=${branch}`;

  try {
    const resp = await axios.get(url, { headers });
    let files = [];

    for (const item of resp.data) {
      if (item.type === 'file' && item.name.endsWith('.css')) {
        files.push(item.download_url);
      } else if (item.type === 'dir') {
        const nested = await fetchCSSFiles(owner, repoName, item.path, branch);
        files.push(...nested);
      }
    }

    return files;
  } catch (e) {
    if (e.response?.status === 404) return [];
    throw e;
  }
}

// Endpoint to get all CSS files in a repo
app.get('/api/files', async (req, res) => {
  const { username, repo, branch } = req.query;
  try {
    const files = await fetchCSSFiles(username, repo, '', branch || 'main');
    res.json(files);
  } catch (e) {
    console.error(e.message);
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
