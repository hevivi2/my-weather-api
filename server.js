const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/api/weather', async (req, res) => {
  const city = (req.query.city || 'Toronto').trim();

  try {
    // 1. Convert the city name into latitude & longitude
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geoResponse = await fetch(geoUrl);
    const geoData = await geoResponse.json();

    if (!geoData.results || geoData.results.length === 0) {
      return res.status(404).json({ error: `City "${city}" not found` });
    }

    const place = geoData.results[0];

    // 2. Fetch live current temperature, feels-like, and daily min/max from Open-Meteo
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,apparent_temperature&daily=temperature_2m_min,temperature_2m_max&timezone=auto`;
    const weatherResponse = await fetch(weatherUrl);
    const weatherData = await weatherResponse.json();

    // 3. Send back the exact JSON structure your Android app expects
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
    res.status(500).json({ error: 'Failed to fetch live weather data' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
