import { useState, useEffect } from "react";

export default function App() {
  const [moisture, setMoisture] = useState(null);
  const [temp, setTemp] = useState(null);
  const [light, setLight] = useState(null);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false); // toggle state
  const [configs, setConfigs] = useState({
    light: "Medium",
    temperature: "Medium",
    soil_moisture: "Medium",
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://192.168.137.144:8000/api/sensors/");
      const data = await res.json();
      setMoisture(data.Moisture);
      setLight(data.Lux);
      setTemp(data.Temp);
      setConfigs(data.configs)
    } catch (err) {
      console.error("Error fetching data:", err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData(); // initial fetch
  }, []);

  // Auto-refresh effect
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchData();
    }, 500); // every 0.5 seconds

    return () => clearInterval(interval); // cleanup on toggle off/unmount
  }, [autoRefresh]);

  const handleConfigChange = async (sensor, value) => {
    const updatedConfigs = { ...configs, [sensor]: value };
    setConfigs(updatedConfigs);

    try {
      await fetch("http://192.168.137.144:8000/api/configs/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedConfigs),
      });
      fetchData();
    } catch (err) {
      console.error("Failed to update threshold configs:", err);
    }
  };

  const renderDropdown = (sensor, label) => (
    <div style={{ marginBottom: 10 }}>
      <label style={{ fontWeight: "bold", marginRight: 5 }}>{label}:</label>
      <select
        value={configs[sensor]}
        onChange={(e) => handleConfigChange(sensor, e.target.value)}
        style={{ padding: 5 }}
      >
        <option value="Low">Low</option>
        <option value="Medium">Medium</option>
        <option value="High">High</option>
      </select>
    </div>
  );

  return (
    <div style={{ padding: 20 }}>
      <h1>Plant Dashboard</h1>

      <button onClick={fetchData} disabled={loading || autoRefresh}>
        {loading ? "Refreshing..." : "Refresh Data"}
      </button>

      <label style={{ marginLeft: 10 }}>
        <input
          type="checkbox"
          checked={autoRefresh}
          onChange={() => setAutoRefresh(!autoRefresh)}
        />{" "}
        Auto Refresh (0.5s)
      </label>

      <div>
        <h2>Moisture</h2>
        <p>{moisture ? `${moisture.Moisture.toFixed(1)}% - ${moisture.Status}` : "N/A"}</p>
        {renderDropdown("soil_moisture", "Soil Moisture Threshold")}
      </div>

      <div>
        <h2>Light</h2>
        <p>{light ? `${light.Lux.toFixed(1)} lux - ${light.Status}` : "N/A"}</p>
        {renderDropdown("light", "Light Threshold")}
      </div>

      <div>
        <h2>Temperature</h2>
        <p>{temp ? `${temp.Temp.toFixed(1)}°C - ${temp.Status}` : "N/A"}</p>
        {renderDropdown("temperature", "Temperature Threshold")}
      </div>
    </div>
  );
}
