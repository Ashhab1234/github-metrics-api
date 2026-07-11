require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();

// Middleware
app.use(cors()); // Allow frontend to connect
app.use(express.json()); // Allow server to read JSON data

// Set up the Axios client with your secret GitHub token
const githubAPI = axios.create({
    baseURL: 'https://api.github.com',
    headers: {
        Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github.v3+json'
    }
});

// The main endpoint the frontend will call
// A simple test route for the home page
app.get('/', (req, res) => {
    res.send('GitHub Metrics API is successfully running!');
});
app.get('/api/metrics/:username', async (req, res) => {
    try {
        const { username } = req.params;

        // Fetch the raw repository list from GitHub
        const response = await githubAPI.get(`/users/${username}/repos?per_page=100&sort=updated`);
        const rawRepos = response.data;

        // Data Aggregation: Transform the raw data into our clean Dashboard format
        const cleanRepos = rawRepos.map(repo => ({
            id: repo.id,
            name: repo.name,
            description: repo.description,
            stars: repo.stargazers_count,
            language: repo.language,
            url: repo.html_url
        }));

        // Calculate a quick metric: Total Stars across all repos
        const totalStars = cleanRepos.reduce((sum, repo) => sum + repo.stars, 0);

        // Send the clean, structured data back to the React frontend
        res.json({
            user: username,
            totalStars: totalStars,
            repositories: cleanRepos
        });

    } catch (error) {
        console.error("Error fetching GitHub data:", error.message);
        // If the user isn't found, send a 404 error back to the frontend
        if (error.response && error.response.status === 404) {
            return res.status(404).json({ error: "GitHub user not found" });
        }
        res.status(500).json({ error: "Internal Server Error" });
    }
});

// Start the server (Bypassed by Vercel in production)
if (process.env.NODE_ENV !== 'production') {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log(`Backend API running locally on http://localhost:${PORT}`);
    });
}

// Vercel requires us to export the app
module.exports = app;