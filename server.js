const express = require('express');
const cors = require('cors');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const cache = {};
const CACHE_TTL = 10 * 60 * 1000;

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const options = {
      headers: {
        'User-Agent': 'MyWeatherAndroidApp/1.0'
      }
    };
    https.get(url, options, (resp) => {
      let data = '';
      resp.on('data', (chunk) => { data += chunk; });
      resp.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (err) {
          reject(new Error('City not found or invalid response'));
        }
      });
    }).on('error', (err) => {
      reject(err);
    });
  });
}

app.get('/api/weather', async (req, res) => {
  const city = (req.query.city || 'Toronto').trim();
  const cacheKey = city.toLowerCase();

  if (cache[cacheKey] && Date.now() - cache[cacheKey].timestamp < CACHE_TTL) {
    return res.json(cache[cacheKey].payload);
  }

  try {
    const weatherUrl = `https://wttr.in/${encodeURIComponent(city)}?format=j1`;
    const data = await fetchJson(weatherUrl);

    if (!data.current_condition || !data.weather) {
      return res.status(404).json({ error: `City "${city}" not found` });
    }

    const current = data.current_condition[0];
    const today = data.weather[0];
    const area = data.nearest_area && data.nearest_area[0];

    const cityName = area ? area.areaName[0].value : city;
    const countryName = area ? area.country[0].value : '';

    const payload = {
      location: countryName ? `${cityName}, ${countryName}` : cityName,
      weather: {
        current_temp: parseFloat(current.temp_C),
        feels_like: parseFloat(current.FeelsLikeC),
        min_temp: parseFloat(today.mintempC),
        max_temp: parseFloat(today.maxtempC)
      }
    };

    // Save to cache
    cache[cacheKey] = { timestamp: Date.now(), payload };

    res.json(payload);

  } catch (error) {
    console.error('Weather API Error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch live weather data' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
