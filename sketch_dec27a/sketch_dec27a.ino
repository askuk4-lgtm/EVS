
#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <DHT.h>
#include <U8g2lib.h>

const char* ssid = "BH_STUDENT";
const char* password = "Bmsit1234";

const char* serverURL =
  "http://172.16.43.217:8000/api/telemetry/ingest";

#define DHT_PIN 4
#define DHT_TYPE DHT22

DHT dht(DHT_PIN, DHT_TYPE);

U8G2_SH1106_128X64_NONAME_F_HW_I2C oled(
  U8G2_R0, U8X8_PIN_NONE
);

unsigned long lastUpdate = 0;

void setup() {
  Serial.begin(115200);

  Wire.begin(21, 22);
  oled.begin();
  dht.begin();

  randomSeed(micros());

  oled.clearBuffer();
  oled.setFont(u8g2_font_6x10_tf);
  oled.drawStr(15, 30, "CONNECTING WIFI");
  oled.sendBuffer();

  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("\nWiFi connected!");
  Serial.println(WiFi.localIP());
}

void loop() {
  if (millis() - lastUpdate < 2000) return;
  lastUpdate = millis();

  float temperature = dht.readTemperature();
  float humidity = dht.readHumidity();

  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("DHT22 read failed");
    return;
  }

  // Simulated dust value, 10 to 89
  int dustDemo = random(10, 90);

  // Illustrative AQI only
  int aqi = constrain(dustDemo * 2, 0, 500);

  const char* category =
    aqi <= 50 ? "good" :
    aqi <= 100 ? "moderate" :
    aqi <= 150 ? "warning" : "high";

  // OLED
  oled.clearBuffer();
  oled.setFont(u8g2_font_6x10_tf);

  oled.drawStr(2, 10, "AERONICS");
  oled.drawStr(87, 10, "LIVE");
  oled.drawHLine(0, 14, 128);

  oled.drawStr(2, 29, "TEMP:");
  oled.setCursor(48, 29);
  oled.print(temperature, 1);
  oled.print(" C");

  oled.drawStr(2, 43, "HUMID:");
  oled.setCursor(48, 43);
  oled.print(humidity, 1);
  oled.print(" %");

  oled.drawStr(2, 58, "DUST DEMO:");
  oled.setCursor(75, 58);
  oled.print(dustDemo);

  oled.sendBuffer();

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi disconnected");
    return;
  }

  String json = "{";
  json += "\"device_id\":\"AER-ESP32-01\",";
  json += "\"timestamp\":" + String((unsigned long long) (time(nullptr) * 1000ULL)) + ",";
  json += "\"dust_adc_raw\":0,";
  json += "\"dust_estimate_ug_m3\":" + String(dustDemo) + ",";
  json += "\"temperature_c\":" + String(temperature, 1) + ",";
  json += "\"relative_humidity_pct\":" + String(humidity, 1) + ",";
  json += "\"aqi_value\":" + String(aqi) + ",";
  json += "\"aqi_source\":\"simulated_estimate\",";
  json += "\"filter_status\":\"off\",";
  json += "\"buzzer_status\":\"off\",";
  json += "\"operating_mode\":\"automatic\",";
  json += "\"sensor_quality\":\"degraded\",";
  json += "\"aqi_category\":\"" + String(category) + "\",";
  json += "\"ambient_estimate_ug_m3\":" + String(dustDemo) + ",";
  json += "\"pre_filtration_aqi\":" + String(aqi) + ",";
  json += "\"post_filtration_aqi\":" + String(aqi) + ",";
  json += "\"manual_override\":false,";
  json += "\"smoke_anomaly_active\":false";
  json += "}";

  HTTPClient http;
  http.begin(serverURL);
  http.addHeader("Content-Type", "application/json");

  int response = http.POST(json);

  Serial.print("HTTP response: ");
  Serial.println(response);
  Serial.println(json);

  http.end();
}
