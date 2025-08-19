import React, { useEffect, useState } from "react";
import { Bar, Pie } from "react-chartjs-2";
import {Chart as ChartJS,CategoryScale,LinearScale,BarElement,Title,Tooltip,Legend,ArcElement} from "chart.js";

// Registrar componentes de Chart.js
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

const TransactionAnalytics = () => {
    const [stats, setStats] = useState({});

    useEffect(() => {
        fetch("http://localhost:5000/transactions/stats")
            .then((res) => res.json())
            .then((data) => setStats(data))
            .catch((err) => console.error("Error al obtener métricas:", err));
    }, []);

    // Datos de la gráfica de métricas
    const dataTransacciones = {
        labels: ["Exitosos", "Fallidos", "Comisiones"],
        datasets: [
            {
                label: "Métricas de Transacciones",
                data: [
                    stats.porcentaje_exitosos || 0,
                    stats.porcentaje_fallidos || 0,
                    stats.comisiones_totales || 0,
                ],
                backgroundColor: ["#4caf50", "#f44336", "#ffc107"],
            },
        ],
    };

    // Datos de la gráfica de motivos de rechazo
    const dataMotivos = {
        labels: stats.motivos_rechazo ? stats.motivos_rechazo.map((m) => m.motivo) : [],
        datasets: [
            {
                label: "Motivos de Rechazo",
                data: stats.motivos_rechazo ? stats.motivos_rechazo.map((m) => m.cantidad) : [],
                backgroundColor: ["#f44336", "#ff9800", "#9c27b0", "#2196f3", "#ffeb3b"],
            },
        ],
    };

    return (
        <div style={{ width: "800px", margin: "50px auto" }}>
            <h2>Métricas de Transacciones</h2>
            <Bar data={dataTransacciones} />

            <p style={{ marginTop: "20px", fontWeight: "bold" }}>
                Total de Transacciones: {stats.total_transacciones || 0}
            </p>

            <h2 style={{ marginTop: "40px" }}>Motivos de Rechazo</h2>
            <Pie data={dataMotivos} />

            <p style={{ marginTop: "20px", fontWeight: "bold" }}>
                Total de Motivos de Rechazo: {stats.total_motivos_rechazo || 0}
            </p>
        </div>
    );
};

export default TransactionAnalytics;


