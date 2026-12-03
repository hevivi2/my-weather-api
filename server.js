const express = require('express');
const cors = require('cors');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (resp) => {
      let data = '';
      resp.on('data', (chunk) => { data += chunk; });
      resp.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (err) {
          reject(new Error(`Invalid JSON from upstream: ${data.slice(0, 100)}`));
        }
      });
    }).on('error', (err) => {
      reject(err);
    });
  });
}

app.get('/api/weather', async (req, res) => {
  const city = (req.query.city || 'Toronto').trim();

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geoData = await fetchJson(geoUrl);

    if (!geoData.results || geoData.results.length === 0) {
      return res.status(404).json({ error: `City "${city}" not found` });
    }

    const place = geoData.results[0];

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,apparent_temperature&daily=temperature_2m_min,temperature_2m_max&timezone=auto`;
    const weatherData = await fetchJson(weatherUrl);

    if (!weatherData.current || !weatherData.daily) {
      return res.status(502).json({ error: 'Unexpected response from Open-Meteo', raw: weatherData });
    }

    res.json({
      location: `${place.name}, ${place.country}`,
      weather: {
        current_temp: weatherData.current.temperature_2m,
        feels_like: weatherData.current.apparent_temperature,
        min_temp: weatherData.daily.temperature_2m_min[0],
        max_temp: weatherData.daily.temperature_2m_max[0]
      }
    });

  } catch (error) {
    console.error('Weather API Error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch live weather data' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
