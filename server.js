const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const weatherDatabase = {
  toronto: { current_temp: 18.5, feels_like: 17.2, min_temp: 14.0, max_temp: 21.0 },
  london: { current_temp: 12.0, feels_like: 10.5, min_temp: 9.0, max_temp: 14.5 },
  tokyo: { current_temp: 22.3, feels_like: 23.0, min_temp: 19.0, max_temp: 25.0 }
};

app.get('/api/weather', (req, res) => {
  const cityQuery = (req.query.city || 'toronto').toLowerCase();
  const data = weatherDatabase[cityQuery];

  if (data) {
    res.json({
      location: req.query.city || 'Toronto',
      weather: data
    });
  } else {
    res.status(404).json({ error: 'City not found' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
