import { useState, useEffect } from "react";

export default function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]); // 5-day forecast
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState("metric");
  const [darkMode, setDarkMode] = useState(
    localStorage.getItem("theme") === "dark"
  );

  const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;

  useEffect(() => {
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  // Auto detect location
  useEffect(() => {
    getLocationWeather();
  }, [unit]);

  async function getLocationWeather() {
    if (!navigator.geolocation) {
      setError("❌ Geolocation not supported by your browser");
      return;
    }

    setLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=${unit}`
          );
          if (!res.ok) throw new Error("❌ Unable to fetch location weather");
          const data = await res.json();
          setWeather(data);
          setCity(data.name);

          // Fetch 5-day forecast
          fetchForecastByCoords(latitude, longitude);
        } catch (err) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setError("⚠️ Please allow location access");
      }
    );
  }

  async function fetchWeather() {
    if (!city.trim()) {
      setError("⚠️ Please enter a city name");
      return;
    }

    setLoading(true);
    setError("");
    setWeather(null);
    setForecast([]);

    try {
      const res = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
          city
        )}&appid=${API_KEY}&units=${unit}`
      );

      if (!res.ok) {
        if (res.status === 404) throw new Error("❌ City not found");
        if (res.status === 429) throw new Error("⚠️ API limit exceeded");
        if (res.status === 401) throw new Error("🔑 Invalid API Key (401)");
        throw new Error(`Server error: ${res.status}`);
      }

      const data = await res.json();
      setWeather(data);

      // Fetch forecast by city
      fetchForecastByCity(city);
    } catch (err) {
      setError(err.message || "❌ Network error");
    } finally {
      setLoading(false);
    }
  }

  async function fetchForecastByCity(cityName) {
    try {
      const res = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(
          cityName
        )}&appid=${API_KEY}&units=${unit}`
      );
      const data = await res.json();
      processForecast(data);
    } catch (err) {
      console.log(err);
    }
  }

  async function fetchForecastByCoords(lat, lon) {
    try {
      const res = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${unit}`
      );
      const data = await res.json();
      processForecast(data);
    } catch (err) {
      console.log(err);
    }
  }

  // Process 5-day forecast to show one item per day (12:00 PM)
  function processForecast(data) {
    const daily = data.list.filter((item) => item.dt_txt.includes("12:00:00"));
    setForecast(daily.slice(0, 5));
  }

  const toggleUnit = () =>
    setUnit((prev) => (prev === "metric" ? "imperial" : "metric"));
  const toggleTheme = () => setDarkMode((prev) => !prev);

  const getBackground = () => {
    if (darkMode) return "linear-gradient(to right, #141e30, #243b55)";
    if (!weather) return "linear-gradient(to right, #89f7fe, #66a6ff)";
    const main = weather.weather?.[0]?.main?.toLowerCase();
    if (main.includes("rain")) return "linear-gradient(to right, #00c6fb, #005bea)";
    if (main.includes("cloud")) return "linear-gradient(to right, #bdc3c7, #2c3e50)";
    if (main.includes("clear")) return "linear-gradient(to right, #fbc2eb, #a6c1ee)";
    if (main.includes("snow")) return "linear-gradient(to right, #e0eafc, #cfdef3)";
    return "linear-gradient(to right, #89f7fe, #66a6ff)";
  };

  return (
    <div
      style={{
        ...styles.container,
        background: getBackground(),
        color: darkMode ? "#e0e0e0" : "white",
      }}
    >
      {/* Theme Toggle */}
      <button onClick={toggleTheme} style={styles.themeButton}>
        {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
      </button>

      <h1 style={styles.title}>🌤️ Weather Info Dashboard</h1>

      <div style={styles.searchBox}>
        <input
          type="text"
          placeholder="Enter city name"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          style={{
            ...styles.input,
            background: darkMode ? "#333" : "white",
            color: darkMode ? "#fff" : "#000",
          }}
        />
        <button onClick={fetchWeather} style={styles.button}>
          Get Weather
        </button>
        <button onClick={getLocationWeather} style={styles.locationButton}>
          📍 Detect My Location
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div style={{ marginTop: 30 }}>
          <div className="spinner"></div>
          <p>Fetching latest weather...</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{ marginTop: 20 }}>
          <p style={{ color: "red", fontWeight: "bold" }}>{error}</p>
        </div>
      )}

      {/* Current Weather */}
      {weather && (
        <div
          style={{
            ...styles.card,
            background: darkMode
              ? "rgba(255,255,255,0.1)"
              : "rgba(255, 255, 255, 0.2)",
            color: darkMode ? "#fff" : "#000",
          }}
        >
          <h2>
            {weather.name}, {weather.sys?.country}
          </h2>
          <img
            src={`https://openweathermap.org/img/wn/${weather.weather?.[0]?.icon}@2x.png`}
            alt="icon"
          />
          <h3>{weather.weather?.[0]?.main}</h3>
          <p>
            🌡️ Temp: {weather.main?.temp}° {unit === "metric" ? "C" : "F"}
          </p>
          <p>💧 Humidity: {weather.main?.humidity}%</p>
          <p>
            🌬️ Wind: {weather.wind?.speed} {unit === "metric" ? "m/s" : "mph"}
          </p>
          <p style={{ fontStyle: "italic" }}>
            "{weather.weather?.[0]?.description}"
          </p>

          <button onClick={toggleUnit} style={styles.toggleButton}>
            Switch to {unit === "metric" ? "°F" : "°C"}
          </button>
        </div>
      )}

      {/* 5-Day Forecast */}
      {forecast.length > 0 && (
        <div style={styles.forecastContainer}>
          <h2>📅 5-Day Forecast</h2>
          <div style={styles.forecastGrid}>
            {forecast.map((f, idx) => (
              <div
                key={idx}
                style={{
                  ...styles.forecastCard,
                  background: darkMode
                    ? "rgba(255,255,255,0.1)"
                    : "rgba(255,255,255,0.2)",
                }}
              >
                <p>{new Date(f.dt_txt).toLocaleDateString(undefined, { weekday: 'short', month:'short', day:'numeric' })}</p>
                <img
                  src={`https://openweathermap.org/img/wn/${f.weather[0].icon}@2x.png`}
                  alt="icon"
                  width={50}
                />
                <p>{f.weather[0].main}</p>
                <p>
                  {f.main.temp}° {unit === "metric" ? "C" : "F"}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Spinner CSS */}
      <style>
        {`
          .spinner {
            border: 6px solid #f3f3f3;
            border-top: 6px solid #3498db;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            animation: spin 1s linear infinite;
            margin: 0 auto;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
}

// 🎨 Styles
const styles = {
  container: {
    fontFamily: "Poppins, sans-serif",
    textAlign: "center",
    padding: "30px",
    minHeight: "100vh",
    transition: "background 0.5s ease-in-out, color 0.5s",
  },
  title: {
    fontSize: "2rem",
    marginBottom: "20px",
  },
  searchBox: {
    marginBottom: "20px",
  },
  input: {
    padding: "10px",
    fontSize: "16px",
    width: "220px",
    marginRight: "10px",
    borderRadius: "5px",
    border: "none",
    outline: "none",
  },
  button: {
    padding: "10px 15px",
    fontSize: "16px",
    background: "#ff8c00",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    marginRight: "10px",
  },
  locationButton: {
    padding: "10px 15px",
    fontSize: "16px",
    background: "#3498db",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
  retryButton: {
    padding: "8px 12px",
    fontSize: "15px",
    background: "#ff4444",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    marginTop: "8px",
  },
  toggleButton: {
    marginTop: "15px",
    padding: "8px 12px",
    background: "#4caf50",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
  card: {
    padding: "20px",
    borderRadius: "15px",
    display: "inline-block",
    backdropFilter: "blur(10px)",
    boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
    animation: "fadeIn 1s ease-in-out",
  },
  themeButton: {
    position: "absolute",
    top: "20px",
    right: "20px",
    background: "#222",
    color: "#fff",
    border: "none",
    padding: "8px 12px",
    borderRadius: "8px",
    cursor: "pointer",
  },
  forecastContainer: {
    marginTop: "30px",
  },
  forecastGrid: {
    display: "flex",
    justifyContent: "center",
    gap: "15px",
    flexWrap: "wrap",
  },
  forecastCard: {
    padding: "10px",
    borderRadius: "10px",
    minWidth: "100px",
  },
};
