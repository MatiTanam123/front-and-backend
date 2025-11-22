import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import axios from 'axios'; // Import wajib untuk pengambilan data API

// GANTI jika Anda menggunakan Ngrok/URL publik
const SERVER_URL = 'http://127.0.0.1:5000'; 
const API_HISTORIS_URL = `${SERVER_URL}/api/data/historis`; // Endpoint untuk data dari MySQL

// --- FUNGSI UTILITY (DI LUAR KOMPONEN) ---

// Fungsi untuk memformat waktu
const formatTime = (timestamp) => {
    try {
        if (typeof timestamp === 'string' && timestamp.includes(':')) {
            const today = new Date().toISOString().split('T')[0];
            return new Date(`${today}T${timestamp}`).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        }
        return new Date(timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (e) {
        return timestamp;
    }
};

// Fungsi untuk menentukan style warna berdasarkan nilai suhu (WAJIB DITARUH DI LUAR FUNGSI SuhuDashboard)
const getSuhuStyle = (value) => {
    if (value === null) return { 
        colorClass: 'text-gray-400', 
        ringClass: 'ring-gray-300', 
        barColor: 'bg-gray-400', 
        statusText: 'MEMUAT',
        statusColor: 'text-gray-400',
        statusBg: 'bg-gray-700'
    };
    if (value > 35) return { 
        colorClass: 'text-red-500', 
        ringClass: 'ring-red-500', 
        barColor: 'bg-red-500', 
        statusText: 'KRITIS', 
        statusColor: 'text-red-400',
        statusBg: 'bg-red-900/50'
    };
    if (value > 30) return { 
        colorClass: 'text-yellow-500', 
        ringClass: 'ring-yellow-500', 
        barColor: 'bg-yellow-500', 
        statusText: 'PANAS (PERINGATAN)',
        statusColor: 'text-yellow-400',
        statusBg: 'bg-yellow-900/50'
    }; 
    if (value >= 25) return { 
        colorClass: 'text-green-500', 
        ringClass: 'ring-green-500', 
        barColor: 'bg-green-500', 
        statusText: 'NORMAL (OPTIMAL)',
        statusColor: 'text-green-400',
        statusBg: 'bg-green-900/50'
    };
    return { 
        colorClass: 'text-blue-500', 
        ringClass: 'ring-blue-500', 
        barColor: 'bg-blue-500', 
        statusText: 'DINGIN (NORMAL BAWAH)',
        statusColor: 'text-blue-400',
        statusBg: 'bg-blue-900/50'
    };
};


function SuhuDashboard() {
    // State untuk menyimpan data
    const [suhu, setSuhu] = useState(null);
    const [historisData, setHistorisData] = useState([]); 
    const [status, setStatus] = useState('Menghubungkan...');
    
    // --- FUNGSI MENGAMBIL DATA HISTORIS DARI MYSQL (VIA FLASK) ---
    const fetchHistoricalData = async () => {
        try {
            const response = await axios.get(API_HISTORIS_URL); 
            
            if (response.data && response.data.length > 0) {
                // Konversi nilai suhu menjadi float sebelum disimpan di state
                const formattedData = response.data.map(item => ({
                    ...item,
                    suhu: parseFloat(item.suhu),
                }));
                
                // Set data historis untuk ditampilkan di log
                setHistorisData(formattedData); 
                
                // Set suhu aktif ke data terbaru (item pertama)
                setSuhu(formattedData[0].suhu);
            }
        } catch (error) {
            console.error("Gagal mengambil data historis:", error);
            // Error ini mungkin karena server Flask belum berjalan atau CORS
        }
    };
    
    useEffect(() => {
        // 1. Panggil fungsi pengambilan data historis saat komponen dimuat
        fetchHistoricalData(); 
        
        // 2. Setup Koneksi Real-Time Socket.IO
        const socket = io(SERVER_URL);
        
        socket.on('connect', () => {
            setStatus('✅ Terhubung ke Server Real-Time');
        });

        // Mendengarkan data baru (suhu_update) dari server Flask
        socket.on('suhu_update', (data) => {
            const currentSuhu = parseFloat(data.suhu);
            setSuhu(currentSuhu);
            
            setHistorisData(prevData => {
                const newDataEntry = {...data, suhu: currentSuhu};
                // Tambahkan data baru di awal array
                const newData = [newDataEntry, ...prevData];
                // Hanya simpan 100 log terbaru
                return newData.slice(0, 100); 
            }); 
        });

        socket.on('disconnect', () => {
            setStatus('❌ Koneksi terputus.');
        });
        
        // Cleanup: Tutup koneksi saat komponen dilepas
        return () => {
            socket.disconnect();
        };
    }, []); 

    // --- LOGIC DISPLAY ---
    const { colorClass, ringClass, statusText, statusColor, statusBg } = getSuhuStyle(suhu);
    const latestTimestamp = historisData.length > 0 ? historisData[0].timestamp : null;

    return (
        <div className="p-4 sm:p-8 bg-gray-800 min-h-screen font-inter">
            <div className="max-w-5xl mx-auto bg-gray-900 shadow-2xl rounded-2xl p-6 sm:p-10 border border-gray-700/50">
                
                {/* Header dan Status */}
                <header className="text-center mb-10 border-b border-gray-700 pb-4">
                    <h1 className="text-4xl font-extrabold text-gray-50 tracking-wider">
                        🔬 IoT Temperature Monitoring System
                    </h1>
                    <p className="mt-3 text-sm font-medium text-gray-400">
                        <span className="font-semibold text-gray-300">Server Status: </span>
                        <span className={status.includes('✅') ? 'text-green-500 font-bold' : 'text-red-500'}>{status}</span>
                    </p>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    
                    {/* Kolom 1: Suhu Real-Time (Visual Utama) */}
                    <div className="lg:col-span-1 flex flex-col items-center justify-center p-8 bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-700">
                        <h3 className="text-xl font-light text-gray-300 mb-4 tracking-widest">SUHU AKTUAL</h3>
                        
                        {/* Indikator Suhu Besar */}
                        <div className={`p-10 rounded-full border-4 ${ringClass} border-opacity-30 shadow-2xl transition-all duration-500 transform hover:scale-[1.02] bg-gray-800`}>
                            <div className={`text-8xl font-thin ${colorClass} text-center leading-none drop-shadow-lg`}>
                                {suhu !== null ? (
                                    <>
                                        {suhu.toFixed(1)}
                                        <span className="text-4xl align-top">°C</span>
                                    </>
                                ) : (
                                    <span className="text-4xl text-gray-500">INIT</span>
                                )}
                            </div>
                        </div>

                        <p className="mt-8 text-sm text-gray-500 italic">
                            {suhu !== null ? `Pembacaan terakhir: ${formatTime(latestTimestamp)}` : 'Menunggu data sensor pertama...'}
                        </p>
                    </div>
                    
                    {/* Kolom 2: Status Zona Suhu */}
                    <div className="lg:col-span-1 flex flex-col items-center justify-center p-8 bg-gray-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-700">
                        <h3 className="text-xl font-light text-gray-300 mb-4 tracking-widest">ZONA SUHU</h3>
                        
                        <div className={`w-full py-8 text-center rounded-xl shadow-inner ${statusBg} border border-gray-700`}>
                            <p className="text-xl font-medium text-gray-300 mb-2">Status Saat Ini:</p>
                            <span className={`text-3xl font-extrabold ${statusColor} tracking-wider`}>
                                {statusText}
                            </span>
                        </div>

                        <div className="mt-6 w-full text-center text-sm text-gray-400">
                            <p className="font-semibold">Batas Suhu (Threshold):</p>
                            <ul className="list-disc list-inside text-left mx-auto max-w-fit mt-2 space-y-1">
                                <li className="text-blue-400">Dingin: {'<'} 25°C</li>
                                <li className="text-green-400">Normal: 25°C - 30°C</li>
                                <li className="text-yellow-400">Panas: 30°C - 35°C</li>
                                <li className="text-red-400">Kritis: {'>'} 35°C</li>
                            </ul>
                        </div>
                    </div>

                    {/* Kolom 3: Log Data Historis */}
                    <div className="lg:col-span-1 bg-gray-800 p-6 rounded-2xl shadow-xl border border-gray-700">
                        <div className="flex justify-between items-center mb-4 border-b border-gray-700 pb-2">
                            <h3 className="text-xl font-semibold text-gray-300">Riwayat Log Data</h3>
                            <span className="text-sm font-light text-gray-400">Total Log: {historisData.length}</span>
                        </div>
                        
                        <div className="h-[400px] lg:h-[450px] overflow-y-auto space-y-1 pr-2 custom-scrollbar">
                            {historisData.length > 0 ? (
                                <div className="divide-y divide-gray-700">
                                    {historisData.map((item, index) => {
                                        const { colorClass: itemColorClass, barColor } = getSuhuStyle(item.suhu);
                                        return (
                                            <div 
                                                key={index} 
                                                className={`flex justify-between items-center py-2 px-3 transition-colors duration-150 rounded ${index === 0 ? 'bg-gray-700/50 font-medium' : 'hover:bg-gray-700/30'}`}
                                            >
                                                
                                                {/* Nilai Suhu */}
                                                <div className={`text-lg font-bold ${itemColorClass} w-1/4`}>
                                                    {item.suhu.toFixed(1)}°C
                                                </div>
                                                
                                                {/* Garis Status Suhu */}
                                                <div className="w-1/2 flex items-center bg-gray-700 rounded-full h-3">
                                                    <div 
                                                        className={`h-3 rounded-full transition-all duration-500 shadow-inner ${barColor}`}
                                                        style={{ width: `${Math.min(100, (item.suhu / 40) * 100)}%`, maxWidth: '100%' }}
                                                        title={`Tingkat: ${item.suhu.toFixed(1)}°C`}
                                                    ></div>
                                                </div>
                                                
                                                {/* Timestamp */}
                                                <div className="text-sm text-gray-500 text-right w-1/4 font-mono">
                                                    {formatTime(item.timestamp)}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex items-center justify-center h-full">
                                    <p className="text-gray-500 text-base italic">Tidak ada log data yang tersedia dari server.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                
                {/* Footer */}
                <footer className="mt-10 pt-4 border-t border-gray-700 text-center text-sm text-gray-600">
                    
                </footer>
                
            </div>
            {/* Style untuk scrollbar */}
            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 8px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #374151; /* gray-700 */
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #4b5563; /* gray-600 */
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #6b7280; /* gray-500 */
                }
            `}</style>
        </div>
    );
}

export default SuhuDashboard;