#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <ArduinoJson.h> // Anda perlu menginstal library ArduinoJson
#include <DHT.H>

#define DHTPIN 2
#define DHTTYPE DHT11

DHT dht(DHTPIN, DHTTYPE);

// --- KONEKSI WIFI ---
const char* ssid = "REZA";
const char* password = "grey1234";

// --- ENDPOINT FLASK ---
const char* flaskHost = "192.168.1.13"; // ❗ Ganti dengan IP lokal komputer Flask Anda
const int flaskPort = 5000;
const char* flaskEndpoint = "/api/data/suhu";

// --- FUNGSI SETUP ---
void setup() {
  Serial.begin(9600);
  WiFi.begin(ssid, password);

  Serial.print("Menghubungkan ke WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\n✅ Terhubung!");
  Serial.print("IP Lokal ESP: ");
  Serial.println(WiFi.localIP());

  dht.begin();
}

// --- FUNGSI KIRIM HTTP POST ---
void kirimDataKeFlask(float suhu) {
  if (WiFi.status() == WL_CONNECTED) {
    WiFiClient client;
    HTTPClient http;

    // Buat URL lengkap
    String serverUrl = "http://";
    serverUrl += flaskHost;
    serverUrl += ":";
    serverUrl += flaskPort;
    serverUrl += flaskEndpoint;

    // Inisialisasi HTTP
    http.begin(client, serverUrl);
    http.addHeader("Content-Type", "application/json");

    // Buat JSON Payload
    StaticJsonDocument<100> doc;
    doc["suhu"] = suhu;
    String jsonString;
    serializeJson(doc, jsonString);

    Serial.print("Mengirim: ");
    Serial.println(jsonString);

    // Kirim request POST
    int httpResponseCode = http.POST(jsonString);

    if (httpResponseCode > 0) {
      Serial.print("Kode Response HTTP: ");
      Serial.println(httpResponseCode);
      // Baca response dari Flask (jika perlu)
      String response = http.getString();
      // Serial.println(response);
    } else {
      Serial.print("❌ Gagal mengirim POST. Error: ");
      Serial.println(http.errorToString(httpResponseCode));
    }

    http.end(); // Tutup koneksi
  }
}
// --- FUNGSI UTAMA LOOP ---
void loop(){  
float suhu = dht.readTemperature(); // Baca suhu dari sensor

if (isnan(suhu)) {
  Serial.println("Gagal membaca sensor!");
  return; // keluar kalau gagal baca
}

kirimDataKeFlask(suhu);
delay(10000);
}

// #include <Arduino.h> // Header dasar PlatformIO/Arduino
// #include <DHT.h>       // Library sensor DHT
// #include <DHT_U.h>     // Library Adafruit Unified Sensor

// // --- KONFIGURASI SENSOR ---
// #define DHTPIN 2      // Ganti dengan pin GPIO yang terhubung ke data sensor DHT (Misal: D2 di NodeMCU)
// #define DHTTYPE DHT11  // Ganti DHT11 dengan DHT22 jika menggunakan sensor DHT22

// // Inisialisasi objek sensor DHT
// DHT dht(DHTPIN, DHTTYPE);

// void setup() {
//   // Mulai komunikasi Serial untuk menampilkan hasil di terminal
//   Serial.begin(9600); 
//   Serial.println("\n--- DHT Sensor Test ---");
//   Serial.print("Mencoba membaca sensor di Pin: ");
//   Serial.println(DHTPIN);
  
//   // Memulai sensor DHT
//   dht.begin();
// }

// void loop() {
//   // Tunggu 5 detik antara pembacaan (minimal 2 detik untuk DHT11)
//   delay(5000); 

//   // --- BACA KELEMBABAN & SUHU ---
//   float h = dht.readHumidity();    // Baca kelembaban
//   float t = dht.readTemperature(); // Baca suhu dalam Celsius

//   // --- Cek apakah pembacaan gagal (data NaN) ---
//   if (isnan(h) || isnan(t)) {
//     Serial.println("❌ Gagal membaca dari sensor DHT! Cek wiring.");
//     return; // Keluar dari loop tanpa memproses data
//   }

//   // --- TAMPILKAN HASIL SUHU DAN KELEMBABAN ---
//   Serial.print("✅ Suhu Terdeteksi: ");
//   Serial.print(t);
//   Serial.print(" *C");
  
//   Serial.print(" | Kelembaban: ");
//   Serial.print(h);
//   Serial.println(" %");
// }